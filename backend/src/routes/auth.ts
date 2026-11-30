import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { hashPassword, requireAdmin, signToken, verifyPassword, type AdminClaims } from '../lib/auth.js';
import { HttpError, newId, parse } from '../lib/http.js';

interface AdminRow { id: string; email: string; name: string; password_hash: string; role: 'owner' | 'editor'; created_at: string; last_login_at: string | null }

const password = z.string().min(10, 'Use at least 10 characters.').max(200);

export function authRoutes({ db, cfg, limits }: Deps) {
  const r = Router();
  const auth = requireAdmin(cfg.JWT_SECRET);

  /** POST /api/auth/login  { email, password } → { token, admin } */
  r.post('/login', limits.login, async (req, res) => {
    const body = parse(z.object({ email: z.string().email(), password: z.string().min(1).max(200) }), req.body);
    const a = db.prepare('SELECT * FROM admins WHERE email = ?').get(body.email) as AdminRow | undefined;
    // Always run a hash check so the response time doesn't reveal whether the email exists.
    const ok = a ? await verifyPassword(body.password, a.password_hash) : (await hashPassword(body.password), false);
    if (!a || !ok) throw new HttpError(401, 'Email or password is incorrect.');
    db.prepare('UPDATE admins SET last_login_at = ? WHERE id = ?').run(new Date().toISOString(), a.id);
    const claims: AdminClaims = { sub: a.id, email: a.email, name: a.name, role: a.role };
    res.json({ token: signToken(claims, cfg.JWT_SECRET, cfg.JWT_EXPIRES_IN), admin: claims });
  });

  /** GET /api/auth/me → the logged-in admin */
  r.get('/me', auth, (req, res) => res.json({ admin: req.admin }));

  /** POST /api/auth/password  { current, next } */
  r.post('/password', auth, async (req, res) => {
    const body = parse(z.object({ current: z.string().min(1), next: password }), req.body);
    const a = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin!.sub) as AdminRow | undefined;
    if (!a || !(await verifyPassword(body.current, a.password_hash))) throw new HttpError(400, 'Your current password is incorrect.');
    db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(await hashPassword(body.next), a.id);
    res.json({ ok: true });
  });

  return r;
}

/** Team management (owner only): list, add and remove admin users. */
export function adminUserRoutes({ db, cfg }: Deps) {
  const r = Router();
  r.use(requireAdmin(cfg.JWT_SECRET, 'owner'));

  r.get('/', (_req, res) => {
    res.json({ items: db.prepare('SELECT id, email, name, role, created_at, last_login_at FROM admins ORDER BY created_at').all() });
  });

  r.post('/', async (req, res) => {
    const body = parse(z.object({ email: z.string().email(), name: z.string().trim().min(1).max(80), password, role: z.enum(['owner', 'editor']).default('editor') }), req.body);
    if (db.prepare('SELECT 1 FROM admins WHERE email = ?').get(body.email)) throw new HttpError(409, 'An admin with this email already exists.');
    const id = newId();
    db.prepare('INSERT INTO admins (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(id, body.email, body.name, await hashPassword(body.password), body.role);
    db.prepare('INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)').run(req.admin!.sub, 'admin.create', body.email);
    res.status(201).json({ id });
  });

  r.delete('/:id', (req, res) => {
    if (req.params.id === req.admin!.sub) throw new HttpError(400, 'You cannot remove your own account.');
    const owners = (db.prepare("SELECT COUNT(*) AS n FROM admins WHERE role = 'owner'").get() as { n: number }).n;
    const target = db.prepare('SELECT role, email FROM admins WHERE id = ?').get(req.params.id) as { role: string; email: string } | undefined;
    if (!target) throw new HttpError(404, 'Admin not found.');
    if (target.role === 'owner' && owners <= 1) throw new HttpError(400, 'Keep at least one owner.');
    db.prepare('DELETE FROM admins WHERE id = ?').run(req.params.id);
    db.prepare('INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)').run(req.admin!.sub, 'admin.delete', target.email);
    res.json({ ok: true });
  });

  return r;
}
