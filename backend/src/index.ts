/**
 * Serverless entry point (Vercel "express" framework): exports the app without calling listen().
 * Local development and normal servers use src/server.ts instead.
 */
import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { createApp } from './app.js';

const cfg = loadConfig();
const db = openDatabase(cfg.DATABASE_FILE);

export default createApp(cfg, db);
