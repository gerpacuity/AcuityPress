import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@shared/schema";

// Helper function to generate readable share IDs
function generateShareId(): string {
  const adjectives = ['amazing', 'brave', 'creative', 'dynamic', 'elegant', 'friendly', 'golden', 'historic', 'inspiring', 'joyful'];
  const nouns = ['stories', 'memories', 'voices', 'tales', 'legacy', 'heritage', 'chronicle', 'history', 'archive', 'collection'];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const number = Math.floor(Math.random() * 1000);
  return `${adjective}-${noun}-${number}`;
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL not found");
}

const client = postgres(process.env.DATABASE_URL);
export const db = drizzle(client, { schema });

// Initialize database - PostgreSQL tables already created via SQL
export async function initializeDatabase() {
  try {
    // Test connection by querying existing tables
    await client`SELECT 1`;
    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Database initialization error:", error);
  }
}
