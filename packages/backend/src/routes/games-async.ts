import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { getDatabase, GameSchema, type Game } from '../models/database.js';

const router = Router();

// Schema for creating/updating games
const CreateGameSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  gameData: z.object({}).passthrough(), // Accept any game document structure
  author: z.string().optional(),
  isPublic: z.boolean().default(false)
});

const UpdateGameSchema = CreateGameSchema.partial();

// Helper function to promisify database operations
const dbAll = (db: any, query: string, params: any[] = []): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err: Error | null, rows: any[]) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
};

const dbGet = (db: any, query: string, params: any[] = []): Promise<any> => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err: Error | null, row: any) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbRun = (db: any, query: string, params: any[] = []): Promise<{ lastID: number; changes: number }> => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function(err: Error | null) {
      if (err) reject(err);
      else resolve({ lastID: (this as any).lastID, changes: (this as any).changes });
    });
  });
};

// GET /api/games - List all games
router.get('/', async (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { author, isPublic } = req.query;

    let query = 'SELECT id, name, description, version, createdAt, updatedAt, author, isPublic FROM games WHERE 1=1';
    const params: any[] = [];

    if (author) {
      query += ' AND author = ?';
      params.push(author);
    }

    if (isPublic !== undefined) {
      query += ' AND isPublic = ?';
      params.push(isPublic === 'true' ? 1 : 0);
    }

    query += ' ORDER BY updatedAt DESC';

    const games = await dbAll(db, query, params);
    res.json(games);
  } catch (error) {
    console.error('Error fetching games:', error);
    res.status(500).json({ error: 'Failed to fetch games' });
  }
});

// GET /api/games/:id - Get specific game with full data
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const game = await dbGet(db, 'SELECT * FROM games WHERE id = ?', [req.params.id]);

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    // Parse the gameData JSON string
    try {
      if (typeof game.gameData === 'string') {
        game.gameData = JSON.parse(game.gameData);
      }
    } catch {
      // If parsing fails, return raw string
    }

    res.json(game);
  } catch (error) {
    console.error('Error fetching game:', error);
    res.status(500).json({ error: 'Failed to fetch game' });
  }
});

// POST /api/games - Create new game
router.post('/', async (req: Request, res: Response) => {
  try {
    const validatedData = CreateGameSchema.parse(req.body);
    const db = getDatabase();

    const game: Game = {
      id: uuidv4(),
      name: validatedData.name,
      description: validatedData.description || '',
      gameData: JSON.stringify(validatedData.gameData),
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      author: validatedData.author || '',
      isPublic: validatedData.isPublic
    };

    await dbRun(db, `
      INSERT INTO games (id, name, description, gameData, version, createdAt, updatedAt, author, isPublic)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      game.id,
      game.name,
      game.description,
      game.gameData,
      game.version,
      game.createdAt,
      game.updatedAt,
      game.author,
      game.isPublic ? 1 : 0
    ]);

    // Return game without full gameData for list response
    const { gameData, ...gameMetadata } = game;
    res.status(201).json(gameMetadata);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    console.error('Error creating game:', error);
    res.status(500).json({ error: 'Failed to create game' });
  }
});

// PUT /api/games/:id - Update game
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const validatedData = UpdateGameSchema.parse(req.body);
    const db = getDatabase();

    // Check if game exists
    const existingGame = await dbGet(db, 'SELECT * FROM games WHERE id = ?', [req.params.id]);
    if (!existingGame) {
      return res.status(404).json({ error: 'Game not found' });
    }

    const updates: any = {
      updatedAt: new Date().toISOString()
    };

    if (validatedData.name) updates.name = validatedData.name;
    if (validatedData.description !== undefined) updates.description = validatedData.description;
    if (validatedData.gameData) updates.gameData = JSON.stringify(validatedData.gameData);
    if (validatedData.author !== undefined) updates.author = validatedData.author;
    if (validatedData.isPublic !== undefined) updates.isPublic = validatedData.isPublic ? 1 : 0;

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(req.params.id);

    await dbRun(db, `UPDATE games SET ${setClause} WHERE id = ?`, values);

    res.json({ message: 'Game updated successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation failed', details: error.errors });
    }
    console.error('Error updating game:', error);
    res.status(500).json({ error: 'Failed to update game' });
  }
});

// DELETE /api/games/:id - Delete game
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const result = await dbRun(db, 'DELETE FROM games WHERE id = ?', [req.params.id]);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json({ message: 'Game deleted successfully' });
  } catch (error) {
    console.error('Error deleting game:', error);
    res.status(500).json({ error: 'Failed to delete game' });
  }
});

export { router as gameRoutes };