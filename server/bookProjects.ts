import { eq } from "drizzle-orm";
import { db } from "./db";
import { bookProjects, submissions, chapters } from "@shared/schema";
import type { BookProject, NewBookProject } from "@shared/schema";
import { generateWebhookSecret } from "./jotformUtils";

export class BookProjectService {
  async createProject(data: NewBookProject, userId: string): Promise<BookProject> {
    // Always auto-generate webhook secret for all projects
    const projectData: any = {
      ...data,
      created_by: userId,
    };
    
    if (!data.jotform_webhook_secret) {
      projectData.jotform_webhook_secret = generateWebhookSecret();
    }
    
    const [project] = await db
      .insert(bookProjects)
      .values(projectData)
      .returning();
    
    return project;
  }

  async getAllProjects(): Promise<BookProject[]> {
    return db.select().from(bookProjects);
  }

  async getProjectById(id: string): Promise<BookProject | undefined> {
    const [project] = await db
      .select()
      .from(bookProjects)
      .where(eq(bookProjects.id, id));
    
    return project;
  }

  async updateProject(id: string, data: Partial<NewBookProject>): Promise<BookProject | undefined> {
    const [project] = await db
      .update(bookProjects)
      .set({
        ...data,
        updated_at: new Date(),
      })
      .where(eq(bookProjects.id, id))
      .returning();
    
    return project;
  }

  async deleteProject(id: string): Promise<void> {
    // First delete all associated chapters to avoid foreign key constraint
    await db.delete(chapters).where(eq(chapters.book_project_id, id));
    
    // Then delete all associated submissions to avoid foreign key constraint
    await db.delete(submissions).where(eq(submissions.book_project_id, id));
    
    // Finally delete the project
    await db.delete(bookProjects).where(eq(bookProjects.id, id));
  }

  async getProjectStats(id: string) {
    const projectSubmissions = await db
      .select()
      .from(submissions)
      .where(eq(submissions.book_project_id, id));

    // Count unique contributors (by name)
    const uniqueContributors = new Set();
    projectSubmissions.forEach(submission => {
      if (submission.contributor_name) {
        uniqueContributors.add(submission.contributor_name);
      }
    });

    return {
      totalStories: projectSubmissions.length,
      contributors: uniqueContributors.size,
      transcribed: projectSubmissions.filter(s => s.status === 'transcribed').length,
      processing: projectSubmissions.filter(s => s.status === 'transcribing').length,
      uploaded: projectSubmissions.filter(s => s.status === 'uploaded').length,
      jotformSubmissions: projectSubmissions.filter(s => s.source === 'jotform').length,
    };
  }

  async ensureWebhookSecretsExist(): Promise<void> {
    // Get all projects
    const allProjects = await this.getAllProjects();
    
    // Filter projects without webhook secrets
    const projectsNeedingSecrets = allProjects.filter(p => !p.jotform_webhook_secret);
    
    if (projectsNeedingSecrets.length === 0) {
      console.log('All projects already have webhook secrets');
      return;
    }
    
    console.log(`Generating webhook secrets for ${projectsNeedingSecrets.length} projects...`);
    
    // Generate secrets for each project
    for (const project of projectsNeedingSecrets) {
      await db
        .update(bookProjects)
        .set({
          jotform_webhook_secret: generateWebhookSecret(),
          updated_at: new Date(),
        })
        .where(eq(bookProjects.id, project.id));
      
      console.log(`Generated webhook secret for project: ${project.title}`);
    }
    
    console.log('Webhook secret generation complete');
  }
}

export const bookProjectService = new BookProjectService();
