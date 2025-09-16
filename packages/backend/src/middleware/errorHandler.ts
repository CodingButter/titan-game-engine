import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('Error:', err);

  // Multer errors
  if (err.message.includes('File too large')) {
    res.status(413).json({ error: 'File too large. Maximum size is 50MB.' });
    return;
  }

  if (err.message.includes('File type') && err.message.includes('not allowed')) {
    res.status(400).json({ error: err.message });
    return;
  }

  // Default error
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
}