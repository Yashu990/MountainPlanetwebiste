import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { requireAdmin } from '../lib/auth.js';
import { HttpError, ipHash, newId, parse, row } from '../lib/http.js';

export const SERVICES = ['flights', 'hotels', 'homestays', 'packages', 'cars', 'tours', 'trip-plan', 'hotel', 'place', 'festival', 'general'] as const;
export const STATUSES = ['new', 'contacted', 'quoted', 'booked', 'closed', 'spam'] as const;

const detailValue = z.union([z.string().max(500), z.number(), z.boolean(), z.array(z.string().max(200)).max(30)]);

export const enquiryInput = z.object({
  service: z.enum(SERVICES),
  name: z.string().trim().min(1, 'Please enter your name.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(160).optional().or(z.literal('')),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,24}$/, 'Please enter a valid phone number.').optional().or(z.literal('')),
  country: z.string().trim().max(80).optional(),
  message: z.string().trim().max(3000).optional(),
  details: z.record(z.string().max(60), detailValue).refine((d) => Object.keys(d).length <= 40, 'Too many fields.').default({}),
  channel: z.enum(['web', 'whatsapp', 'email']).default('web'),
  sourcePage: z.string().max(300).optional(),
  /** Honeypot: real visitors never see or fill this field. */
  website: z.string().max(0, 'Spam detected.').optional(),
  /** set by the server, not the client */
  loggedIn: z.boolean().optional(),
}).refine((e) => e.channel !== 'web' || e.email || e.phone || e.loggedIn, { message: 'Please add an email address or a phone number so we can reply.', path: ['email'] });

interface EnquiryRow { id: string; created_at: string; service: string; name: string; email: string | null; phone: string | null; country: string | null; message: string | null; details: Record<string, unknown>; channel: string; status: string; notes: string }

function summary(e: z.infer<typeof enquiryInput>) {
  return [
    `New ${e.service} enquiry from ${e.name} (via ${e.channel})`,
    e.email && `Email: ${e.email}`,
    e.phone && `Phone: ${e.phone}`,
    e.country && `Country: ${e.country}`,
    '',
    ...Object.entries(e.details).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`),
    e.message && `\nMessage:\n${e.message}`,
    e.sourcePage && `\nPage: ${e.sourcePage}`,
  ].filter((x): x is string => typeof x === 'string' && x !== '').join('\n');
}

export function enquiryRoutes({ db, mailer, limits }: Deps) {
  const r = Router();

  /** POST /api/enquiries: public; called by every enquiry form and search on the website. */
  r.post('/', limits.enquiry, async (req, res) => {
    const e = parse(enquiryInput, { ...req.body, loggedIn: !!req.user });
    const id = newId();
    db.prepare(`INSERT INTO enquiries (id, service, name, email, phone, country, message, details, channel, source_page, ip_hash, user_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, e.service, e.name, e.email || req.user?.email || null, e.phone || null, e.country || null, e.message || null, JSON.stringify(e.details), e.channel, e.sourcePage || null, ipHash(req), req.user?.id ?? null);
    void mailer.send(`New ${e.service} enquiry: ${e.name}`, summary(e), e.email || undefined);
    res.status(201).json({ id, status: 'received' });
  });

  return r;
}

export function adminEnquiryRoutes({ db, cfg }: Deps) {
  const r = Router();
  r.use(requireAdmin(cfg.JWT_SECRET));

  const listQuery = z.object({
    status: z.enum(STATUSES).optional(),
    service: z.enum(SERVICES).optional(),
    q: z.string().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(200).default(50),
  });

  function where(q: z.infer<typeof listQuery>) {
    const clauses: string[] = [];
    const args: (string | number)[] = [];
    if (q.status) { clauses.push('status = ?'); args.push(q.status); }
    if (q.service) { clauses.push('service = ?'); args.push(q.service); }
    if (q.q) { clauses.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR message LIKE ? OR details LIKE ?)'); const like = `%${q.q}%`; args.push(like, like, like, like, like); }
    return { sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', args };
  }

  /** GET /api/admin/enquiries?status=new&service=flights&q=lukla&page=1 */
  r.get('/', (req, res) => {
    const q = parse(listQuery, req.query);
    const w = where(q);
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM enquiries ${w.sql}`).get(...w.args) as { n: number }).n;
    const items = db.prepare(`SELECT * FROM enquiries ${w.sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...w.args, q.pageSize, (q.page - 1) * q.pageSize).map((x) => row<EnquiryRow & Record<string, unknown>>(x, ['details']));
    res.json({ items, total, page: q.page, pageSize: q.pageSize });
  });

  /** GET /api/admin/enquiries/stats: counts for the dashboard */
  r.get('/stats', (_req, res) => {
    const byStatus = db.prepare('SELECT status, COUNT(*) AS n FROM enquiries GROUP BY status').all();
    const byService = db.prepare("SELECT service, COUNT(*) AS n FROM enquiries WHERE created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days') GROUP BY service ORDER BY n DESC").all();
    const perDay = db.prepare("SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS n FROM enquiries WHERE created_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days') GROUP BY day ORDER BY day").all();
    const pendingStories = (db.prepare("SELECT COUNT(*) AS n FROM stories WHERE status = 'pending'").get() as { n: number }).n;
    res.json({ byStatus, byService, perDay, pendingStories });
  });

  /** GET /api/admin/enquiries/export.csv: everything matching the filters, for Excel / Google Sheets */
  r.get('/export.csv', (req, res) => {
    const q = parse(listQuery, req.query);
    const w = where(q);
    const rows = db.prepare(`SELECT * FROM enquiries ${w.sql} ORDER BY created_at DESC`).all(...w.args).map((x) => row<EnquiryRow & Record<string, unknown>>(x, ['details']));
    const cols = ['created_at', 'status', 'service', 'name', 'email', 'phone', 'country', 'channel', 'details', 'message', 'notes'] as const;
    const cell = (v: unknown) => {
      const s = v === null || v === undefined ? '' : typeof v === 'object' ? Object.entries(v as object).map(([k, x]) => `${k}: ${x}`).join('; ') : String(v);
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // avoid spreadsheet formula injection
      return `"${safe.replace(/"/g, '""')}"`;
    };
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send([cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n'));
  });

  r.get('/:id', (req, res) => {
    const e = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id);
    if (!e) throw new HttpError(404, 'Enquiry not found.');
    res.json(row(e, ['details']));
  });

  /** PATCH /api/admin/enquiries/:id  { status?, notes? } */
  r.patch('/:id', (req, res) => {
    const body = parse(z.object({ status: z.enum(STATUSES).optional(), notes: z.string().max(5000).optional() }), req.body);
    const now = new Date().toISOString();
    const result = db.prepare('UPDATE enquiries SET status = COALESCE(?, status), notes = COALESCE(?, notes), updated_at = ? WHERE id = ?')
      .run(body.status ?? null, body.notes ?? null, now, req.params.id);
    if (!result.changes) throw new HttpError(404, 'Enquiry not found.');
    db.prepare('INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)').run(req.admin!.sub, `enquiry.update${body.status ? `:${body.status}` : ''}`, req.params.id);
    res.json(row(db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id), ['details']));
  });

  r.delete('/:id', requireAdmin(cfg.JWT_SECRET, 'owner'), (req, res) => {
    const id = String(req.params.id);
    const result = db.prepare('DELETE FROM enquiries WHERE id = ?').run(id);
    if (!result.changes) throw new HttpError(404, 'Enquiry not found.');
    db.prepare('INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)').run(req.admin!.sub, 'enquiry.delete', id);
    res.json({ ok: true });
  });

  return r;
}
