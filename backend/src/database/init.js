import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { seedDatabase } from './seed.js';

const here = path.dirname(fileURLToPath(import.meta.url));
try {
  await pool.query(await fs.readFile(path.resolve(here, '../../../..', 'database/schema.sql'), 'utf8'));
  console.log('PostgreSQL schema is ready.');
  await seedDatabase();
  console.log('Sample data loaded.');
} catch (error) {
  console.error('Database initialization failed:', error.message);
  process.exitCode = 1;
} finally { await pool.end(); }
