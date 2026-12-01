import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databaseCli = path.join(root, 'node_modules', '@electric-sql', 'pglite-socket', 'dist', 'scripts', 'server.js');
const databaseDir = path.join(root, 'data', 'gameonn-pglite');
const env = {
  ...process.env,
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:' + randomBytes(32).toString('hex') + '@127.0.0.1:5432/postgres',
  JWT_SECRET: process.env.JWT_SECRET || randomBytes(32).toString('hex'),
  PGLITE_DEMO: 'true',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};
const children = [];
let shuttingDown = false;

function start(command, args, label) {
  const child = spawn(command, args, { cwd: root, env, stdio: 'inherit', windowsHide: true });
  child.label = label;
  children.push(child);
  child.once('error', (error) => {
    console.error(`${label} could not start: ${error.message}`);
    void shutdown(1);
  });
  child.once('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`${label} stopped with code ${code}.`);
      void shutdown(code || 1);
    }
  });
  return child;
}

function waitForDatabase(server, timeoutMs = 30000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const tryConnect = () => {
      if (server.exitCode !== null) return reject(new Error('Embedded PostgreSQL exited before it became ready.'));
      const socket = net.connect({ host: '127.0.0.1', port: 5432 });
      socket.once('connect', () => { socket.destroy(); resolve(); });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - startedAt >= timeoutMs) return reject(new Error('Timed out waiting for embedded PostgreSQL on port 5432.'));
        setTimeout(tryConnect, 250);
      });
    };
    tryConnect();
  });
}

function run(command, args, label) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, env, stdio: 'inherit', windowsHide: true });
    child.once('error', reject);
    child.once('exit', (code) => code === 0 ? resolve() : reject(new Error(`${label} exited with code ${code}.`)));
  });
}

async function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of [...children].reverse()) if (child.exitCode === null) child.kill('SIGINT');
  await Promise.all(children.map((child) => new Promise((resolve) => {
    if (child.exitCode !== null) return resolve();
    const timer = setTimeout(() => { child.kill('SIGTERM'); resolve(); }, 4000);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
  })));
  process.exitCode = exitCode;
}

process.on('SIGINT', () => { void shutdown(0); });
process.on('SIGTERM', () => { void shutdown(0); });

try {
  start(process.execPath, [databaseCli, `--db=${databaseDir}`, '--host=127.0.0.1', '--port=5432'], 'Embedded PostgreSQL');
  await waitForDatabase(children[0]);
  console.log('Embedded PostgreSQL is ready. Creating schema and demo data…');
  await run(process.execPath, ['backend/src/database/init.js'], 'Database initialization');
  console.log('Starting SteamONN API and storefront. Press Ctrl+C to stop.');
  start(process.execPath, ['backend/src/index.js'], 'SteamONN API');
  start(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'frontend/vite.config.js', '--host', '0.0.0.0'], 'SteamONN frontend');
} catch (error) {
  console.error(error.message);
  await shutdown(1);
}
