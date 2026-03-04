import type { Express } from "express";
import { createServer, type Server } from "http";
import { db } from "./db";
import { submissions, comments, users, bookProjects, chapters, documents, clubProgress, themeSelections, contentTargets, communityEvents, themeAssignments } from "@shared/schema";
import { eq, desc, inArray, and, isNull, sql } from "drizzle-orm";
import { ObjectStorageService } from "./objectStorage";
import { insertSubmissionSchema, insertCommentSchema, insertBookProjectSchema, insertChapterSchema, insertThemeAssignmentSchema } from "@shared/schema";
import { bookProjectService } from "./bookProjects";
import { startEventLoop } from "./services/eventHandler";
import { anthropicService } from "./services/anthropic";
import { YouTubeService } from "./services/youtube-service.js";
import { z } from "zod";
import { handleJotformWebhook, jotformUpload, processFileAsync } from "./jotformWebhook";
import { fetchAllFormSubmissions } from "./jotformApi";
import { extractApiSubmissionData, detectFileType } from "./jotformUtils";

// Start the event processing loop
startEventLoop();

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      timestamp: new Date().toISOString(),
      services: {
        database: "connected",
        gladia: process.env.GLADIA_API_KEY ? "configured" : "missing",
        object_storage: "configured"
      }
    });
  });

  // Jotform webhook endpoint
  app.post("/api/webhooks/jotform/:projectId", jotformUpload, handleJotformWebhook);

  // Jotform API: Preview submissions from a form
  app.get("/api/jotform/preview/:projectId", async (req, res) => {
    try {
      const { projectId } = req.params;
      
      // Get project and verify form ID is set
      const project = await db.query.bookProjects.findFirst({
        where: eq(bookProjects.id, projectId)
      });
      
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }
      
      if (!project.jotform_form_id) {
        return res.status(400).json({ error: 'Jotform Form ID not configured for this club' });
      }
      
      // Fetch all submissions from Jotform
      const jotformSubmissions = await fetchAllFormSubmissions(project.jotform_form_id);
      
      // Get already imported submission IDs for this project
      const existingImports = await db.query.submissions.findMany({
        where: and(
          eq(submissions.book_project_id, projectId),
          sql`${submissions.jotform_submission_id} IS NOT NULL`
        ),
        columns: { jotform_submission_id: true }
      });
      
      const importedIds = new Set(existingImports.map(s => s.jotform_submission_id).filter(Boolean));
      
      // Process submissions for preview
      const previews = jotformSubmissions.map(submission => {
        const extracted = extractApiSubmissionData(submission);
        const isAlreadyImported = importedIds.has(submission.id);
        
        return {
          id: submission.id,
          createdAt: submission.created_at,
          updatedAt: submission.updated_at,
          status: submission.status,
          name: extracted.name?.full || 'Unknown',
          email: extracted.email,
          description: extracted.description,
          filesCount: extracted.files.length,
          files: extracted.files.map(url => {
            const fileInfo = detectFileType(url);
            const filename = url.split('/').pop() || 'unknown';
            return {
              url,
              filename,
              type: fileInfo.type,
              shouldTranscribe: fileInfo.shouldTranscribe
            };
          }),
          alreadyImported: isAlreadyImported
        };
      });
      
      res.json({ 
        submissions: previews,
        total: previews.length,
        alreadyImported: previews.filter(p => p.alreadyImported).length
      });
    } catch (error: any) {
      console.error('❌ Error previewing Jotform submissions:', error);
      res.status(500).json({ 
        error: 'Failed to fetch Jotform submissions',
        message: error.message
      });
    }
  });

  // Jotform API: Import selected submissions
  app.post("/api/jotform/import/:projectId", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { submissionIds } = req.body;
      
      if (!Array.isArray(submissionIds) || submissionIds.length === 0) {
        return res.status(400).json({ error: 'submissionIds array is required' });
      }
      
      // Get project and verify form ID
      const project = await db.query.bookProjects.findFirst({
        where: eq(bookProjects.id, projectId)
      });
      
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }
      
      if (!project.jotform_form_id) {
        return res.status(400).json({ error: 'Jotform Form ID not configured' });
      }
      
      // Fetch all submissions
      const allSubmissions = await fetchAllFormSubmissions(project.jotform_form_id);
      const selectedSubmissions = allSubmissions.filter(s => submissionIds.includes(s.id));
      
      if (selectedSubmissions.length === 0) {
        return res.status(404).json({ error: 'No matching submissions found' });
      }
      
      console.log(`📥 Importing ${selectedSubmissions.length} Jotform submissions for project ${projectId}`);
      
      // Process each submission (similar to webhook logic but synchronous)
      const imported: any[] = [];
      const errors: any[] = [];
      
      for (const submission of selectedSubmissions) {
        try {
          const extracted = extractApiSubmissionData(submission);
          
          // Check if already imported
          const existing = await db.query.submissions.findFirst({
            where: and(
              eq(submissions.book_project_id, projectId),
              eq(submissions.jotform_submission_id, submission.id)
            )
          });
          
          if (existing) {
            errors.push({
              submissionId: submission.id,
              error: 'Already imported',
              name: extracted.name?.full
            });
            continue;
          }
          
          // Get user (using project creator for now)
          const userId = project.created_by;
          
          // Import files if any
          if (extracted.files.length > 0) {
            for (const fileUrl of extracted.files) {
              const fileInfo = detectFileType(fileUrl);
              const filename = fileUrl.split('/').pop() || 'jotform-file';
              
              const newSubmission = await db.insert(submissions).values({
                user_id: userId,
                book_project_id: projectId,
                title: extracted.description?.substring(0, 100) || `Import from ${extracted.name?.full || 'Jotform'}`,
                contributor_name: extracted.name?.full || 'Anonymous',
                credit_name: extracted.name?.full || 'Anonymous',
                has_consent: true,
                content_type: fileInfo.type === 'audio' ? 'audio' : 
                             fileInfo.type === 'image' ? 'image' : 
                             fileInfo.type === 'document' ? 'document' : 'document',
                status: 'uploaded',
                source: 'jotform',
                source_type: 'upload',
                jotform_submission_id: submission.id,
                jotform_file_url: fileUrl,
                jotform_metadata: submission,
                original_filename: filename,
                notes: extracted.description,
                processing_status: 'pending'
              }).returning();
              
              imported.push({
                submissionId: submission.id,
                recordId: newSubmission[0].id,
                type: fileInfo.type,
                filename
              });
              
              // Trigger async file download and upload to object storage
              processFileAsync(newSubmission[0].id, fileUrl, fileInfo).catch(err => {
                console.error(`❌ Async processing error for ${newSubmission[0].id}:`, err);
              });
            }
          } else if (extracted.description) {
            // Text-only submission
            const newSubmission = await db.insert(submissions).values({
              user_id: userId,
              book_project_id: projectId,
              title: extracted.description.substring(0, 100),
              contributor_name: extracted.name?.full || 'Anonymous',
              credit_name: extracted.name?.full || 'Anonymous',
              has_consent: true,
              content_type: 'text',
              extracted_text: extracted.description,
              status: 'transcribed',
              source: 'jotform',
              source_type: 'upload',
              jotform_submission_id: submission.id,
              jotform_metadata: submission
            }).returning();
            
            imported.push({
              submissionId: submission.id,
              recordId: newSubmission[0].id,
              type: 'text'
            });
          }
        } catch (error: any) {
          console.error(`❌ Error importing submission ${submission.id}:`, error);
          errors.push({
            submissionId: submission.id,
            error: error.message
          });
        }
      }
      
      // Update last synced timestamp
      await db.update(bookProjects)
        .set({ jotform_last_synced: new Date() })
        .where(eq(bookProjects.id, projectId));
      
      res.json({
        success: true,
        imported: imported.length,
        errors: errors.length,
        details: { imported, errors }
      });
    } catch (error: any) {
      console.error('❌ Error importing Jotform submissions:', error);
      res.status(500).json({ 
        error: 'Failed to import submissions',
        message: error.message
      });
    }
  });

  // Admin endpoint to clean up test submissions
  app.delete("/api/admin/cleanup-tests", async (req, res) => {
    try {
      // Delete all submissions with test-related titles (case insensitive)
      const deleted = await db.delete(submissions)
        .where(inArray(submissions.title, ['Test 1', 'Test 2', 'Test 3', 'test 1', 'test 2', 'test 3']))
        .returning();
      
      res.json({ 
        message: 'Test submissions cleaned up', 
        deletedCount: deleted.length,
        deletedTitles: deleted.map(s => s.title)
      });
    } catch (error) {
      console.error('Cleanup error:', error);
      res.status(500).json({ error: 'Failed to cleanup test submissions' });
    }
  });

  // Admin endpoint to reset stuck submissions back to uploaded for reprocessing
  app.post("/api/admin/reset-stuck", async (req, res) => {
    try {
      const reset = await db.update(submissions)
        .set({ 
          status: 'uploaded',
          extracted_text: null,
          updated_at: new Date()
        })
        .where(inArray(submissions.status, ['transcribing', 'error']))
        .returning();
      
      res.json({ 
        message: 'Stuck submissions reset for reprocessing', 
        resetCount: reset.length,
        resetSubmissions: reset.map(s => ({ id: s.id, title: s.title }))
      });
    } catch (error) {
      console.error('Reset error:', error);
      res.status(500).json({ error: 'Failed to reset stuck submissions' });
    }
  });

  // Admin endpoint to reset a specific submission for reprocessing
  app.post("/api/admin/reset-submission/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const reset = await db.update(submissions)
        .set({ 
          status: 'uploaded',
          extracted_text: null,
          updated_at: new Date()
        })
        .where(eq(submissions.id, id))
        .returning();
      
      if (reset.length === 0) {
        return res.status(404).json({ error: 'Submission not found' });
      }
      
      res.json({ 
        message: 'Submission reset for reprocessing', 
        submission: { id: reset[0].id, title: reset[0].title }
      });
    } catch (error) {
      console.error('Reset submission error:', error);
      res.status(500).json({ error: 'Failed to reset submission' });
    }
  });

  // Simple auth - in a real app you'd want proper authentication
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, name } = req.body;

      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      // Create or get user  
      let [user] = await db.select().from(users).where(eq(users.email, email));
      
      if (!user) {
        [user] = await db.insert(users).values({ email, name }).returning();
      }

      res.json({ user });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get upload URL for audio files
  app.post("/api/upload/url", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadUrl: uploadURL });
    } catch (error) {
      console.error("Upload URL error:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Import URL (validation only, no content extraction)
  app.post("/api/import/url", async (req, res) => {
    try {
      const { url, projectId } = req.body;

      if (!url) {
        return res.status(400).json({ error: "URL is required" });
      }

      if (!projectId) {
        return res.status(400).json({ error: "Project ID is required" });
      }

      // URL format validation
      let parsedUrl;
      try {
        parsedUrl = new URL(url);
      } catch {
        return res.status(400).json({ error: "Invalid URL format" });
      }

      // Only allow http/https protocols
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return res.status(400).json({ error: "Only HTTP and HTTPS URLs are allowed" });
      }

      console.log(`Validating URL: ${url}`);

      // Validate URL is accessible with a simple HEAD request
      try {
        const response = await fetch(url, {
          method: 'HEAD',
          headers: {
            'User-Agent': 'ClubHistory-Bot/1.0',
          },
          signal: AbortSignal.timeout(10000) // 10 second timeout
        });

        if (!response.ok) {
          return res.status(400).json({ 
            error: `URL returned ${response.status}: ${response.statusText}` 
          });
        }

        // Get basic metadata
        const contentType = response.headers.get('content-type') || '';
        const isVideoSite = url.includes('youtube.com') || url.includes('youtu.be') || 
                           url.includes('vimeo.com') || url.includes('tiktok.com');
        
        // Determine title from URL if possible
        let title = parsedUrl.pathname.split('/').pop() || parsedUrl.hostname;
        if (title.includes('.')) {
          title = title.split('.')[0]; // Remove file extensions
        }
        title = title.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Web Article';

        res.json({
          success: true,
          contentType: 'url', // New content type for URLs
          title: title,
          source: parsedUrl.hostname,
          url: url, // Store the raw URL
          metadata: {
            url: url,
            hostname: parsedUrl.hostname,
            contentType: contentType,
            isVideoSite: isVideoSite,
            imported_at: new Date().toISOString()
          }
        });

      } catch (fetchError) {
        console.error('URL validation failed:', fetchError);
        return res.status(400).json({ 
          error: "Could not access this URL. Please check that it's publicly accessible.",
          details: fetchError instanceof Error ? fetchError.message : "Network error"
        });
      }

    } catch (error) {
      console.error("URL import error:", error);
      res.status(500).json({ 
        error: "Failed to validate URL",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // PUBLIC ROUTES FOR SHAREABLE PROJECTS

  // Get public project info by share ID (no auth required)
  app.get("/api/public/project/:shareId", async (req, res) => {
    try {
      const { shareId } = req.params;

      const [project] = await db
        .select({
          id: bookProjects.id,
          title: bookProjects.title,
          description: bookProjects.description,
          share_id: bookProjects.share_id,
          status: bookProjects.status,
          cover_image_url: bookProjects.cover_image_url
        })
        .from(bookProjects)
        .where(eq(bookProjects.share_id, shareId));

      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }

      if (project.status !== 'active') {
        return res.status(404).json({ error: "Project is not accepting contributions" });
      }

      res.json({ project });
    } catch (error) {
      console.error("Public project fetch error:", error);
      res.status(500).json({ error: "Failed to fetch project" });
    }
  });

  // Submit content to public project (no auth required)
  app.post("/api/public/project/:shareId/submit", async (req, res) => {
    try {
      const { shareId } = req.params;
      const validatedData = insertSubmissionSchema.parse(req.body);
      const { audioFileURL, originalFilename } = req.body;

      if (!validatedData.has_consent) {
        return res.status(400).json({ error: "Consent is required" });
      }

      // Find project by share ID
      const [project] = await db
        .select()
        .from(bookProjects)
        .where(eq(bookProjects.share_id, shareId));

      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }

      if (project.status !== 'active') {
        return res.status(400).json({ error: "Project is not accepting contributions" });
      }

      // Create anonymous user for public submissions
      const anonymousEmail = `anonymous-${Date.now()}@public.contributor`;
      let [user] = await db.select().from(users).where(eq(users.email, anonymousEmail));
      if (!user) {
        [user] = await db.insert(users).values({ 
          email: anonymousEmail,
          // No password required for public contributors
          name: validatedData.contributor_name 
        }).returning();
      }

      // Handle different content types
      let audioFilePath = '';
      let status = 'uploaded';

      // Only process audio file path if we have an audio file URL
      if (audioFileURL && audioFileURL.trim()) {
        const objectStorageService = new ObjectStorageService();
        audioFilePath = objectStorageService.normalizeObjectEntityPath(audioFileURL);
      }
      
      // If it's text-only content (has transcript but no file), mark as transcribed immediately
      if (validatedData.transcript && validatedData.transcript.trim() && !audioFileURL) {
        status = 'transcribed';
      }
      
      // If it's a URL submission, mark as transcribed immediately (no processing needed)
      if (validatedData.source_type === 'weblink' || validatedData.file_type === 'url') {
        status = 'transcribed';
      }

      const [submission] = await db.insert(submissions).values({
        ...validatedData,
        user_id: user.id,
        book_project_id: project.id,
        audio_file_path: audioFilePath,
        original_filename: originalFilename || '',
        status: status
      }).returning();

      res.json({ 
        submission: {
          id: submission.id,
          title: submission.title,
          status: submission.status,
          created_at: submission.created_at
        },
        message: "Your contribution has been successfully submitted!"
      });
    } catch (error) {
      console.error("Public submission error:", error);
      res.status(500).json({ error: "Failed to submit contribution" });
    }
  });

  // Create a new submission
  app.post("/api/submissions", async (req, res) => {
    try {
      const validatedData = insertSubmissionSchema.parse(req.body);
      const { userEmail, audioFileURL, originalFilename } = req.body;
      
      if (!validatedData.has_consent) {
        return res.status(400).json({ error: "Consent is required" });
      }

      if (!userEmail) {
        return res.status(400).json({ error: "User email is required" });
      }

      // Get or create user
      let [user] = await db.select().from(users).where(eq(users.email, userEmail));
      if (!user) {
        [user] = await db.insert(users).values({ email: userEmail }).returning();
      }

      // Normalize the audio file path for object storage
      const objectStorageService = new ObjectStorageService();
      const audioFilePath = objectStorageService.normalizeObjectEntityPath(audioFileURL);

      // Determine initial status based on content type
      let initialStatus = 'uploaded';
      
      // If it's text-only content (has transcript but no file), mark as transcribed immediately
      if (validatedData.transcript && validatedData.transcript.trim() && !audioFileURL) {
        initialStatus = 'transcribed';
      }
      
      // If it's a URL submission, mark as transcribed immediately (no processing needed)
      if (validatedData.source_type === 'weblink' || validatedData.file_type === 'url') {
        initialStatus = 'transcribed';
      }

      const [submission] = await db.insert(submissions).values({
        ...validatedData,
        user_id: user.id,
        audio_file_path: audioFilePath,
        original_filename: originalFilename, // Store original filename
        status: initialStatus
      }).returning();

      res.json({ submission });
    } catch (error) {
      console.error("Submission creation error:", error);
      res.status(500).json({ error: "Failed to create submission" });
    }
  });

  // Get all submissions for status tracking (admin only)
  app.get("/api/submissions", async (req, res) => {
    try {
      const { project_id } = req.query;
      
      let query = db.select().from(submissions);
      
      // Filter by project if specified
      if (project_id) {
        query = query.where(eq(submissions.book_project_id, project_id as string));
      }
      
      const allSubmissions = await query.orderBy(desc(submissions.created_at));

      res.json({ submissions: allSubmissions });
    } catch (error) {
      console.error("Submissions fetch error:", error);
      res.status(500).json({ error: "Failed to fetch submissions" });
    }
  });

  // Get chapters filtered by project
  app.get("/api/chapters", async (req, res) => {
    try {
      const { project_id } = req.query;
      
      let query = db.select().from(chapters);
      
      // Filter by project if specified  
      if (project_id) {
        query = query.where(eq(chapters.book_project_id, project_id as string));
      }
      
      const allChapters = await query.orderBy(desc(chapters.updated_at));

      res.json({ chapters: allChapters });
    } catch (error) {
      console.error("Chapters fetch error:", error);
      res.status(500).json({ error: "Failed to fetch chapters" });
    }
  });

  // Delete a submission
  app.delete("/api/submissions/:id", async (req, res) => {
    try {
      const { id } = req.params;

      // Check if submission exists
      const [existingSubmission] = await db.select()
        .from(submissions)
        .where(eq(submissions.id, id));

      if (!existingSubmission) {
        return res.status(404).json({ error: 'Submission not found' });
      }

      // First delete any associated documents to avoid foreign key constraint
      try {
        await db.delete(documents).where(eq(documents.submission_id, id));
      } catch (documentsError) {
        // No documents to delete, continue
        console.log("No documents to delete:", documentsError);
      }

      // Delete the submission
      await db.delete(submissions).where(eq(submissions.id, id));

      // Note: We're not deleting the actual file from object storage 
      // to avoid accidental data loss. Files can be cleaned up separately if needed.

      res.status(200).json({ message: 'Submission deleted successfully' });
    } catch (error) {
      console.error("Submission deletion error:", error);
      res.status(500).json({ error: "Failed to delete submission" });
    }
  });

  // Moderate submission (approve/reject/flag)
  app.post("/api/submissions/:id/moderate", async (req, res) => {
    try {
      const { id } = req.params;
      const { action, notes } = req.body; // action: 'approve', 'reject', 'flag'

      if (!['approve', 'reject', 'flag'].includes(action)) {
        return res.status(400).json({ error: 'Invalid moderation action' });
      }

      const moderationStatus = action === 'approve' ? 'approved' : 
                              action === 'reject' ? 'rejected' : 'flagged';

      // Update moderation status (don't set moderated_by to avoid foreign key constraint)
      const [updatedSubmission] = await db
        .update(submissions)
        .set({
          moderation_status: moderationStatus,
          moderation_notes: notes || null,
          moderated_at: new Date(),
          updated_at: new Date(),
        })
        .where(eq(submissions.id, id))
        .returning();

      if (!updatedSubmission) {
        return res.status(404).json({ error: 'Submission not found' });
      }

      res.json({ 
        message: `Submission ${action}d successfully`,
        submission: updatedSubmission 
      });
    } catch (error) {
      console.error('Error moderating submission:', error);
      res.status(500).json({ error: 'Failed to moderate submission' });
    }
  });

  // Get a specific submission with its chapter draft
  app.get("/api/submissions/:id", async (req, res) => {
    try {
      const [submission] = await db.select()
        .from(submissions)
        .where(eq(submissions.id, req.params.id));

      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      // Get comments for this submission
      const submissionComments = await db.select()
        .from(comments)
        .where(eq(comments.submission_id, submission.id))
        .orderBy(desc(comments.created_at));

      res.json({ 
        submission,
        comments: submissionComments
      });
    } catch (error) {
      console.error("Submission fetch error:", error);
      res.status(500).json({ error: "Failed to fetch submission" });
    }
  });

  // Add a comment to a submission
  app.post("/api/submissions/:id/comments", async (req, res) => {
    try {
      const validatedData = insertCommentSchema.parse(req.body);
      const { userEmail } = req.body;

      if (!userEmail) {
        return res.status(400).json({ error: "User email is required" });
      }

      // Get or create user
      let [user] = await db.select().from(users).where(eq(users.email, userEmail));
      if (!user) {
        [user] = await db.insert(users).values({ email: userEmail }).returning();
      }

      const [comment] = await db.insert(comments).values({
        ...validatedData,
        submission_id: req.params.id,
        user_id: user.id
      }).returning();

      res.json({ comment });
    } catch (error) {
      console.error("Comment creation error:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // Get download URL for a submission's audio file
  app.get("/api/submissions/:id/download-url", async (req, res) => {
    try {
      const [submission] = await db
        .select()
        .from(submissions)
        .where(eq(submissions.id, req.params.id));

      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      if (!submission.audio_file_path) {
        return res.status(404).json({ error: "No audio file found for this submission" });
      }

      // Create download URL pointing to our objects endpoint
      const downloadUrl = `/objects/${submission.audio_file_path.replace('/objects/', '')}`;
      
      res.json({ 
        downloadUrl, 
        filename: submission.original_filename || 'audio-file.mp3',
        title: submission.title 
      });
    } catch (error) {
      console.error("Error getting download URL:", error);
      res.status(500).json({ error: "Failed to get download URL" });
    }
  });

  // Serve private objects (audio files, etc.)
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      res.status(404).json({ error: "Object not found" });
    }
  });

  // CLUB PROGRESS TRACKING ROUTES
  
  // Get club progress for a project
  app.get("/api/club-progress/:projectId", async (req, res) => {
    try {
      const { projectId } = req.params;
      
      // Get progress data
      const [progress] = await db.select()
        .from(clubProgress)
        .where(eq(clubProgress.book_project_id, projectId));
      
      // Get theme selections
      const themeSelectionsData = await db.select()
        .from(themeSelections)
        .where(eq(themeSelections.book_project_id, projectId));
      
      // Get content targets
      const contentTargetsData = await db.select()
        .from(contentTargets)
        .where(eq(contentTargets.book_project_id, projectId));
      
      // Get community events
      const events = await db.select()
        .from(communityEvents)
        .where(eq(communityEvents.book_project_id, projectId));
      
      res.json({
        progress: progress || { current_phase: 'foundation', is_locked: false },
        themeSelections: themeSelectionsData,
        contentTargets: contentTargetsData,
        events
      });
    } catch (error) {
      console.error("Error fetching club progress:", error);
      res.status(500).json({ error: "Failed to fetch club progress" });
    }
  });

  // Initialize club progress tracking
  app.post("/api/club-progress/:projectId/initialize", async (req, res) => {
    try {
      const { projectId } = req.params;
      
      // Check if progress already exists
      const [existingProgress] = await db.select()
        .from(clubProgress)
        .where(eq(clubProgress.book_project_id, projectId));
      
      if (existingProgress) {
        return res.json({ progress: existingProgress });
      }
      
      // Create initial progress record
      const [progress] = await db.insert(clubProgress).values({
        book_project_id: projectId,
        current_phase: 'foundation',
        phase_start_date: new Date(),
        target_completion_date: new Date(Date.now() + 16 * 7 * 24 * 60 * 60 * 1000) // 16 weeks from now
      }).returning();
      
      res.status(201).json({ progress });
    } catch (error) {
      console.error("Error initializing club progress:", error);
      res.status(500).json({ error: "Failed to initialize club progress" });
    }
  });

  // Save theme selections
  app.post("/api/club-progress/:projectId/themes", async (req, res) => {
    try {
      const { projectId } = req.params;
      const { themes } = req.body; // Array of { theme_type, theme_id, target_count }
      
      // Get or create club progress record
      let [progress] = await db.select()
        .from(clubProgress)
        .where(eq(clubProgress.book_project_id, projectId));
      
      // If no progress exists, initialize it
      if (!progress) {
        [progress] = await db.insert(clubProgress).values({
          book_project_id: projectId,
          current_phase: 'foundation',
          phase_start_date: new Date(),
          target_completion_date: new Date(Date.now() + 16 * 7 * 24 * 60 * 60 * 1000) // 16 weeks from now
        }).returning();
      }
      
      // Validate we're in foundation phase and not locked
      if (progress.current_phase !== 'foundation' || progress.is_locked) {
        return res.status(400).json({ error: "Cannot modify themes outside foundation phase or when locked" });
      }
      
      // Clear existing selections
      await db.delete(themeSelections)
        .where(eq(themeSelections.book_project_id, projectId));
      
      // Insert new selections
      const selections = await db.insert(themeSelections).values(
        themes.map(theme => ({
          book_project_id: projectId,
          theme_type: theme.theme_type,
          theme_id: theme.theme_id,
          target_count: theme.target_count,
          is_locked: false
        }))
      ).returning();
      
      // Create corresponding content targets (one for each content type per theme)
      const contentTargetValues = [];
      themes.forEach(theme => {
        // Create content targets for each content type
        ['interview', 'written', 'photo'].forEach(contentType => {
          contentTargetValues.push({
            book_project_id: projectId,
            theme_id: theme.theme_id,
            content_type: contentType,
            current_count: 0,
            is_complete: false
          });
        });
      });
      
      await db.insert(contentTargets).values(contentTargetValues);
      
      res.json({ selections });
    } catch (error) {
      console.error("Error saving theme selections:", error);
      res.status(500).json({ error: "Failed to save theme selections" });
    }
  });

  // Lock theme selections and advance to collection phase
  app.post("/api/club-progress/:projectId/lock-themes", async (req, res) => {
    try {
      const { projectId } = req.params;
      
      // Update progress to collection phase
      const [progress] = await db.update(clubProgress)
        .set({
          current_phase: 'collection',
          is_locked: true,
          phase_start_date: new Date(),
          updated_at: new Date()
        })
        .where(eq(clubProgress.book_project_id, projectId))
        .returning();
      
      // Lock all theme selections
      await db.update(themeSelections)
        .set({ is_locked: true })
        .where(eq(themeSelections.book_project_id, projectId));
      
      res.json({ progress });
    } catch (error) {
      console.error("Error locking themes:", error);
      res.status(500).json({ error: "Failed to lock themes" });
    }
  });

  // THEME ASSIGNMENT ROUTES
  
  // Get assignments for a project
  app.get("/api/club-progress/:projectId/assignments", async (req, res) => {
    try {
      const { projectId } = req.params;
      
      const assignments = await db.select()
        .from(themeAssignments)
        .where(eq(themeAssignments.book_project_id, projectId))
        .orderBy(themeAssignments.created_at);
      
      res.json({ assignments });
    } catch (error) {
      console.error("Error fetching assignments:", error);
      res.status(500).json({ error: "Failed to fetch assignments" });
    }
  });

  // Create a new assignment
  app.post("/api/club-progress/:projectId/assignments", async (req, res) => {
    try {
      const { projectId } = req.params;
      const data = insertThemeAssignmentSchema.parse({
        ...req.body,
        book_project_id: projectId
      });
      
      const [assignment] = await db.insert(themeAssignments)
        .values(data)
        .returning();
      
      res.status(201).json({ assignment });
    } catch (error) {
      console.error("Error creating assignment:", error);
      res.status(500).json({ error: "Failed to create assignment" });
    }
  });

  // Update assignment status
  app.patch("/api/club-progress/:projectId/assignments/:assignmentId", async (req, res) => {
    try {
      const { assignmentId } = req.params;
      const { is_completed, completion_notes, submission_id } = req.body;
      
      const [assignment] = await db.update(themeAssignments)
        .set({
          is_completed,
          completion_notes,
          submission_id,
          updated_at: new Date()
        })
        .where(eq(themeAssignments.id, assignmentId))
        .returning();
      
      if (!assignment) {
        return res.status(404).json({ error: "Assignment not found" });
      }
      
      res.json({ assignment });
    } catch (error) {
      console.error("Error updating assignment:", error);
      res.status(500).json({ error: "Failed to update assignment" });
    }
  });

  // Delete assignment
  app.delete("/api/club-progress/:projectId/assignments/:assignmentId", async (req, res) => {
    try {
      const { assignmentId } = req.params;
      
      const [assignment] = await db.delete(themeAssignments)
        .where(eq(themeAssignments.id, assignmentId))
        .returning();
      
      if (!assignment) {
        return res.status(404).json({ error: "Assignment not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting assignment:", error);
      res.status(500).json({ error: "Failed to delete assignment" });
    }
  });

  // Update content target collected count
  app.patch("/api/club-progress/:projectId/content-targets/:themeId", async (req, res) => {
    try {
      const { projectId, themeId } = req.params;
      
      // Validate request body
      const updateContentTargetSchema = z.object({
        current_count: z.number().int().min(0).max(10000)
      });
      
      const validatedData = updateContentTargetSchema.parse(req.body);
      const { current_count } = validatedData;
      
      // Validate projectId exists and is accessible
      const [project] = await db.select()
        .from(bookProjects)
        .where(eq(bookProjects.id, projectId))
        .limit(1);
        
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      
      // Validate themeId exists in the progress constants
      const validThemeIds = ['club_formation', 'golden_era', 'championships', 'ladies_teams', 'youth_development', 'clubhouse_facilities', 'rivalries', 'community_role', 'fundraising', 'recent_history', 'future_plans'];
      if (!validThemeIds.includes(themeId)) {
        return res.status(400).json({ error: "Invalid theme ID" });
      }
      
      // Find existing content target or create if doesn't exist
      const existingTarget = await db.select()
        .from(contentTargets)
        .where(and(
          eq(contentTargets.book_project_id, projectId),
          eq(contentTargets.theme_id, themeId)
        ))
        .limit(1);
      
      let contentTarget;
      
      if (existingTarget.length > 0) {
        // Update existing
        [contentTarget] = await db.update(contentTargets)
          .set({
            current_count: current_count,
            last_updated: new Date()
          })
          .where(and(
            eq(contentTargets.book_project_id, projectId),
            eq(contentTargets.theme_id, themeId)
          ))
          .returning();
      } else {
        // Create new content target
        [contentTarget] = await db.insert(contentTargets)
          .values({
            book_project_id: projectId,
            theme_id: themeId,
            current_count: current_count
          })
          .returning();
      }
      
      res.json({ contentTarget });
    } catch (error) {
      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: "Invalid request data",
          details: error.errors 
        });
      }
      
      console.error("Error updating content target:", error);
      res.status(500).json({ error: "Failed to update content target" });
    }
  });

  // Update content target completion status (mark individual card as complete)
  app.patch("/api/club-progress/:projectId/content-targets/:themeId/:contentType/completion", async (req, res) => {
    try {
      const { projectId, themeId, contentType } = req.params;
      
      // Validate request body
      const updateCompletionSchema = z.object({
        is_complete: z.boolean(),
        completion_notes: z.string().optional()
      });
      
      const validatedData = updateCompletionSchema.parse(req.body);
      const { is_complete, completion_notes } = validatedData;
      
      // Validate projectId exists and is accessible
      const [project] = await db.select()
        .from(bookProjects)
        .where(eq(bookProjects.id, projectId))
        .limit(1);
        
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      
      // Validate themeId exists in the progress constants
      const validThemeIds = ['club_formation', 'golden_era', 'championships', 'ladies_teams', 'youth_development', 'clubhouse_facilities', 'rivalries', 'community_role', 'fundraising', 'recent_history', 'future_plans'];
      if (!validThemeIds.includes(themeId)) {
        return res.status(400).json({ error: "Invalid theme ID" });
      }

      // Validate contentType
      const validContentTypes = ['interview', 'written', 'photo'];
      if (!validContentTypes.includes(contentType)) {
        return res.status(400).json({ error: "Invalid content type" });
      }
      
      // Find existing content target or create if doesn't exist
      const existingTarget = await db.select()
        .from(contentTargets)
        .where(and(
          eq(contentTargets.book_project_id, projectId),
          eq(contentTargets.theme_id, themeId),
          eq(contentTargets.content_type, contentType)
        ))
        .limit(1);
      
      let contentTarget;
      
      if (existingTarget.length > 0) {
        // Update existing
        [contentTarget] = await db.update(contentTargets)
          .set({
            is_complete: is_complete,
            completion_notes: completion_notes,
            last_updated: new Date()
          })
          .where(and(
            eq(contentTargets.book_project_id, projectId),
            eq(contentTargets.theme_id, themeId),
            eq(contentTargets.content_type, contentType)
          ))
          .returning();
      } else {
        // Create new content target
        [contentTarget] = await db.insert(contentTargets)
          .values({
            book_project_id: projectId,
            theme_id: themeId,
            content_type: contentType,
            current_count: 0,
            is_complete: is_complete,
            completion_notes: completion_notes
          })
          .returning();
      }
      
      res.json({ contentTarget });
    } catch (error) {
      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: "Invalid request data",
          details: error.errors 
        });
      }
      
      console.error("Error updating content target completion:", error);
      res.status(500).json({ error: "Failed to update content target completion" });
    }
  });

  // Book project routes
  app.get("/api/book-projects", async (req, res) => {
    try {
      const projects = await bookProjectService.getAllProjects();
      
      // Add stats to each project
      const projectsWithStats = await Promise.all(
        projects.map(async (project) => {
          const stats = await bookProjectService.getProjectStats(project.id);
          return { ...project, stats };
        })
      );
      
      res.json({ projects: projectsWithStats });
    } catch (error) {
      console.error('Error fetching book projects:', error);
      res.status(500).json({ error: 'Failed to fetch book projects' });
    }
  });

  app.post("/api/book-projects", async (req, res) => {
    try {
      const data = insertBookProjectSchema.parse(req.body);
      let userId = req.headers['user-id'] as string;
      
      // If no user-id provided, get the first available user or create a default one
      if (!userId) {
        const existingUsers = await db.select().from(users).limit(1);
        if (existingUsers.length > 0) {
          userId = existingUsers[0].id;
        } else {
          // Create a default user if none exists
          const [defaultUser] = await db.insert(users).values({
            email: 'admin@herobooks.local',
            name: 'System Admin'
          }).returning();
          userId = defaultUser.id;
        }
      }
      

      
      const project = await bookProjectService.createProject(data, userId);
      res.status(201).json({ project });
    } catch (error) {
      console.error('Error creating book project:', error);
      res.status(500).json({ error: 'Failed to create book project' });
    }
  });

  app.get("/api/book-projects/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const project = await bookProjectService.getProjectById(id);
      
      if (!project) {
        return res.status(404).json({ error: 'Book project not found' });
      }

      const stats = await bookProjectService.getProjectStats(id);
      res.json({ project, stats });
    } catch (error) {
      console.error('Error fetching book project:', error);
      res.status(500).json({ error: 'Failed to fetch book project' });
    }
  });

  // Get project by share_id for club entry
  app.get("/api/book-projects/by-share-id/:shareId", async (req, res) => {
    try {
      const { shareId } = req.params;
      const [project] = await db.select()
        .from(bookProjects)
        .where(eq(bookProjects.share_id, shareId));
      
      if (!project) {
        return res.status(404).json({ error: 'Club not found' });
      }
      
      res.json({ project });
    } catch (error) {
      console.error('Error fetching project by share_id:', error);
      res.status(500).json({ error: 'Failed to fetch club' });
    }
  });

  // Verify club admin password
  app.post("/api/book-projects/verify-admin-password", async (req, res) => {
    try {
      const { share_id, password } = req.body;
      
      if (!share_id || !password) {
        return res.status(400).json({ error: "Share ID and password are required" });
      }
      
      const [project] = await db.select()
        .from(bookProjects)
        .where(eq(bookProjects.share_id, share_id));
      
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      
      if (project.admin_password === password) {
        res.json({ success: true });
      } else {
        res.status(401).json({ error: "Invalid password" });
      }
    } catch (error) {
      console.error("Error verifying admin password:", error);
      res.status(500).json({ error: "Failed to verify password" });
    }
  });

  // Update club admin password (Hero Books admin only)
  app.put("/api/book-projects/:id/admin-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { admin_password } = req.body;
      
      if (!admin_password) {
        return res.status(400).json({ error: "New password is required" });
      }
      
      const [updatedProject] = await db.update(bookProjects)
        .set({ 
          admin_password,
          updated_at: new Date()
        })
        .where(eq(bookProjects.id, id))
        .returning();
      
      if (!updatedProject) {
        return res.status(404).json({ error: "Project not found" });
      }
      
      res.json({ 
        success: true, 
        message: "Admin password updated successfully",
        admin_password: updatedProject.admin_password
      });
    } catch (error) {
      console.error("Error updating admin password:", error);
      res.status(500).json({ error: "Failed to update admin password" });
    }
  });

  app.put("/api/book-projects/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const data = insertBookProjectSchema.partial().parse(req.body);
      
      const project = await bookProjectService.updateProject(id, data);
      
      if (!project) {
        return res.status(404).json({ error: 'Book project not found' });
      }

      res.json({ project });
    } catch (error) {
      console.error('Error updating book project:', error);
      res.status(500).json({ error: 'Failed to update book project' });
    }
  });

  app.delete("/api/book-projects/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await bookProjectService.deleteProject(id);
      res.json({ message: 'Book project deleted successfully' });
    } catch (error) {
      console.error('Error deleting book project:', error);
      res.status(500).json({ error: 'Failed to delete book project' });
    }
  });

  // Fix photo submissions stuck in error status
  app.post("/api/fix-photo-errors", async (req, res) => {
    try {
      const updatedSubmissions = await db
        .update(submissions)
        .set({ 
          status: 'uploaded',
          updated_at: new Date()
        })
        .where(eq(submissions.status, 'error'))
        .returning();

      res.json({ 
        message: `Fixed ${updatedSubmissions.length} error submissions - they will be reprocessed`,
        fixedCount: updatedSubmissions.length
      });
    } catch (error) {
      console.error('Error fixing photo submissions:', error);
      res.status(500).json({ error: 'Failed to fix photo submissions' });
    }
  });

  // Test endpoint to reset the new submission for testing
  app.post("/api/test/reset-latest-submission", async (req, res) => {
    try {
      const [updatedSubmission] = await db
        .update(submissions)
        .set({ 
          status: 'uploaded',
          transcript: null,
          updated_at: new Date()
        })
        .where(eq(submissions.id, '93126a34-b3d0-4697-b66e-41035e2ab8da'))
        .returning();

      res.json({ 
        message: 'Reset latest submission for testing transcription fix',
        submission: updatedSubmission
      });
    } catch (error) {
      console.error('Error resetting test submission:', error);
      res.status(500).json({ error: 'Failed to reset test submission' });
    }
  });

  // DRAFTS API ENDPOINTS
  
  // Get all drafts (with optional project filter)
  app.get("/api/drafts", async (req, res) => {
    try {
      const { project } = req.query;
      
      let allDrafts;
      if (project) {
        allDrafts = await db.select()
          .from(chapters)
          .where(eq(chapters.book_project_id, project as string))
          .orderBy(desc(chapters.created_at));
      } else {
        allDrafts = await db.select()
          .from(chapters)
          .orderBy(desc(chapters.created_at));
      }
      
      res.json({ drafts: allDrafts });
    } catch (error) {
      console.error("Drafts fetch error:", error);
      res.status(500).json({ error: "Failed to fetch drafts" });
    }
  });

  // Generate new draft using Anthropic
  app.post("/api/drafts/generate", async (req, res) => {
    try {
      const { transcriptIds, prompt, projectId, title, targetLength, writingStyle, tone } = req.body;
      console.log('Draft generation request:', { transcriptIds, prompt: prompt?.substring(0, 100), projectId, title, targetLength, writingStyle, tone });

      if (!transcriptIds || !Array.isArray(transcriptIds) || transcriptIds.length === 0) {
        return res.status(400).json({ error: "No transcript IDs provided" });
      }

      if (!projectId) {
        return res.status(400).json({ error: "Project ID is required" });
      }

      // Check if Anthropic API key is available
      if (!process.env.ANTHROPIC_API_KEY) {
        return res.status(500).json({ 
          error: "AI service not configured",
          details: "Anthropic API key is missing - please set ANTHROPIC_API_KEY environment variable"
        });
      }

      // Fetch the selected transcripts
      const selectedTranscripts = await db.select()
        .from(submissions)
        .where(inArray(submissions.id, transcriptIds));

      console.log(`Found ${selectedTranscripts.length} transcripts for generation`);

      if (selectedTranscripts.length === 0) {
        return res.status(404).json({ error: "No transcripts found" });
      }

      // Use provided title or generate from contributor names
      const finalTitle = title || `Chapter: ${selectedTranscripts.map(t => t.contributor_name).join(', ')}`;

      console.log('Starting AI generation with Anthropic...');
      
      // Generate draft content using Anthropic with structured parameters
      const generatedContent = await anthropicService.generateDraftWithParameters(
        selectedTranscripts, 
        {
          customPrompt: prompt,
          targetLength,
          writingStyle,
          tone
        }
      );

      console.log('AI generation completed successfully');

      // Save the draft to database
      const [newDraft] = await db.insert(chapters).values({
        book_project_id: projectId,
        title: finalTitle,
        content: generatedContent,
        status: 'draft',
        source_interviews: JSON.stringify(transcriptIds),
        chapter_order: 0
      }).returning();

      console.log('Draft saved to database:', newDraft.id);

      res.json({ 
        message: "Draft generated successfully", 
        draft: newDraft 
      });
    } catch (error) {
      console.error("Draft generation error:", error);
      res.status(500).json({ 
        error: "Failed to generate draft",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Update existing draft
  app.put("/api/drafts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { content, title } = req.body;

      const updateData: any = {
        updated_at: new Date()
      };

      if (content !== undefined) updateData.content = content;
      if (title !== undefined) updateData.title = title;

      const [updatedDraft] = await db
        .update(chapters)
        .set(updateData)
        .where(eq(chapters.id, id))
        .returning();

      if (!updatedDraft) {
        return res.status(404).json({ error: 'Draft not found' });
      }

      res.json({ 
        message: "Draft updated successfully", 
        draft: updatedDraft 
      });
    } catch (error) {
      console.error("Draft update error:", error);
      res.status(500).json({ error: "Failed to update draft" });
    }
  });

  // Refine an existing chapter with AI
  app.post("/api/drafts/:id/refine", async (req, res) => {
    try {
      const { id } = req.params;
      const { instructions } = req.body;

      if (!instructions || !instructions.trim()) {
        return res.status(400).json({ error: "Refinement instructions are required" });
      }

      // Get the existing chapter
      const [existingChapter] = await db.select()
        .from(chapters)
        .where(eq(chapters.id, id));

      if (!existingChapter) {
        return res.status(404).json({ error: 'Chapter not found' });
      }

      if (!existingChapter.content) {
        return res.status(400).json({ error: 'Chapter has no content to refine' });
      }

      // Get original source submissions for full context
      let originalSources: any[] = [];
      if (existingChapter.source_interviews) {
        try {
          const sourceIds = JSON.parse(existingChapter.source_interviews);
          originalSources = await db.select()
            .from(submissions)
            .where(inArray(submissions.id, sourceIds));
        } catch (error) {
          console.error('Error parsing source interviews:', error);
        }
      }

      // Use Anthropic service to refine with full context
      const refinedContent = await anthropicService.improveExistingDraftWithSources(
        existingChapter.content,
        originalSources,
        instructions.trim()
      );

      // Update the chapter with refined content
      const [updatedChapter] = await db
        .update(chapters)
        .set({
          content: refinedContent,
          updated_at: new Date()
        })
        .where(eq(chapters.id, id))
        .returning();

      res.json({ 
        message: "Chapter refined successfully", 
        chapter: updatedChapter 
      });

    } catch (error) {
      console.error("Chapter refinement error:", error);
      res.status(500).json({ 
        error: "Failed to refine chapter",
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Delete draft
  app.delete("/api/drafts/:id", async (req, res) => {
    try {
      const { id } = req.params;

      // Check if draft exists
      const [existingDraft] = await db.select()
        .from(chapters)
        .where(eq(chapters.id, id));

      if (!existingDraft) {
        return res.status(404).json({ error: 'Draft not found' });
      }

      // Delete the draft
      await db.delete(chapters).where(eq(chapters.id, id));

      res.status(200).json({ message: 'Draft deleted successfully' });
    } catch (error) {
      console.error("Draft deletion error:", error);
      res.status(500).json({ error: "Failed to delete draft" });
    }
  });

  // Download database export
  app.get("/download-export", async (req, res) => {
    try {
      const fs = await import('fs');
      const path = await import('path');
      
      const exportFile = path.join(process.cwd(), 'exports', 'export-production-2025-10-25.tar.gz');
      
      if (!fs.existsSync(exportFile)) {
        return res.status(404).send('Export file not found. Please run the export script first.');
      }
      
      res.download(exportFile, 'my-club-history-production-export.tar.gz', (err) => {
        if (err) {
          console.error('Download error:', err);
          if (!res.headersSent) {
            res.status(500).send('Error downloading file');
          }
        }
      });
    } catch (error) {
      console.error("Export download error:", error);
      res.status(500).send('Error downloading export');
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}