import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { requireAdmin } from '../lib/auth.js';
import { CONTENT_TYPES, isContentType, validateContent, type ContentType } from '../lib/contentTypes.js';
import { HttpError, parse } from '../lib/http.js';
import { transaction } from '../db/index.js';

interface ContentRow { type: string; slug: string; data: string; published: number; sort: number; updated_at: string }

function typeParam(t: string): ContentType {
  if (!isContentType(t)) throw new HttpError(404, `Unknown content type “${t}”.`);
  return t;
}
const expand = (r: ContentRow) => ({ slug: r.slug, ...JSON.parse(r.data) });

export function contentRoutes({ db }: Deps) {
  const r = Router();

  /** GET /api/content: available types and how many published items each has */
  r.get('/', (_req, res) => {
    const counts = Object.fromEntries((db.prepare('SELECT type, COUNT(*) AS n FROM content WHERE published = 1 GROUP BY type').all() as { type: string; n: number }[]).map((x) => [x.type, x.n]));
    res.json({ types: Object.entries(CONTENT_TYPES).map(([type, d]) => ({ type, label: d.label, count: counts[type] ?? 0 })) });
  });

  /** GET /api/content/:type: published items in display order */
  r.get('/:type', (req, res) => {
    const type = typeParam(req.params.type);
    const items = (db.prepare('SELECT * FROM content WHERE type = ? AND published = 1 ORDER BY sort, slug').all(type) as unknown as ContentRow[]).map(expand);
    res.setHeader('Cache-Control', 'public, max-age=120');
    res.json({ type, items });
  });

  /** GET /api/content/:type/:slug */
  r.get('/:type/:slug', (req, res) => {
    const type = typeParam(req.params.type);
    const item = db.prepare('SELECT * FROM content WHERE type = ? AND slug = ? AND published = 1').get(type, req.params.slug) as ContentRow | undefined;
    if (!item) throw new HttpError(404, 'Not found.');
    res.json(expand(item));
  });

  return r;
}

export function adminContentRoutes({ db, cfg }: Deps) {
  const r = Router();
  r.use(requireAdmin(cfg.JWT_SECRET));
  const audit = (adminId: string, action: string, target: string) => db.prepare('INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)').run(adminId, action, target);

  /** GET /api/admin/content/:type: all items, including unpublished */
  r.get('/:type', (req, res) => {
    const type = typeParam(req.params.type);
    const items = (db.prepare('SELECT * FROM content WHERE type = ? ORDER BY sort, slug').all(type) as unknown as ContentRow[])
      .map((x) => ({ slug: x.slug, published: !!x.published, sort: x.sort, updatedAt: x.updated_at, data: JSON.parse(x.data) }));
    res.json({ type, label: CONTENT_TYPES[type].label, items });
  });

  /** POST /api/admin/content/:type  { data, published?, sort? }: create a new item */
  r.post('/:type', (req, res) => {
    const type = typeParam(req.params.type);
    const body = parse(z.object({ data: z.unknown(), published: z.boolean().default(true), sort: z.number().int().optional() }), req.body);
    const { slug, data } = validateContent(type, body.data);
    if (db.prepare('SELECT 1 FROM content WHERE type = ? AND slug = ?').get(type, slug)) throw new HttpError(409, `An item “${slug}” already exists.`);
    const sort = body.sort ?? ((db.prepare('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM content WHERE type = ?').get(type) as { s: number }).s);
    db.prepare('INSERT INTO content (type, slug, data, published, sort) VALUES (?, ?, ?, ?, ?)').run(type, slug, JSON.stringify(data), body.published ? 1 : 0, sort);
    audit(req.admin!.sub, 'content.create', `${type}/${slug}`);
    res.status(201).json({ slug });
  });

  /** PUT /api/admin/content/:type/:slug  { data, published?, sort? }: replace an item (slug may change) */
  r.put('/:type/:slug', (req, res) => {
    const type = typeParam(req.params.type);
    const body = parse(z.object({ data: z.unknown(), published: z.boolean().optional(), sort: z.number().int().optional() }), req.body);
    const current = db.prepare('SELECT * FROM content WHERE type = ? AND slug = ?').get(type, req.params.slug) as ContentRow | undefined;
    if (!current) throw new HttpError(404, 'Not found.');
    const { slug, data } = validateContent(type, body.data);
    if (slug !== current.slug && db.prepare('SELECT 1 FROM content WHERE type = ? AND slug = ?').get(type, slug)) throw new HttpError(409, `An item “${slug}” already exists.`);
    transaction(db, () => {
      db.prepare('DELETE FROM content WHERE type = ? AND slug = ?').run(type, current.slug);
      db.prepare('INSERT INTO content (type, slug, data, published, sort, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(type, slug, JSON.stringify(data), (body.published ?? !!current.published) ? 1 : 0, body.sort ?? current.sort, new Date().toISOString());
    });
    audit(req.admin!.sub, 'content.update', `${type}/${slug}`);
    res.json({ slug });
  });

  /** PATCH /api/admin/content/:type/:slug  { published?, sort? } */
  r.patch('/:type/:slug', (req, res) => {
    const type = typeParam(req.params.type);
    const body = parse(z.object({ published: z.boolean().optional(), sort: z.number().int().optional() }), req.body);
    const result = db.prepare('UPDATE content SET published = COALESCE(?, published), sort = COALESCE(?, sort), updated_at = ? WHERE type = ? AND slug = ?')
      .run(body.published === undefined ? null : body.published ? 1 : 0, body.sort ?? null, new Date().toISOString(), type, req.params.slug);
    if (!result.changes) throw new HttpError(404, 'Not found.');
    audit(req.admin!.sub, 'content.patch', `${type}/${req.params.slug}`);
    res.json({ ok: true });
  });

  r.delete('/:type/:slug', (req, res) => {
    const type = typeParam(req.params.type);
    const result = db.prepare('DELETE FROM content WHERE type = ? AND slug = ?').run(type, req.params.slug);
    if (!result.changes) throw new HttpError(404, 'Not found.');
    audit(req.admin!.sub, 'content.delete', `${type}/${req.params.slug}`);
    res.json({ ok: true });
  });

  return r;
}
