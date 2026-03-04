import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { submissions, bookProjects } from "./shared/schema";
import { eq, isNull } from "drizzle-orm";

// Initialize database
const sqlite = new Database("hero-books.db");
const db = drizzle(sqlite);

async function updateSubmissions() {
  try {
    // Get the first project
    const projects = await db.select().from(bookProjects).limit(1);
    if (projects.length === 0) {
      console.log("No projects found");
      return;
    }
    
    const projectId = projects[0].id;
    console.log(`Assigning null submissions to project: ${projectId}`);
    
    // Update submissions with null book_project_id
    const result = await db
      .update(submissions)
      .set({ book_project_id: projectId })
      .where(isNull(submissions.book_project_id))
      .returning();
      
    console.log(`Updated ${result.length} submissions`);
    
    // Check current submissions
    const allSubmissions = await db.select({
      id: submissions.id,
      title: submissions.title,
      book_project_id: submissions.book_project_id
    }).from(submissions).limit(5);
    
    console.log("Current submissions:", allSubmissions);
    
  } catch (error) {
    console.error("Error updating submissions:", error);
  } finally {
    sqlite.close();
  }
}

updateSubmissions();