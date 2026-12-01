import jwt from 'jsonwebtoken';
import { query } from '../database/db.js';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null;
  if (!token) return res.status(401).json({ error: 'Sign in to continue.' });
  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.auth?.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  next();
}

export async function requireOwnership(userId, gameId) {
  const result = await query('SELECT 1 FROM user_library WHERE user_id = $1 AND game_id = $2', [userId, gameId]);
  return result.rowCount > 0;
}
