import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../shared/schema';
import fs from 'fs/promises';
import path from 'path';
import { ObjectStorageService, objectStorageClient } from './objectStorage';

interface ExportOptions {
  outputDir: string;
  downloadFiles: boolean;
  exportDatabase: boolean;
}

async function exportDatabase(options: ExportOptions) {
  console.log('🚀 Starting database export...\n');

  // Connect to database
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required');
  }

  console.log(`📊 Connecting to database...`);
  const client = postgres(databaseUrl);
  const db = drizzle(client, { schema });

  // Create output directory structure
  const { outputDir, downloadFiles, exportDatabase: exportDb } = options;
  await fs.mkdir(outputDir, { recursive: true });
  await fs.mkdir(path.join(outputDir, 'transcripts'), { recursive: true });
  await fs.mkdir(path.join(outputDir, 'chapters'), { recursive: true });
  await fs.mkdir(path.join(outputDir, 'files', 'audio'), { recursive: true });
  await fs.mkdir(path.join(outputDir, 'files', 'images'), { recursive: true });
  await fs.mkdir(path.join(outputDir, 'files', 'documents'), { recursive: true });
  await fs.mkdir(path.join(outputDir, 'files', 'other'), { recursive: true });

  console.log(`📁 Created output directory: ${outputDir}\n`);

  // Fetch all data
  console.log('📥 Fetching data from database...');
  const [projects, submissions, chapters] = await Promise.all([
    db.select().from(schema.bookProjects),
    db.select().from(schema.submissions),
    db.select().from(schema.chapters),
  ]);

  console.log(`   ✓ Found ${projects.length} projects`);
  console.log(`   ✓ Found ${submissions.length} submissions`);
  console.log(`   ✓ Found ${chapters.length} chapters\n`);

  // Export database records as JSON
  if (exportDb) {
    console.log('💾 Exporting database records...');
    await fs.writeFile(
      path.join(outputDir, 'database_export.json'),
      JSON.stringify({ projects, submissions, chapters }, null, 2)
    );
    console.log('   ✓ Saved database_export.json\n');
  }

  // Export full transcripts (no character limits!)
  console.log('📝 Exporting transcripts and extracted text...');
  let transcriptCount = 0;
  for (const submission of submissions) {
    if (submission.extracted_text && submission.extracted_text.trim()) {
      const filename = `submission_${submission.id}_${sanitizeFilename(submission.title || 'untitled')}.txt`;
      await fs.writeFile(
        path.join(outputDir, 'transcripts', filename),
        `Title: ${submission.title || 'Untitled'}\n` +
        `Contributor: ${submission.contributor_name || 'Unknown'}\n` +
        `Date: ${submission.created_at}\n` +
        `Content Type: ${submission.content_type}\n` +
        `Source: ${submission.source || 'upload'}\n` +
        `Source Type: ${submission.source_type || 'upload'}\n` +
        `\n${'='.repeat(80)}\n\n` +
        submission.extracted_text
      );
      transcriptCount++;
    }
  }
  console.log(`   ✓ Exported ${transcriptCount} transcripts\n`);

  // Export chapter content
  console.log('📖 Exporting chapters...');
  let chapterCount = 0;
  for (const chapter of chapters) {
    if (chapter.content && chapter.content.trim()) {
      const filename = `chapter_${chapter.id}_${sanitizeFilename(chapter.title || 'untitled')}.txt`;
      await fs.writeFile(
        path.join(outputDir, 'chapters', filename),
        `Title: ${chapter.title || 'Untitled'}\n` +
        `Project ID: ${chapter.book_project_id}\n` +
        `Status: ${chapter.status}\n` +
        `Created: ${chapter.created_at}\n` +
        `Updated: ${chapter.updated_at}\n` +
        `\n${'='.repeat(80)}\n\n` +
        chapter.content
      );
      chapterCount++;
    }
  }
  console.log(`   ✓ Exported ${chapterCount} chapters\n`);

  // Download files from Object Storage
  let downloadCount = 0;
  let errorCount = 0;

  if (downloadFiles) {
    console.log('📦 Downloading files from Object Storage...');
    const storageService = new ObjectStorageService();

    for (const submission of submissions) {
      const filePath = submission.audio_file_path;
      if (filePath) {
        try {
          // Extract object path from storage path
          const objectPath = filePath.startsWith('/objects/') ? filePath : `/objects/${filePath}`;
          
          // Get file from object storage
          const file = await storageService.getObjectEntityFile(objectPath);
          
          // Download file content
          const [fileContent] = await file.download();
          
          // Determine file category and extension
          const category = categorizeFile(submission.content_type, submission.original_filename || filePath);
          const extension = path.extname(submission.original_filename || filePath) || getExtensionFromContentType(submission.content_type);
          const filename = `${submission.id}_${sanitizeFilename(submission.title || 'untitled')}${extension}`;
          
          await fs.writeFile(
            path.join(outputDir, 'files', category, filename),
            fileContent
          );
          
          downloadCount++;
          if (downloadCount % 10 === 0) {
            console.log(`   ... downloaded ${downloadCount} files`);
          }
        } catch (error) {
          errorCount++;
          console.log(`   ⚠️  Error downloading ${filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
    }
    console.log(`   ✓ Downloaded ${downloadCount} files (${errorCount} errors)\n`);
  }

  // Generate manifest CSV
  console.log('📋 Generating manifest...');
  const manifestLines = [
    'ID,Type,Title,Contributor,Content Type,Source,Created,Has Text,Has File,File Path'
  ];

  for (const submission of submissions) {
    manifestLines.push([
      submission.id,
      'submission',
      escapeCSV(submission.title || ''),
      escapeCSV(submission.contributor_name || ''),
      submission.content_type || '',
      submission.source || 'upload',
      submission.created_at?.toISOString() || '',
      submission.extracted_text ? 'yes' : 'no',
      submission.audio_file_path ? 'yes' : 'no',
      escapeCSV(submission.audio_file_path || '')
    ].join(','));
  }

  for (const chapter of chapters) {
    manifestLines.push([
      chapter.id,
      'chapter',
      escapeCSV(chapter.title || ''),
      '',
      'chapter',
      '',
      chapter.created_at?.toISOString() || '',
      'yes',
      'no',
      ''
    ].join(','));
  }

  await fs.writeFile(
    path.join(outputDir, 'manifest.csv'),
    manifestLines.join('\n')
  );
  console.log('   ✓ Saved manifest.csv\n');

  // Generate summary
  console.log('📊 Export Summary:');
  console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`   Projects:     ${projects.length}`);
  console.log(`   Submissions:  ${submissions.length}`);
  console.log(`   Chapters:     ${chapters.length}`);
  console.log(`   Transcripts:  ${transcriptCount}`);
  if (downloadFiles) {
    console.log(`   Files:        ${downloadCount} downloaded, ${errorCount} errors`);
  }
  console.log('   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`\n✅ Export complete! Output saved to: ${outputDir}\n`);

  await client.end();
}

// Helper functions
function sanitizeFilename(name: string): string {
  return name
    .replace(/[^a-z0-9_\-]/gi, '_')
    .replace(/_+/g, '_')
    .substring(0, 100);
}

function categorizeFile(contentType: string | null, filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  
  if (!contentType) {
    if (['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.aac'].includes(ext)) return 'audio';
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(ext)) return 'images';
    if (['.pdf', '.doc', '.docx', '.txt'].includes(ext)) return 'documents';
    return 'other';
  }

  if (contentType.includes('audio')) return 'audio';
  if (contentType.includes('image')) return 'images';
  if (contentType.includes('recording')) return 'audio';
  if (contentType.includes('photo')) return 'images';
  if (contentType.includes('document')) return 'documents';
  return 'other';
}

function getExtensionFromContentType(contentType: string | null): string {
  if (!contentType) return '';
  if (contentType.includes('audio')) return '.mp3';
  if (contentType.includes('image')) return '.jpg';
  if (contentType.includes('pdf')) return '.pdf';
  return '';
}

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

// Main execution
const outputDir = process.env.EXPORT_DIR || `./exports/export_${new Date().toISOString().split('T')[0]}`;
const downloadFiles = process.env.DOWNLOAD_FILES !== 'false';
const exportDb = process.env.EXPORT_DATABASE !== 'false';

exportDatabase({ outputDir, downloadFiles, exportDatabase: exportDb })
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Export failed:', error);
    process.exit(1);
  });
