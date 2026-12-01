import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './database/db.js';
import { ensureHostedDatabase } from './database/ensure-hosted.js';
import apiRouter from './routes/index.js';

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, '../..', 'public');

if (process.env.NODE_ENV !== 'production') {
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
}
app.use(express.json({ limit: '1mb' }));
app.use(express.static(publicDir));

app.get('/api/health', async (_req, res) => {
  try {
    await ensureHostedDatabase();
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.use('/api', async (_req, _res, next) => {
  try { await ensureHostedDatabase(); next(); }
  catch (error) { next(error); }
});
app.use('/api', apiRouter);

app.use((req, res, next) => {
  if (req.method !== 'GET' || !req.accepts('html') || req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(publicDir, 'index.html'), (error) => { if (error) next(); });
});

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.status && Number.isInteger(error.status)) return res.status(error.status).json({ error: error.message });
  if (error.code === '23505') return res.status(409).json({ error: 'That record already exists.' });
  if (error.code === '23503' || error.code === '23514') return res.status(400).json({ error: error.message });
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

export { app };
export default app;
