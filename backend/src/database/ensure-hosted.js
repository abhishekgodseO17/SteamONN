import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { seedDatabase } from './seed.js';

let initialization;

export function ensureHostedDatabase() {
  if (process.env.VERCEL !== '1') return Promise.resolve();
  if (!initialization) {
    initialization = initializeHostedDatabase().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}

async function initializeHostedDatabase() {
  if (await hasSeededCatalog(pool)) return;

  const client = await pool.connect();
  const lockKeys = [731042, 1];
  let lockAcquired = false;
  try {
    await client.query('SELECT pg_advisory_lock($1, $2)', lockKeys);
    lockAcquired = true;
    if (await hasSeededCatalog(client)) return;
    const here = path.dirname(fileURLToPath(import.meta.url));
    const schemaPath = path.resolve(here, '../../../database/schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    await client.query(schema);
    await seedDatabase({ includeDemoAccounts: false, connection: client });
  } finally {
    if (lockAcquired) {
      await client.query('SELECT pg_advisory_unlock($1, $2)', lockKeys).catch(() => {});
    }
    client.release();
  }
}

async function hasSeededCatalog(connection) {
  const schema = await connection.query("SELECT to_regclass('public.games') IS NOT NULL AS ready");
  if (!schema.rows[0].ready) return false;
  const catalog = await connection.query('SELECT EXISTS (SELECT 1 FROM games) AS seeded');
  return catalog.rows[0].seeded;
}
