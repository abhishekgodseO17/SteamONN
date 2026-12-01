import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './database/db.js';
import apiRouter from './routes/index.js';

dotenv.config();
const app = express();
const port = Number(process.env.PORT || 4000);

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch { res.status(503).json({ status: 'error', database: 'unavailable' }); }
});
app.use('/api', apiRouter);
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.status && Number.isInteger(error.status)) return res.status(error.status).json({ error: error.message });
  if (error.code === '23505') return res.status(409).json({ error: 'That record already exists.' });
  if (error.code === '23503' || error.code === '23514') return res.status(400).json({ error: error.message });
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const server = app.listen(port, () => console.log(`GameVault API listening at http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
