import { Request, Response } from 'express';
import multer from 'multer';
import { db } from './db';
import { bookProjects, submissions, users } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { extractFormData, detectFileType, getJotformSubmissionUrl } from './jotformUtils';
import { ObjectStorageService } from './objectStorage';

// Configure multer for multipart/form-data parsing
const upload = multer();

interface JotformWebhookPayload {
  rawRequest: string;
  submissionID: string;
  formID: string;
  [key: string]: any;
}

/**
 * Jotform webhook handler - receives form submissions
 * POST /api/webhooks/jotform/:projectId?secret=xxx
 */
export async function handleJotformWebhook(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { secret } = req.query;

    // Step 1: Validate project exists
    const [project] = await db
      .select()
      .from(bookProjects)
      .where(eq(bookProjects.id, projectId));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Step 2: Validate webhook secret
    if (!secret || secret !== project.jotform_webhook_secret) {
      console.error('Invalid webhook secret for project:', projectId);
      return res.status(401).json({ error: 'Invalid webhook secret' });
    }

    // Step 3: Parse webhook payload
    const payload: JotformWebhookPayload = req.body;

    if (!payload.rawRequest || !payload.submissionID) {
      return res.status(400).json({ error: 'Invalid webhook payload' });
    }

    console.log('Received Jotform webhook:', {
      projectId,
      submissionID: payload.submissionID,
      formID: payload.formID
    });

    // Step 4: Parse Jotform's URL-encoded rawRequest
    // Jotform sends rawRequest as URL-encoded form data, NOT JSON
    let parsedData: Record<string, any> = {};
    
    try {
      // Try parsing as URL-encoded first (standard Jotform format)
      const params = new URLSearchParams(payload.rawRequest);
      params.forEach((value, key) => {
        // Try to parse JSON values (Jotform sometimes nests JSON in params)
        try {
          parsedData[key] = JSON.parse(value);
        } catch {
          parsedData[key] = value;
        }
      });
    } catch {
      // Fallback: if rawRequest is already JSON (some Jotform configs)
      try {
        parsedData = JSON.parse(payload.rawRequest);
      } catch {
        console.error('Failed to parse rawRequest:', payload.rawRequest);
        return res.status(400).json({ error: 'Invalid rawRequest format' });
      }
    }
    
    // Step 5: Extract form data using smart detection
    const formData = extractFormData(JSON.stringify(parsedData));

    console.log('Extracted form data:', {
      name: formData.name,
      email: formData.email,
      filesCount: formData.files.length
    });

    // Step 6: Get or create user based on email
    let userId: string;
    
    const [user] = await db.select().from(users)
      .where(eq(users.email, formData.email || `jotform-${payload.submissionID}@temp.com`))
      .limit(1);
    
    if (user) {
      userId = user.id;
    } else {
      const [newUser] = await db.insert(users).values({
        email: formData.email || `jotform-${payload.submissionID}@temp.com`,
        name: formData.name?.full || 'Jotform Contributor'
      }).returning();
      userId = newUser.id;
    }

    // Step 6: Process each file in the submission
    const results = [];

    if (formData.files.length === 0) {
      // No files - create a single text-only submission
      const contributorName = formData.name?.full || 'Anonymous';
      
      const [submission] = await db.insert(submissions).values({
        user_id: userId,
        book_project_id: projectId,
        title: formData.description || `Submission from ${contributorName}`,
        contributor_name: contributorName,
        credit_name: contributorName,
        content_type: 'text',
        extracted_text: formData.description || '',
        has_consent: true, // Assume consent via Jotform
        source: 'jotform',
        jotform_submission_id: payload.submissionID,
        jotform_metadata: parsedData,
        status: 'transcribed', // Text submissions are ready immediately
        processing_status: 'completed'
      }).returning();

      results.push({ success: true, submission });
    } else {
      // Process each file separately
      for (const fileUrl of formData.files) {
        try {
          // Check for duplicate (idempotency)
          const [existing] = await db
            .select()
            .from(submissions)
            .where(
              and(
                eq(submissions.jotform_submission_id, payload.submissionID),
                eq(submissions.jotform_file_url, fileUrl)
              )
            );

          if (existing) {
            console.log('Skipping duplicate file:', fileUrl);
            results.push({ success: true, submission: existing, duplicate: true });
            continue;
          }

          // Detect file type
          const fileInfo = detectFileType(fileUrl);
          const contributorName = formData.name?.full || 'Anonymous';

          // Create submission record
          const [submission] = await db.insert(submissions).values({
            user_id: userId,
            book_project_id: projectId,
            title: formData.description || `${contributorName} - ${fileInfo.type}`,
            contributor_name: contributorName,
            credit_name: contributorName,
            content_type: fileInfo.type,
            has_consent: true,
            source: 'jotform',
            jotform_submission_id: payload.submissionID,
            jotform_file_url: fileUrl,
            jotform_metadata: parsedData,
            status: 'uploaded',
            processing_status: 'pending'
          }).returning();

          results.push({ success: true, submission });

          // Schedule async processing (download file, trigger transcription)
          processFileAsync(submission.id, fileUrl, fileInfo).catch(err => {
            console.error('Async processing error:', err);
          });

        } catch (error: any) {
          console.error('Error processing file:', fileUrl, error);
          
          // Still create a record with error status
          const [submission] = await db.insert(submissions).values({
            user_id: userId,
            book_project_id: projectId,
            title: formData.description || 'Jotform Submission',
            contributor_name: formData.name?.full || 'Anonymous',
            credit_name: formData.name?.full || 'Anonymous',
            content_type: 'unknown',
            has_consent: true,
            source: 'jotform',
            jotform_submission_id: payload.submissionID,
            jotform_file_url: fileUrl,
            jotform_metadata: parsedData,
            status: 'uploaded',
            processing_status: 'failed',
            error_message: error.message
          }).returning();

          results.push({ success: false, submission, error: error.message });
        }
      }
    }

    // Step 7: Update last synced timestamp
    await db
      .update(bookProjects)
      .set({ jotform_last_synced: new Date() })
      .where(eq(bookProjects.id, projectId));

    // Step 8: Return success (always 200 to prevent Jotform retries)
    return res.status(200).json({
      received: true,
      submissionID: payload.submissionID,
      processed: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results
    });

  } catch (error: any) {
    console.error('Jotform webhook error:', error);
    
    // Still return 200 to prevent Jotform from retrying
    return res.status(200).json({
      received: true,
      error: error.message,
      processed: 0,
      failed: 1
    });
  }
}

/**
 * Async file processing - downloads file and triggers transcription
 * Exported for use in manual import flow
 */
export async function processFileAsync(
  submissionId: string,
  fileUrl: string,
  fileInfo: ReturnType<typeof detectFileType>
) {
  try {
    console.log('Starting async file processing:', submissionId, fileUrl);

    // Update status to downloading
    await db
      .update(submissions)
      .set({ processing_status: 'processing' })
      .where(eq(submissions.id, submissionId));

    // Download file from Jotform S3
    const response = await fetch(fileUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`);
    }

    const fileBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(fileBuffer);

    // Determine filename and content type from URL
    const filename = fileUrl.split('/').pop() || 'file';
    const contentType = fileInfo.mimeType || 'application/octet-stream';

    // Get signed upload URL from Replit Object Storage
    const storageService = new ObjectStorageService();
    const uploadUrl = await storageService.getObjectEntityUploadURL();

    // Upload file to object storage
    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      body: buffer,
      headers: {
        'Content-Type': contentType,
      }
    });

    if (!uploadResponse.ok) {
      throw new Error(`Failed to upload to object storage: ${uploadResponse.statusText}`);
    }

    // Extract storage path from upload URL (format: /objects/uploads/{uuid})
    const storagePath = storageService.normalizeObjectEntityPath(uploadUrl);

    // Update submission with storage path
    await db
      .update(submissions)
      .set({
        audio_file_path: storagePath,
        original_filename: filename,
        processing_status: 'completed',
        status: fileInfo.shouldTranscribe ? 'uploaded' : 'transcribed' // Audio goes to uploaded for transcription
      })
      .where(eq(submissions.id, submissionId));

    console.log('File processing complete:', submissionId, storagePath);

    // Note: The existing event handler will pick up audio files and trigger transcription

  } catch (error: any) {
    console.error('Async processing failed:', error);
    
    await db
      .update(submissions)
      .set({
        processing_status: 'failed',
        error_message: error.message
      })
      .where(eq(submissions.id, submissionId));
  }
}

/**
 * Multer middleware export
 */
export const jotformUpload = upload.none(); // Jotform sends form data, not files directly
