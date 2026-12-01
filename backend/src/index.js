import dotenv from 'dotenv';
import { app } from './app.js';
import { pool } from './database/db.js';

dotenv.config();
const port = Number(process.env.PORT || 4000);

const server = app.listen(port, () => console.log(`SteamONN API listening at http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await pool.end(); process.exit(0); }));
