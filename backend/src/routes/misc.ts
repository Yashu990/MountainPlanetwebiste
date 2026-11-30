import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { requireAdmin } from '../lib/auth.js';
import { parse } from '../lib/http.js';

/** Health check (for uptime monitors and the hosting platform). */
export function healthRoutes({ db }: Deps) {
  const r = Router();
  r.get('/', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ ok: true, service: 'mountain-planet-api', time: new Date().toISOString() });
  });
  return r;
}

/** Newsletter sign-ups ("Let's keep in touch"). */
export function newsletterRoutes({ db, cfg, limits }: Deps) {
  const r = Router();
  r.post('/', limits.enquiry, (req, res) => {
    const { email } = parse(z.object({ email: z.string().trim().email('Please enter a valid email address.').max(160), website: z.string().max(0).optional() }), req.body);
    db.prepare('INSERT OR IGNORE INTO newsletter (email) VALUES (?)').run(email);
    res.status(201).json({ ok: true });
  });
  r.get('/', requireAdmin(cfg.JWT_SECRET), (_req, res) => {
    res.json({ items: db.prepare('SELECT email, created_at FROM newsletter ORDER BY created_at DESC').all() });
  });
  return r;
}

/** Recent admin actions (owner only). */
export function auditRoutes({ db, cfg }: Deps) {
  const r = Router();
  r.get('/', requireAdmin(cfg.JWT_SECRET, 'owner'), (_req, res) => {
    res.json({ items: db.prepare('SELECT a.at, a.action, a.target, m.email FROM audit_log a LEFT JOIN admins m ON m.id = a.admin_id ORDER BY a.id DESC LIMIT 300').all() });
  });
  return r;
}
