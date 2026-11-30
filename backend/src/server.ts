import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { createApp } from './app.js';

const cfg = loadConfig();
const db = openDatabase(cfg.DATABASE_FILE);
const app = createApp(cfg, db);

const admins = (db.prepare('SELECT COUNT(*) AS n FROM admins').get() as { n: number }).n;

const server = app.listen(cfg.PORT, () => {
  console.log(`Mountain Planet API running on ${cfg.PUBLIC_URL} (port ${cfg.PORT}, ${cfg.NODE_ENV})`);
  console.log(`Admin panel: ${cfg.PUBLIC_URL}/admin/`);
  if (!admins) console.log('No admin account yet. Create one with: npm run create-admin -- you@example.com "Your Name"');
});

// Close cleanly on Ctrl+C / platform restarts so the database is never left half-written.
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
}
