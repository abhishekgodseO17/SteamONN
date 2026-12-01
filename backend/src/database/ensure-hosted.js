import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { seedDatabase } from './seed.js';

let initialization;

export function ensureHostedDatabase() {
  if (process.env.VERCEL !== '1') return Promise.resolve();
  if (!initialization) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const schemaPath = path.resolve(here, '../../../database/schema.sql');
    initialization = fs.readFile(schemaPath, 'utf8')
      .then((schema) => pool.query(schema))
      .then(() => seedDatabase({ includeDemoAccounts: false }))
      .catch((error) => {
        initialization = undefined;
        throw error;
      });
  }
  return initialization;
}
