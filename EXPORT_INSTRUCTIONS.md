# Database Export Tool - Instructions

This tool exports all content from your My Club History database with **no character limits** (unlike Excel's 32K cell limit). Perfect for backups, migrations, or comprehensive data downloads.

## What Gets Exported

The export creates an organized folder structure:

```
exports/export_2025-10-25/
├── database_export.json        # Complete database records (JSON format)
├── manifest.csv                # Index of all content
├── transcripts/                # Full text content (no truncation!)
│   ├── submission_abc123_interview_with_founder.txt
│   ├── submission_def456_club_history_story.txt
│   └── ...
├── chapters/                   # Published chapter content
│   ├── chapter_xyz789_early_years.txt
│   └── ...
└── files/                      # All uploaded media
    ├── audio/                  # Audio recordings
    ├── images/                 # Photos and scanned documents
    ├── documents/              # PDFs and text documents
    └── other/                  # Other file types
```

## Running Against Development Database (Local Testing)

```bash
# Export everything (database + files)
npx tsx server/export-database.ts

# Export to custom directory
EXPORT_DIR=./my-backup npx tsx server/export-database.ts

# Export database only (skip file downloads)
DOWNLOAD_FILES=false npx tsx server/export-database.ts
```

## Running Against Production Database

**Important:** You must have access to your production database credentials.

### Step 1: Get Production DATABASE_URL

1. Go to your Replit project
2. Open the "Secrets" tab or production environment settings
3. Copy the `DATABASE_URL` value (it looks like: `postgresql://user:password@host:port/database`)

### Step 2: Run Export

```bash
# Export from production database
DATABASE_URL="your-production-url-here" npx tsx server/export-database.ts

# Example with custom output directory
DATABASE_URL="postgresql://user:pass@host:5432/prod" \
EXPORT_DIR=./prod-backup-2025-10-25 \
npx tsx server/export-database.ts
```

### Step 3: Download the Export

The export will be saved in the `exports/` directory. You can:

1. **Download via Replit Shell:**
   - Zip the folder: `cd exports && tar -czf export.tar.gz export_2025-10-25/`
   - Download the `export.tar.gz` file from the Files panel

2. **Use Replit Storage:**
   - The files are in your Replit workspace
   - Access them through the Files panel

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | Development DB | PostgreSQL connection string |
| `EXPORT_DIR` | `./exports/export_YYYY-MM-DD` | Output directory |
| `DOWNLOAD_FILES` | `true` | Download files from Object Storage |
| `EXPORT_DATABASE` | `true` | Export database records as JSON |

## Export Options

### Full Export (Recommended)
```bash
# Everything: database + files + transcripts + chapters
npx tsx server/export-database.ts
```

### Database Only (Fast)
```bash
# Skip file downloads (good for quick data backups)
DOWNLOAD_FILES=false npx tsx server/export-database.ts
```

### Files Only
```bash
# Skip database export JSON (just download media)
EXPORT_DATABASE=false npx tsx server/export-database.ts
```

## Understanding the Output

### 1. database_export.json
Complete structured data export. Contains:
- All projects with metadata
- All submissions with full text (no truncation!)
- All chapters with complete content

**Use for:** Migrations, backups, data analysis

### 2. manifest.csv
Spreadsheet-friendly index showing:
- ID, Type, Title, Contributor
- Content type, source, creation date
- Whether item has text content and/or files

**Use for:** Quick overview, filtering, organization

### 3. transcripts/ folder
Individual text files for each submission with content:
- Interview transcripts (full length!)
- YouTube video transcripts
- OCR text from documents
- Pasted text content

**Format:**
```
Title: Interview with Club Founder
Contributor: John Smith
Date: 2025-10-20T14:30:00Z
Content Type: audio
Source: upload

================================================================================

[Full transcript with no character limits...]
```

**Use for:** Reading, searching, word processing, publishing

### 4. chapters/ folder
Individual text files for each published chapter:
- AI-generated chapter content
- Metadata (status, project, dates)

**Use for:** Publishing, editing, archival

### 5. files/ folder
All uploaded media organized by type:
- `audio/` - Recordings and audio interviews
- `images/` - Photos, scanned documents
- `documents/` - PDFs, text files
- `other/` - Everything else

**Use for:** Multimedia archives, republishing

## Excel Character Limit Workaround

**Problem:** Excel truncates cells at 32,767 characters, losing long transcripts.

**Solution:** This export tool creates:
1. **Individual text files** - No limits, full content preserved
2. **JSON export** - Complete structured data
3. **CSV manifest** - Spreadsheet-compatible index (just metadata, not full text)

For long content (transcripts >32K chars), use the text files instead of importing to Excel.

## Troubleshooting

### "DATABASE_URL environment variable is required"
You need to provide the database connection string:
```bash
DATABASE_URL="postgresql://..." npx tsx server/export-database.ts
```

### "Error downloading file: Object not found"
Some files may have been deleted from Object Storage. The export continues and reports errors at the end.

### Out of disk space
Large exports need space. Options:
1. Use `DOWNLOAD_FILES=false` to skip file downloads
2. Export to external storage
3. Delete old exports from `exports/` directory

### Export runs slowly
- File downloads take time (especially audio/video)
- Production databases may be slower than dev
- Progress updates appear every 10 files

## Best Practices

### Regular Backups
```bash
# Monthly backup script
#!/bin/bash
DATE=$(date +%Y-%m-%d)
DATABASE_URL="$PROD_DATABASE_URL" \
EXPORT_DIR="./backups/backup-$DATE" \
npx tsx server/export-database.ts
```

### Quick Data Check
```bash
# Fast database-only export for checking content
DOWNLOAD_FILES=false npx tsx server/export-database.ts
```

### Full Archive
```bash
# Complete export with everything
DATABASE_URL="$PROD_DATABASE_URL" \
EXPORT_DIR="./complete-archive-$(date +%Y%m%d)" \
npx tsx server/export-database.ts

# Zip it up
cd exports
tar -czf complete-archive.tar.gz complete-archive-*/
```

## Questions?

This export tool:
- ✅ Handles unlimited text length (no 32K Excel limit)
- ✅ Downloads all files from Object Storage
- ✅ Works with both dev and production databases
- ✅ Creates organized, readable output
- ✅ Generates CSV manifest for spreadsheets
- ✅ Exports complete JSON for migrations

For issues or questions, check the console output for detailed error messages.
