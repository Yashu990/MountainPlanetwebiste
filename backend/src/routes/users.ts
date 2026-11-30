import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { hashPassword, requireAdmin, verifyPassword } from '../lib/auth.js';
import { HttpError, newId, parse, row } from '../lib/http.js';
import { clearSessionCookie, requireUser, setSessionCookie, toPublicUser } from '../lib/userAuth.js';
import { transaction } from '../db/index.js';

interface UserRow { id: string; email: string; name: string; phone: string; country: string; password_hash: string; token_version: number; created_at: string }

const email = z.string().trim().toLowerCase().email('Please enter a valid email address.').max(160);
const password = z.string().min(8, 'Use at least 8 characters.').max(200)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Use at least one letter and one number.');
const name = z.string().trim().min(1, 'Please enter your name.').max(80);
const phone = z.string().trim().max(30).refine((p) => p === '' || /^[+\d][\d\s()-]{6,24}$/.test(p), 'Please enter a valid phone number.');

const RESET_MINUTES = 60;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export function userRoutes({ db, cfg, mailer, limits }: Deps) {
  const r = Router();
  const getUser = (id: string) => db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;

  /** POST /api/users/register  { name, email, password, phone? } → logs the new customer in */
  r.post('/register', limits.login, async (req, res) => {
    const b = parse(z.object({ name, email, password, phone: phone.optional().default(''), website: z.string().max(0).optional() }), req.body);
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(b.email)) {
      throw new HttpError(409, 'An account with this email already exists. Please log in or reset your password.');
    }
    const id = newId();
    db.prepare('INSERT INTO users (id, email, name, phone, password_hash) VALUES (?, ?, ?, ?, ?)').run(id, b.email, b.name, b.phone, await hashPassword(b.password));
    setSessionCookie(res, cfg, id, 0);
    void mailer.send(`New customer account: ${b.name}`, `${b.name} (${b.email}) created an account on the website.`);
    res.status(201).json({ user: toPublicUser(getUser(id)!) });
  });

  /** POST /api/users/login  { email, password } */
  r.post('/login', limits.login, async (req, res) => {
    const b = parse(z.object({ email, password: z.string().min(1).max(200) }), req.body);
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get(b.email) as UserRow | undefined;
    // Same work and same message whether or not the email exists, so accounts can't be discovered.
    const ok = u ? await verifyPassword(b.password, u.password_hash) : (await hashPassword(b.password), false);
    if (!u || !ok) throw new HttpError(401, 'Email or password is incorrect.');
    db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(new Date().toISOString(), u.id);
    setSessionCookie(res, cfg, u.id, u.token_version);
    res.json({ user: toPublicUser(u) });
  });

  r.post('/logout', (_req, res) => {
    clearSessionCookie(res, cfg);
    res.json({ ok: true });
  });

  /** GET /api/users/me → { user } or { user: null } (never 401, so the site can check quietly) */
  r.get('/me', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ user: req.user ?? null });
  });

  /** PATCH /api/users/me  { name?, phone?, country? } */
  r.patch('/me', requireUser, (req, res) => {
    const b = parse(z.object({ name: name.optional(), phone: phone.optional(), country: z.string().trim().max(60).optional() }), req.body);
    db.prepare('UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), country = COALESCE(?, country) WHERE id = ?')
      .run(b.name ?? null, b.phone ?? null, b.country ?? null, req.user!.id);
    res.json({ user: toPublicUser(getUser(req.user!.id)!) });
  });

  /** POST /api/users/me/password  { current, next } → logs out other devices */
  r.post('/me/password', requireUser, async (req, res) => {
    const b = parse(z.object({ current: z.string().min(1), next: password }), req.body);
    const u = getUser(req.user!.id)!;
    if (!(await verifyPassword(b.current, u.password_hash))) throw new HttpError(400, 'Your current password is incorrect.');
    db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(await hashPassword(b.next), u.id);
    setSessionCookie(res, cfg, u.id, u.token_version + 1);
    res.json({ ok: true });
  });

  /** DELETE /api/users/me  { password }: delete the account and its saved trips */
  r.delete('/me', requireUser, async (req, res) => {
    const b = parse(z.object({ password: z.string().min(1) }), req.body);
    const u = getUser(req.user!.id)!;
    if (!(await verifyPassword(b.password, u.password_hash))) throw new HttpError(400, 'Your password is incorrect.');
    transaction(db, () => {
      db.prepare('UPDATE enquiries SET user_id = NULL WHERE user_id = ?').run(u.id);
      db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
    });
    clearSessionCookie(res, cfg);
    res.json({ ok: true });
  });

  /** POST /api/users/forgot  { email }: always answers the same, so it can't reveal who has an account */
  r.post('/forgot', limits.login, async (req, res) => {
    const b = parse(z.object({ email }), req.body);
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get(b.email) as UserRow | undefined;
    if (u) {
      const token = randomBytes(32).toString('base64url');
      const expires = new Date(Date.now() + RESET_MINUTES * 60_000).toISOString();
      db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(u.id);
      db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha(token), u.id, expires);
      const base = (cfg.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const link = `${base}/reset-password?token=${token}`;
      void mailer.sendTo(u.email, 'Reset your Mountain Planet Nepal password',
        `Hello ${u.name},\n\nUse this link to choose a new password. It works once and expires in ${RESET_MINUTES} minutes:\n\n${link}\n\nIf you didn't ask for this, you can ignore this email.\n\nMountain Planet Nepal`);
    }
    res.json({ ok: true, message: 'If an account exists for this email, we have sent a link to reset the password.' });
  });

  /** POST /api/users/reset  { token, password } → logs the customer in */
  r.post('/reset', limits.login, async (req, res) => {
    const b = parse(z.object({ token: z.string().min(20).max(200), password }), req.body);
    const pr = db.prepare('SELECT * FROM password_resets WHERE token_hash = ?').get(sha(b.token)) as { user_id: string; expires_at: string; used_at: string | null } | undefined;
    if (!pr || pr.used_at || pr.expires_at < new Date().toISOString()) throw new HttpError(400, 'This reset link is invalid or has expired. Please ask for a new one.');
    const u = getUser(pr.user_id);
    if (!u) throw new HttpError(400, 'This reset link is invalid or has expired. Please ask for a new one.');
    const hash = await hashPassword(b.password);
    transaction(db, () => {
      db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(hash, u.id);
      db.prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ?').run(new Date().toISOString(), sha(b.token));
    });
    setSessionCookie(res, cfg, u.id, u.token_version + 1);
    res.json({ user: toPublicUser(getUser(u.id)!) });
  });

  /* ---------------- saved trips */

  const SLUG = z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/);
  const savedList = (id: string) => (db.prepare('SELECT slug FROM saved_trips WHERE user_id = ? ORDER BY created_at').all(id) as { slug: string }[]).map((x) => x.slug);

  r.get('/me/saved', requireUser, (req, res) => res.json({ slugs: savedList(req.user!.id) }));

  /** PUT /api/users/me/saved  { slugs }: replace the whole list (used to merge after login) */
  r.put('/me/saved', requireUser, (req, res) => {
    const { slugs } = parse(z.object({ slugs: z.array(SLUG).max(200) }), req.body);
    transaction(db, () => {
      db.prepare('DELETE FROM saved_trips WHERE user_id = ?').run(req.user!.id);
      const ins = db.prepare('INSERT OR IGNORE INTO saved_trips (user_id, slug) VALUES (?, ?)');
      for (const s of slugs) ins.run(req.user!.id, s);
    });
    res.json({ slugs: savedList(req.user!.id) });
  });

  /* ---------------- my enquiries */

  r.get('/me/enquiries', requireUser, (req, res) => {
    const items = db.prepare('SELECT id, created_at, service, status, details, message FROM enquiries WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
      .all(req.user!.id).map((x) => row(x, ['details']));
    res.json({ items });
  });

  return r;
}

/** GET /api/admin/customers: customer list for the admin panel */
export function adminCustomerRoutes({ db, cfg }: Deps) {
  const r = Router();
  r.use(requireAdmin(cfg.JWT_SECRET));
  r.get('/', (req, res) => {
    const q = parse(z.string().max(100).optional(), req.query.q);
    const like = `%${q ?? ''}%`;
    const items = db.prepare(`
      SELECT u.id, u.email, u.name, u.phone, u.country, u.created_at, u.last_login_at,
             (SELECT COUNT(*) FROM enquiries e WHERE e.user_id = u.id) AS enquiries,
             (SELECT COUNT(*) FROM saved_trips s WHERE s.user_id = u.id) AS saved
      FROM users u WHERE u.email LIKE ? OR u.name LIKE ? OR u.phone LIKE ?
      ORDER BY u.created_at DESC LIMIT 500`).all(like, like, like);
    res.json({ items });
  });
  return r;
}
