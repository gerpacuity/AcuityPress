import { db } from '../db';
import { submissions } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { gladiaService } from './gladia';
import { ObjectStorageService } from '../objectStorage';
import { attributionService, type AttributionMetadata } from './attributionService';
import OpenAI from 'openai';

interface ProcessingState {
  [submissionId: string]: boolean;
}

const processingSubmissions: ProcessingState = {};

export async function startEventLoop(): Promise<void> {
  console.log('Starting event handler loop...');
  
  // Process submissions every 30 seconds
  setInterval(async () => {
    try {
      await processUploadedSubmissions();
      await processTranscribedSubmissions();
    } catch (error) {
      console.error('Event loop error:', error);
    }
  }, 30000);
}

async function processUploadedSubmissions(): Promise<void> {
  try {
    // Find submissions that need text extraction:
    // 1. Status = 'uploaded' (new submissions)
    // 2. Status = 'transcribed' but no transcript content (existing docs/images that were skipped)
    const uploadedSubmissions = await db.select()
      .from(submissions)
      .where(eq(submissions.status, 'uploaded'));
    
    // Also find existing documents/images that were marked as processed but have no text content
    const unprocessedContent = await db.select()
      .from(submissions)
      .where(eq(submissions.status, 'transcribed'));
    
    // Filter for documents/images without transcript content - but skip URLs and text-only content
    const needsReprocessing = unprocessedContent.filter(submission => {
      // Skip if already has transcript
      if (submission.transcript && submission.transcript.trim().length > 0) {
        return false;
      }
      
      // Skip URL submissions (they don't need extraction)
      if (submission.source_type === 'weblink' || submission.file_type === 'url') {
        return false;
      }
      
      // Skip if no file path (text-only submissions)
      if (!submission.audio_file_path || submission.audio_file_path.trim().length === 0) {
        return false;
      }
      
      return (submission.file_type === 'document' || submission.file_type === 'photo' || submission.file_type === 'image');
    });
    
    // Combine new uploads and content that needs reprocessing
    const allSubmissions = [...uploadedSubmissions, ...needsReprocessing];
    
    console.log(`Processing ${uploadedSubmissions.length} new uploads and ${needsReprocessing.length} existing items that need text extraction`);

    for (const submission of allSubmissions) {
      if (processingSubmissions[submission.id]) {
        continue; // Skip if already processing
      }
      
      // Skip URL submissions and text-only content that doesn't need file processing
      if (submission.source_type === 'weblink' || submission.file_type === 'url') {
        console.log(`Skipping URL submission: ${submission.id}`);
        continue;
      }
      
      if (!submission.audio_file_path) {
        console.log(`Skipping text-only submission: ${submission.id}`);
        continue;
      }

      // Use frontend-detected file type if available, otherwise fall back to extension detection
      let fileType = submission.file_type;
      
      if (!fileType) {
        // Fallback to extension-based detection for backward compatibility
        const getFileExtension = (filename: string | null | undefined): string | undefined => {
          if (!filename || !filename.includes('.')) return undefined;
          return filename.split('.').pop()?.toLowerCase();
        };
        
        const fileExtension = getFileExtension(submission.title) || getFileExtension(submission.audio_file_path);
        console.log(`No frontend file type, detecting from extension: ${fileExtension || 'none'}`);
        
        if (['mp3', 'wav', 'm4a', 'flac', 'webm', 'aac', 'ogg'].includes(fileExtension || '')) {
          fileType = 'audio';
        } else if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'bmp'].includes(fileExtension || '')) {
          fileType = 'photo';
        } else if (fileExtension) {
          fileType = 'document';
        } else {
          fileType = 'audio'; // Default assumption for files without extension
        }
      }

      // Process different file types appropriately
      if (fileType !== 'audio') {
        console.log(`Processing ${fileType} for ${submission.id}`);
        
        try {
          let extractedText: string | null = null;
          let finalStatus: string = 'uploaded';

          if (fileType === 'document') {
            // Extract text from documents
            console.log(`Extracting text from document: ${submission.id}`);
            extractedText = await extractDocumentText(submission);
            finalStatus = 'transcribed';
          } else if (fileType === 'photo' || fileType === 'image') {
            // Extract text from images using OCR
            console.log(`Extracting text from image: ${submission.id}`);
            extractedText = await extractImageText(submission);
            finalStatus = 'transcribed';
          }

          // Update submission with extracted text
          await db.update(submissions)
            .set({ 
              status: finalStatus,
              transcript: extractedText,
              updated_at: new Date()
            })
            .where(eq(submissions.id, submission.id));

          console.log(`Completed processing ${fileType} for ${submission.id}, extracted ${extractedText?.length || 0} characters`);
        } catch (error) {
          console.error(`Error processing ${fileType} for ${submission.id}:`, error);
          // Still mark as uploaded even if text extraction fails
          await db.update(submissions)
            .set({ 
              status: 'uploaded',
              updated_at: new Date()
            })
            .where(eq(submissions.id, submission.id));
        }
        continue;
      }

      console.log(`Starting transcription for submission ${submission.id}`);
      processingSubmissions[submission.id] = true;

      try {
        // Update status to transcribing
        await db.update(submissions)
          .set({ 
            status: 'transcribing',
            updated_at: new Date()
          })
          .where(eq(submissions.id, submission.id));

        // Download audio file from object storage and transcribe
        const objectStorage = new ObjectStorageService();
        const audioFile = await objectStorage.getObjectEntityFile(submission.audio_file_path);
        
        // Get audio file content for Gladia transcription
        const stream = audioFile.createReadStream();
        const chunks: Buffer[] = [];
        
        for await (const chunk of stream) {
          chunks.push(chunk);
        }
        
        const audioBuffer = Buffer.concat(chunks);
        
        let attributionMetadata: AttributionMetadata | null = null;
        let attributionSummary: string | null = null;
        
        console.log(`Processing file: ${submission.title}, detected type: ${fileType}`);
        
        // This code only runs for audio files now, so we can remove image/document analysis
        // Image and document analysis should happen in the non-audio section above
        
        // For audio files, we might still want to do attribution analysis if needed
        // but for now, let's focus on transcription
        
        if (false) { // Placeholder to maintain structure
          console.log(`Analyzing document for attribution: ${submission.id}`);
          // For documents, we'd need to extract text first - simplified for now
          const textContent = audioBuffer.toString('utf8'); // This is a simplification
          attributionMetadata = await attributionService.analyzeDocument(textContent, submission.title || submission.audio_file_path || '');
          attributionSummary = attributionService.generateAttributionSummary(attributionMetadata);
        }

        let transcript = '';
        // Only transcribe audio files (not images or documents)
        if (fileType === 'audio') {
          console.log(`Transcribing audio file: ${submission.id}`);
          // Transcribe using Gladia (no chunking needed - handles large files directly)
          transcript = await gladiaService.transcribeAudio(audioBuffer, `submission-${submission.id}.audio`);
        }

        // Update submission with transcription/attribution - final status is 'transcribed' (ready for manual chapter creation)
        await db.update(submissions)
          .set({ 
            extracted_text: transcript || null,
            attribution_metadata: attributionMetadata ? JSON.stringify(attributionMetadata) : null,
            attribution_summary: attributionSummary,
            status: 'transcribed',
            updated_at: new Date()
          })
          .where(eq(submissions.id, submission.id));

        if (transcript) {
          console.log(`Audio transcription completed for submission ${submission.id}`);
        }
        if (attributionSummary) {
          console.log(`Attribution analysis completed for submission ${submission.id}: ${attributionSummary}`);
        }
      } catch (error) {
        console.error(`Error processing submission ${submission.id}:`, error);
        await db.update(submissions)
          .set({ 
            status: 'error',
            updated_at: new Date()
          })
          .where(eq(submissions.id, submission.id));
      } finally {
        delete processingSubmissions[submission.id];
      }
    }
  } catch (error) {
    console.error('Error processing uploaded submissions:', error);
  }
}

async function processTranscribedSubmissions(): Promise<void> {
  // Removed: No automatic chapter synthesis
  // Interviews remain in 'transcribed' status as source material for manual chapter creation
}

/**
 * Extract text content from uploaded documents
 */
async function extractDocumentText(submission: any): Promise<string | null> {
  try {
    if (!submission.audio_file_path) {
      return null;
    }

    // Download the document file
    const objectStorage = new ObjectStorageService();
    const documentFile = await objectStorage.getObjectEntityFile(submission.audio_file_path);
    
    // Get document content
    const stream = documentFile.createReadStream();
    const chunks: Buffer[] = [];
    
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    
    const documentBuffer = Buffer.concat(chunks);
    
    // Try to extract text based on file type
    const filename = submission.original_filename || submission.title || '';
    const extension = filename.toLowerCase().split('.').pop();

    if (extension === 'txt' || extension === 'md') {
      // Plain text files
      return documentBuffer.toString('utf8');
    } else if (extension === 'pdf' || extension === 'doc' || extension === 'docx') {
      // For PDFs and Word documents, use GPT-4 to extract text
      // Convert to base64 for API
      const base64Content = documentBuffer.toString('base64');
      
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are a document text extraction expert. Extract all readable text content from the provided document. Return only the extracted text content, no commentary or formatting notes.'
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Extract all text content from this ${extension?.toUpperCase()} document. Preserve formatting and structure where possible.`
              },
              {
                type: 'text',
                text: `Document filename: ${filename}`
              }
            ]
          }
        ],
        max_tokens: 12000, // Increased for longer vintage documents and multi-page PDFs
      });

      return response.choices[0]?.message?.content || null;
    } else {
      // Try to read as text for other file types
      const textContent = documentBuffer.toString('utf8');
      // Check if it looks like readable text (not binary)
      if (textContent.length > 0 && /^[\x20-\x7E\s]*$/.test(textContent.substring(0, 500))) {
        return textContent;
      }
      return null;
    }
  } catch (error) {
    console.error('Error extracting document text:', error);
    return null;
  }
}

/**
 * Extract text content from uploaded images using OCR
 */
async function extractImageText(submission: any): Promise<string | null> {
  try {
    if (!submission.audio_file_path) {
      return null;
    }

    // Download the image file
    const objectStorage = new ObjectStorageService();
    const imageFile = await objectStorage.getObjectEntityFile(submission.audio_file_path);
    
    // Get image content
    const stream = imageFile.createReadStream();
    const chunks: Buffer[] = [];
    
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    
    const imageBuffer = Buffer.concat(chunks);
    const base64Image = imageBuffer.toString('base64');
    
    // Determine image format
    const filename = submission.original_filename || submission.title || '';
    const extension = filename.toLowerCase().split('.').pop() || 'jpg';
    const mimeType = `image/${extension === 'jpg' ? 'jpeg' : extension}`;

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are an OCR expert. Extract all readable text content from the provided image. This may include printed text, handwritten text, signs, documents, or any other text visible in the image. Return only the extracted text content, preserving layout and formatting where possible.'
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Extract all text content from this image. Include any visible text, whether printed or handwritten.'
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`
              }
            }
          ]
        }
      ],
      max_tokens: 2000,
    });

    return response.choices[0]?.message?.content || null;
  } catch (error) {
    console.error('Error extracting image text:', error);
    return null;
  }
}