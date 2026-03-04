import { sql } from "drizzle-orm";
import { pgTable, varchar, text, integer, boolean, timestamp, unique, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Helper function to generate readable share IDs
function generateShareId(): string {
  const adjectives = ['amazing', 'brave', 'creative', 'dynamic', 'elegant', 'friendly', 'golden', 'historic', 'inspiring', 'joyful'];
  const nouns = ['stories', 'memories', 'voices', 'tales', 'legacy', 'heritage', 'chronicle', 'history', 'archive', 'collection'];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const number = Math.floor(Math.random() * 1000);
  return `${adjective}-${noun}-${number}`;
}

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").notNull().unique(),
  password: varchar("password"), // Optional - public contributors don't need passwords
  name: varchar("name"),
  created_at: timestamp("created_at").defaultNow(),
});

// Helper function to generate admin passwords
function generateAdminPassword(): string {
  const words = ['canyon', 'river', 'forest', 'mountain', 'ocean', 'valley', 'bridge', 'garden', 'castle', 'tower'];
  const word = words[Math.floor(Math.random() * words.length)];
  const number = Math.floor(Math.random() * 10000);
  return `${word}-${number}`;
}

// Book projects to organize stories
export const bookProjects = pgTable("book_projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  status: varchar("status").notNull().default('active'), // active, completed, archived
  share_id: varchar("share_id").notNull().unique().default(sql`substr(md5(random()::text), 1, 10)`), // Unique shareable identifier
  admin_password: varchar("admin_password").notNull().default(sql`concat('hero-', floor(random() * 10000)::text)`), // Club-specific admin password
  cover_image_url: varchar("cover_image_url"),
  created_by: varchar("created_by").references(() => users.id).notNull(),
  
  // Jotform integration fields
  jotform_url: text("jotform_url"), // URL to club's Jotform collection form
  jotform_form_id: varchar("jotform_form_id"), // Jotform form ID for API import
  jotform_webhook_secret: varchar("jotform_webhook_secret"), // Secret token for webhook validation
  jotform_last_synced: timestamp("jotform_last_synced"), // Last successful webhook/sync timestamp
  
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const submissions = pgTable("submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: varchar("user_id").references(() => users.id).notNull(),
  book_project_id: varchar("book_project_id").references(() => bookProjects.id),
  title: varchar("title").notNull(),
  contributor_name: varchar("contributor_name").notNull(),
  credit_name: varchar("credit_name").notNull(),
  time_period: varchar("time_period"),
  location: varchar("location"),
  notes: text("notes"),
  attribution_metadata: text("attribution_metadata"), // JSON string of detected attribution info
  attribution_summary: text("attribution_summary"), // Human-readable attribution summary
  has_consent: boolean("has_consent").notNull().default(false),
  
  // Unified Content Model Fields
  content_type: varchar("content_type").notNull().default('text'), // 'url' | 'text' | 'audio' | 'document' | 'image'
  raw_url: varchar("raw_url"), // Direct URL for 'url' content type (Claude processes during chapter generation)
  extracted_text: text("extracted_text"), // Processed content: transcripts, OCR text, or direct text input
  processing_status: varchar("processing_status").notNull().default('ready'), // 'ready' | 'processing' | 'completed' | 'failed'
  
  // Legacy fields (keeping for backward compatibility during migration)
  status: varchar("status").notNull().default('uploaded'), // uploaded -> transcribing -> transcribed -> approved/rejected
  moderation_status: varchar("moderation_status").default('pending'), // pending -> approved -> rejected -> flagged
  moderation_notes: text("moderation_notes"),
  moderated_by: varchar("moderated_by").references(() => users.id),
  moderated_at: timestamp("moderated_at"),
  
  // File storage fields (for file-based content types)
  audio_file_path: varchar("audio_file_path"), // Object storage path
  original_filename: varchar("original_filename"), // Original filename when uploaded
  source_type: varchar("source_type").notNull().default('upload'), // 'upload', 'recording', 'youtube', 'weblink'
  source_url: varchar("source_url"), // Original URL for youtube/weblink imports
  source_metadata: text("source_metadata"), // JSON metadata from source (title, author, publish_date, etc.)
  retrieved_at: timestamp("retrieved_at"), // When URL content was retrieved
  
  // Jotform integration fields
  source: varchar("source").notNull().default('native'), // 'native' | 'jotform' - submission origin
  jotform_submission_id: varchar("jotform_submission_id"), // Jotform's submission ID for grouping
  jotform_metadata: jsonb("jotform_metadata"), // Full rawRequest JSON for debugging/audit
  jotform_file_url: varchar("jotform_file_url"), // Original Jotform S3 URL
  error_message: text("error_message"), // Error details if processing failed
  
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Unique constraint to prevent duplicate file processing from same Jotform submission
  uniqueJotformFile: unique("unique_jotform_file").on(table.jotform_submission_id, table.jotform_file_url),
}));

// New table for chapters (separate from interviews)
export const chapters = pgTable("chapters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  book_project_id: varchar("book_project_id").references(() => bookProjects.id).notNull(),
  title: varchar("title").notNull(),
  content: text("content"), // GPT-5 synthesized chapter content
  status: varchar("status").notNull().default('draft'), // draft -> review -> approved
  source_interviews: text("source_interviews"), // JSON array of submission IDs
  chapter_order: integer("chapter_order").notNull().default(0),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  submission_id: varchar("submission_id").references(() => submissions.id).notNull(),
  paragraph_index: integer("paragraph_index").notNull(),
  user_id: varchar("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  type: varchar("type").notNull().default('comment'), // 'comment', 'approval', 'flag'
  created_at: timestamp("created_at").defaultNow(),
});

export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  submission_id: varchar("submission_id").references(() => submissions.id).notNull(),
  title: text("title"),
  file_path: varchar("file_path"),
  contributor: text("contributor"),
  location: text("location"),
  period: text("period"),
  status: text("status"),
  extract_intent: boolean("extract_intent"),
  external_ocr_needed: boolean("external_ocr_needed"),
  external_ocr_text: text("external_ocr_text"),
  created_at: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  created_at: true,
});

export const insertBookProjectSchema = createInsertSchema(bookProjects).omit({
  id: true,
  created_by: true,
  created_at: true,
  updated_at: true,
});

export const insertSubmissionSchema = createInsertSchema(submissions).omit({
  id: true,
  user_id: true,
  status: true,
  audio_file_path: true,
  created_at: true,
  updated_at: true,
});

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  user_id: true,
  created_at: true,
});

export const insertChapterSchema = createInsertSchema(chapters).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

// Types
export type User = typeof users.$inferSelect;
export type NewUser = z.infer<typeof insertUserSchema>;

export type BookProject = typeof bookProjects.$inferSelect;
export type NewBookProject = z.infer<typeof insertBookProjectSchema>;

export type Submission = typeof submissions.$inferSelect;
export type NewSubmission = z.infer<typeof insertSubmissionSchema>;

export type Comment = typeof comments.$inferSelect;
export type NewComment = z.infer<typeof insertCommentSchema>;

export type Chapter = typeof chapters.$inferSelect;
export type NewChapter = z.infer<typeof insertChapterSchema>;

// Club Progress Tracking Tables
export const clubProgress = pgTable("club_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  book_project_id: varchar("book_project_id").references(() => bookProjects.id).notNull(),
  current_phase: varchar("current_phase").notNull().default('foundation'), // foundation | collection | processing | production
  phase_start_date: timestamp("phase_start_date").defaultNow(),
  target_completion_date: timestamp("target_completion_date"),
  is_locked: boolean("is_locked").notNull().default(false), // True when phase is locked and cannot be modified
  admin_override_reason: text("admin_override_reason"), // Reason for any admin overrides
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const themeSelections = pgTable("theme_selections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  book_project_id: varchar("book_project_id").references(() => bookProjects.id).notNull(),
  theme_type: varchar("theme_type").notNull(), // 'interview' | 'photo' | 'written'
  theme_id: varchar("theme_id").notNull(), // Reference to predefined theme constant
  target_count: integer("target_count").notNull(), // How many items needed for this theme
  is_locked: boolean("is_locked").notNull().default(false), // True when selections are finalized
  created_at: timestamp("created_at").defaultNow(),
});

export const contentTargets = pgTable("content_targets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  book_project_id: varchar("book_project_id").references(() => bookProjects.id).notNull(),
  theme_id: varchar("theme_id").notNull(), // Links to themeSelections
  content_type: varchar("content_type").notNull(), // 'interview' | 'written' | 'photo'
  current_count: integer("current_count").notNull().default(0), // Current number of submissions
  is_complete: boolean("is_complete").notNull().default(false), // Manually marked complete by admin
  completion_notes: text("completion_notes"), // Admin notes about completion
  last_updated: timestamp("last_updated").defaultNow(),
});

export const communityEvents = pgTable("community_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  book_project_id: varchar("book_project_id").references(() => bookProjects.id).notNull(),
  event_type: varchar("event_type").notNull(), // 'members_night' | 'preview_night' | 'social_launch' | 'book_launch'
  scheduled_date: timestamp("scheduled_date"),
  status: varchar("status").notNull().default('planned'), // planned | completed | cancelled
  attendance_count: integer("attendance_count"),
  content_collected: integer("content_collected"), // Number of new submissions from event
  notes: text("notes"),
  created_at: timestamp("created_at").defaultNow(),
});

export const themeAssignments = pgTable("theme_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  book_project_id: varchar("book_project_id").references(() => bookProjects.id).notNull(),
  theme_id: varchar("theme_id").notNull(), // Links to THEMES constants
  content_type: varchar("content_type").notNull(), // 'interview' | 'photo' | 'written'
  
  // Assignment details
  title: varchar("title").notNull(), // "Interview with John Smith" | "Championship memories essay" | "1980s team photos"
  assigned_to: varchar("assigned_to").notNull(), // Person responsible for completing this assignment
  secondary_person: varchar("secondary_person"), // For interviews: the interviewee | For written: co-author | For photos: source contact
  target_description: text("target_description"), // Specific guidance for this assignment
  
  // Status tracking
  is_completed: boolean("is_completed").notNull().default(false),
  completion_notes: text("completion_notes"), // Notes when marked complete
  submission_id: varchar("submission_id").references(() => submissions.id), // Link to actual submission when completed
  
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

// Insert schemas for new tables
export const insertClubProgressSchema = createInsertSchema(clubProgress).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const insertThemeSelectionSchema = createInsertSchema(themeSelections).omit({
  id: true,
  created_at: true,
});

export const insertContentTargetSchema = createInsertSchema(contentTargets).omit({
  id: true,
  last_updated: true,
});

export const insertCommunityEventSchema = createInsertSchema(communityEvents).omit({
  id: true,
  created_at: true,
});

export const insertThemeAssignmentSchema = createInsertSchema(themeAssignments).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

// Types for new tables
export type ClubProgress = typeof clubProgress.$inferSelect;
export type NewClubProgress = z.infer<typeof insertClubProgressSchema>;

export type ThemeSelection = typeof themeSelections.$inferSelect;
export type NewThemeSelection = z.infer<typeof insertThemeSelectionSchema>;

export type ContentTarget = typeof contentTargets.$inferSelect;
export type NewContentTarget = z.infer<typeof insertContentTargetSchema>;

export type CommunityEvent = typeof communityEvents.$inferSelect;
export type NewCommunityEvent = z.infer<typeof insertCommunityEventSchema>;

export type ThemeAssignment = typeof themeAssignments.$inferSelect;
export type NewThemeAssignment = z.infer<typeof insertThemeAssignmentSchema>;
