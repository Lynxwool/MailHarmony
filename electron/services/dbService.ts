import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

const dbPath = path.join(app.getPath('userData'), 'mailharmony.db');
let db: Database.Database;

// Helper to access DB safely
function getDb() {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
}

export function initDB() {
  try {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');

    // Create tables
    db.exec(`
      CREATE TABLE IF NOT EXISTS emails (
        id TEXT PRIMARY KEY,
        threadId TEXT,
        subject TEXT,
        sender TEXT,
        snippet TEXT,
        body_summary TEXT,
        full_body TEXT,
        received_at INTEGER,
        category TEXT,
        is_processed INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        email_id TEXT,
        summary TEXT,
        description TEXT,
        start_time TEXT,
        end_time TEXT,
        status TEXT DEFAULT 'suggested',
        FOREIGN KEY(email_id) REFERENCES emails(id)
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);

    console.log('Database initialized at', dbPath);
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
}

export class DBService {
  constructor() { }

  public emailExists(id: string): boolean {
    const db = getDb();
    try {
      const stmt = db.prepare('SELECT 1 FROM emails WHERE id = ?');
      return !!stmt.get(id);
    } catch (e) {
      console.warn('Checking email existence failed', e);
      return false;
    }
  }

  public saveEmail(email: any): void {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO emails (id, threadId, subject, sender, snippet, body_summary, received_at, category, is_processed)
      VALUES (@id, @threadId, @subject, @sender, @snippet, @body_summary, @received_at, @category, 0)
    `);
    stmt.run(email);
  }

  public getEmails(category: string): any[] {
    const db = getDb();
    if (category === 'all') {
      return db.prepare('SELECT * FROM emails ORDER BY received_at DESC LIMIT 100').all();
    }
    return db.prepare('SELECT * FROM emails WHERE category = ? ORDER BY received_at DESC LIMIT 100').all(category);
  }
}

export const dbService = new DBService();
