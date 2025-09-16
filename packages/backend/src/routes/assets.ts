import { Router, Request, Response } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs/promises';
import * as fsSync from 'fs';
import { z } from 'zod';
import { getDatabase, AssetSchema, type Asset } from '../models/database.js';

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = 'uploads';
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error, uploadDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Max 10 files per upload
  },
  fileFilter: (req, file, cb) => {
    // Allow common game asset types
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'audio/mpeg',
      'audio/wav',
      'audio/ogg',
      'audio/webm',
      'application/json',
      'text/plain',
      'model/gltf+json',
      'model/gltf-binary'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed`));
    }
  }
});

// GET /api/assets - List assets with optional filtering
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { gameId, mimeType, tags, folder } = req.query;

    let query = 'SELECT * FROM assets WHERE 1=1';
    const params: unknown[] = [];

    if (gameId) {
      query += ' AND gameId = ?';
      params.push(gameId);
    }

    if (mimeType) {
      query += ' AND mimeType LIKE ?';
      params.push(`${mimeType}%`);
    }

    if (tags) {
      query += ' AND tags LIKE ?';
      params.push(`%${tags}%`);
    }

    if (folder) {
      query += ' AND folder = ?';
      params.push(folder);
    }

    query += ' ORDER BY uploadedAt DESC';

    const stmt = db.prepare(query);
    const assets = stmt.all(...params) as Asset[];

    // Parse tags JSON for each asset
    const processedAssets = assets.map(asset => ({
      ...asset,
      tags: asset && asset.tags ? JSON.parse(asset.tags) : []
    })).filter(asset => asset !== null);

    res.json(processedAssets);
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({ error: 'Failed to fetch assets' });
  }
});

// GET /api/assets/community - Get public community assets
router.get('/community', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { mimeType, tags, search, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM assets WHERE isPublic = 1';
    const params: unknown[] = [];

    if (mimeType) {
      query += ' AND mimeType LIKE ?';
      params.push(`${mimeType}%`);
    }

    if (tags) {
      query += ' AND tags LIKE ?';
      params.push(`%${tags}%`);
    }

    if (search) {
      query += ' AND (originalName LIKE ? OR tags LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY downloads DESC, uploadedAt DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const stmt = db.prepare(query);
    const assets = stmt.all(...params) as Asset[];

    // Parse tags and hide path for security
    const publicAssets = assets.map(asset => ({
      ...asset,
      tags: asset && asset.tags ? JSON.parse(asset.tags) : [],
      path: undefined // Don't expose internal paths
    }));

    res.json(publicAssets);
  } catch (error) {
    console.error('Error fetching community assets:', error);
    res.status(500).json({ error: 'Failed to fetch community assets' });
  }
});

// GET /api/assets/folders - Get folder structure
router.get('/folders', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { gameId } = req.query;

    // Get all unique folders from assets
    let query = 'SELECT DISTINCT folder FROM assets WHERE folder IS NOT NULL';
    const params: unknown[] = [];

    if (gameId) {
      query += ' AND gameId = ?';
      params.push(gameId);
    }

    const stmt = db.prepare(query);
    const folders = stmt.all(...params) as { folder: string }[];

    // Default folder structure
    const defaultFolders = [
      'animations',
      'images',
      'images/sprites',
      'images/backgrounds',
      'images/ui',
      'scripts',
      'audio',
      'audio/music',
      'audio/sfx',
      'materials',
      'models',
      'prefabs'
    ];

    // Combine default and existing folders
    const allFolders = new Set([...defaultFolders, ...folders.map(f => f.folder)]);

    res.json(Array.from(allFolders).sort());
  } catch (error) {
    console.error('Error fetching folders:', error);
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});

// GET /api/assets/:id - Get specific asset metadata
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM assets WHERE id = ?');
    const asset = stmt.get(req.params.id) as Asset | undefined;

    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }

    // Parse tags JSON
    const processedAsset = {
      ...asset,
      tags: asset && asset.tags ? JSON.parse(asset.tags) : []
    };

    res.json(processedAsset);
  } catch (error) {
    console.error('Error fetching asset:', error);
    res.status(500).json({ error: 'Failed to fetch asset' });
  }
});

// POST /api/assets - Upload new assets
router.post('/', upload.array('files', 10), (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const { gameId, tags, folder } = req.body;
    const db = getDatabase();
    const uploadedAssets: Asset[] = [];

    const stmt = db.prepare(`
      INSERT INTO assets (id, filename, originalName, mimeType, size, path, gameId, uploadedAt, tags, folder)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const file of files) {
      const asset: Asset = {
        id: uuidv4(),
        filename: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path: file.path,
        gameId: gameId || undefined,
        uploadedAt: new Date().toISOString(),
        tags: tags ? JSON.stringify(Array.isArray(tags) ? tags : [tags]) : undefined,
        folder: folder || undefined
      };

      stmt.run(
        asset.id,
        asset.filename,
        asset.originalName,
        asset.mimeType,
        asset.size,
        asset.path,
        asset.gameId || null,
        asset.uploadedAt,
        asset.tags || null,
        asset.folder || null
      );

      uploadedAssets.push({
        ...asset,
        tags: asset.tags ? JSON.parse(asset.tags) : []
      });
    }

    res.status(201).json({
      message: `Successfully uploaded ${files.length} file(s)`,
      assets: uploadedAssets
    });
  } catch (error) {
    console.error('Error uploading assets:', error);
    res.status(500).json({ error: 'Failed to upload assets' });
  }
});

// PUT /api/assets/:id - Update asset metadata
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { gameId, tags, folder } = req.body;
    const db = getDatabase();

    const existingAsset = db.prepare('SELECT * FROM assets WHERE id = ?').get(req.params.id) as Asset | undefined;
    if (!existingAsset) {
      return res.status(404).json({ error: 'Asset not found' });
    }

    const updates: Partial<Asset> = {};
    if (gameId !== undefined) updates.gameId = gameId || undefined;
    if (tags !== undefined) updates.tags = Array.isArray(tags) ? JSON.stringify(tags) : JSON.stringify([tags]);
    if (folder !== undefined) updates.folder = folder || undefined;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid updates provided' });
    }

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(req.params.id);

    const stmt = db.prepare(`UPDATE assets SET ${setClause} WHERE id = ?`);
    stmt.run(...values);

    res.json({ message: 'Asset updated successfully' });
  } catch (error) {
    console.error('Error updating asset:', error);
    res.status(500).json({ error: 'Failed to update asset' });
  }
});

// DELETE /api/assets/:id - Delete asset
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const asset = db.prepare('SELECT * FROM assets WHERE id = ?').get(req.params.id) as Asset | undefined;

    if (!asset) {
      return res.status(404).json({ error: 'Asset not found' });
    }

    // Delete file from filesystem
    fs.unlink(asset.path).catch(err => {
      console.warn('Failed to delete file:', err);
    });

    // Delete from database
    const stmt = db.prepare('DELETE FROM assets WHERE id = ?');
    stmt.run(req.params.id);

    res.json({ message: 'Asset deleted successfully' });
  } catch (error) {
    console.error('Error deleting asset:', error);
    res.status(500).json({ error: 'Failed to delete asset' });
  }
});

// POST /api/assets/:id/clone - Clone an asset
router.post('/:id/clone', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { newName, gameId } = req.body;

    // Get original asset
    const originalAsset = db.prepare('SELECT * FROM assets WHERE id = ?').get(req.params.id) as Asset | undefined;
    if (!originalAsset) {
      return res.status(404).json({ error: 'Asset not found' });
    }

    // If it's a public asset, increment download count
    if (originalAsset.isPublic) {
      db.prepare('UPDATE assets SET downloads = downloads + 1 WHERE id = ?').run(req.params.id);
    }

    // Create new cloned asset
    const clonedAsset: Asset = {
      ...originalAsset,
      id: uuidv4(),
      originalName: newName || originalAsset.originalName + ' (Copy)',
      gameId: gameId || originalAsset.gameId,
      uploadedAt: new Date().toISOString(),
      isPublic: false, // Clones are private by default
      downloads: 0
    };

    // Copy the actual file
    const newFilename = `${uuidv4()}${path.extname(originalAsset.filename)}`;
    const newPath = path.join('uploads', newFilename);

    fsSync.copyFile(originalAsset.path, newPath, (err) => {
      if (err) {
        console.error('Error copying file:', err);
        return res.status(500).json({ error: 'Failed to copy asset file' });
      }

      clonedAsset.filename = newFilename;
      clonedAsset.path = newPath;

      // Insert cloned asset
      const stmt = db.prepare(`
        INSERT INTO assets (id, filename, originalName, mimeType, size, path, gameId, uploadedAt, tags, folder, isPublic, author, downloads)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        clonedAsset.id,
        clonedAsset.filename,
        clonedAsset.originalName,
        clonedAsset.mimeType,
        clonedAsset.size,
        clonedAsset.path,
        clonedAsset.gameId || null,
        clonedAsset.uploadedAt,
        clonedAsset.tags || null,
        clonedAsset.folder || null,
        clonedAsset.isPublic ? 1 : 0,
        clonedAsset.author || null,
        clonedAsset.downloads
      );

      res.status(201).json({
        ...clonedAsset,
        tags: clonedAsset.tags ? JSON.parse(clonedAsset.tags) : []
      });
    });
  } catch (error) {
    console.error('Error cloning asset:', error);
    res.status(500).json({ error: 'Failed to clone asset' });
  }
});

export { router as assetRoutes };