/**
 * Serverless entry point (Vercel "express" framework): exports the app without calling listen().
 * Local development and normal servers use src/server.ts instead.
 *
 * Demo login on Vercel: set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) in the project's
 * environment variables. The account is created whenever the database has no admins yet.
 */
import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { createApp } from './app.js';
import { hashPassword } from './lib/auth.js';
import { newId } from './lib/http.js';

const cfg = loadConfig();
const db = openDatabase(cfg.DATABASE_FILE);

const email = process.env.ADMIN_EMAIL?.trim();
const password = process.env.ADMIN_PASSWORD ?? '';
const noAdmins = (db.prepare('SELECT COUNT(*) AS n FROM admins').get() as { n: number }).n === 0;
if (email && password.length >= 10 && noAdmins) {
  db.prepare('INSERT INTO admins (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(newId(), email, process.env.ADMIN_NAME?.trim() || 'Owner', await hashPassword(password), 'owner');
}

export default createApp(cfg, db);
