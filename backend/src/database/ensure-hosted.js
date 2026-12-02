import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';
import { seedDatabase, syncSystemRequirements } from './seed.js';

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
  if (await hasSeededCatalog(pool)) {
    await syncSystemRequirements(pool);
    await ensureHostedAdminAccount(pool);
    return;
  }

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
    await syncSystemRequirements(client);
    await ensureHostedAdminAccount(client);
  } finally {
    if (lockAcquired) {
      await client.query('SELECT pg_advisory_unlock($1, $2)', lockKeys).catch(() => {});
    }
    client.release();
  }
}

async function ensureHostedAdminAccount(connection) {
  const username = process.env.STEAMONN_ADMIN_USERNAME?.trim();
  const email = process.env.STEAMONN_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.STEAMONN_ADMIN_PASSWORD;
  if (!username && !email && !password) return;
  if (!username || !email || !password) throw new Error('SteamONN administrator credentials are incomplete.');
  const passwordHash = await bcrypt.hash(password, 12);
  const { rows: usernameMatches } = await connection.query(
    'SELECT user_id FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1',
    [username],
  );

  if (usernameMatches[0]) {
    await connection.query(`
      UPDATE users
      SET password_hash = $1, role = 'admin', display_name = 'SteamONN Administrator'
      WHERE user_id = $2
    `, [passwordHash, usernameMatches[0].user_id]);
    return;
  }

  const { rows: emailMatches } = await connection.query(
    'SELECT user_id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
    [email],
  );

  if (emailMatches[0]) {
    await connection.query(`
      UPDATE users
      SET username = $1, password_hash = $2, role = 'admin', display_name = 'SteamONN Administrator'
      WHERE user_id = $3
    `, [username, passwordHash, emailMatches[0].user_id]);
    return;
  }

  await connection.query(`
    INSERT INTO users (username, email, password_hash, role, display_name)
    VALUES ($1, $2, $3, 'admin', 'SteamONN Administrator')
  `, [username, email, passwordHash]);
}
async function hasSeededCatalog(connection) {
  const schema = await connection.query("SELECT to_regclass('public.games') IS NOT NULL AS ready");
  if (!schema.rows[0].ready) return false;
  const catalog = await connection.query('SELECT EXISTS (SELECT 1 FROM games) AS seeded');
  return catalog.rows[0].seeded;
}
