import sqlite3 from 'sqlite3';
import { z } from 'zod';

export const GameSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().optional(),
  gameData: z.string(), // JSON string of the complete game document
  version: z.string().default('1.0.0'),
  createdAt: z.string(),
  updatedAt: z.string(),
  author: z.string().optional(),
  isPublic: z.boolean().default(false)
});

export const AssetSchema = z.object({
  id: z.string().uuid(),
  filename: z.string(),
  originalName: z.string(),
  mimeType: z.string(),
  size: z.number(),
  path: z.string(),
  gameId: z.string().uuid().optional(), // Assets can belong to specific games
  uploadedAt: z.string(),
  tags: z.string().optional(), // JSON array of tags
  folder: z.string().optional(), // Folder path like 'images/sprites'
  isPublic: z.boolean().default(false),
  author: z.string().optional(),
  downloads: z.number().default(0)
});

export type Game = z.infer<typeof GameSchema>;
export type Asset = z.infer<typeof AssetSchema>;

let db: sqlite3.Database;

export function initDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database('game-engine.db', (err) => {
      if (err) {
        reject(err);
        return;
      }

      // Enable WAL mode for better concurrent access
      db.run('PRAGMA journal_mode = WAL', (err) => {
        if (err) {
          console.warn('WAL mode not enabled:', err);
        }
      });

      // Create tables sequentially to ensure they exist
      db.serialize(() => {
        // Create games table
        db.run(`
          CREATE TABLE IF NOT EXISTS games (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            gameData TEXT NOT NULL,
            version TEXT DEFAULT '1.0.0',
            createdAt TEXT NOT NULL,
            updatedAt TEXT NOT NULL,
            author TEXT,
            isPublic BOOLEAN DEFAULT 0
          )
        `, (err) => {
          if (err) console.error('Error creating games table:', err);
        });

        // Create assets table
        db.run(`
          CREATE TABLE IF NOT EXISTS assets (
            id TEXT PRIMARY KEY,
            filename TEXT NOT NULL,
            originalName TEXT NOT NULL,
            mimeType TEXT NOT NULL,
            size INTEGER NOT NULL,
            path TEXT NOT NULL,
            gameId TEXT,
            uploadedAt TEXT NOT NULL,
            tags TEXT,
            folder TEXT,
            isPublic BOOLEAN DEFAULT 0,
            author TEXT,
            downloads INTEGER DEFAULT 0,
            FOREIGN KEY (gameId) REFERENCES games(id) ON DELETE SET NULL
          )
        `, (err) => {
          if (err) console.error('Error creating assets table:', err);
        });

        // Create indexes for better performance
        db.run(`CREATE INDEX IF NOT EXISTS idx_games_author ON games(author)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_games_public ON games(isPublic)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_assets_game ON assets(gameId)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_assets_mime ON assets(mimeType)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_assets_public ON assets(isPublic)`);
        db.run(`CREATE INDEX IF NOT EXISTS idx_assets_folder ON assets(folder)`);

        console.log('✅ Database initialized successfully');
        resolve();
      });
    });
  });
}

export function getDatabase(): sqlite3.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}