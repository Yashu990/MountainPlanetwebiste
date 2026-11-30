import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../app.js';
import { requireAdmin } from '../lib/auth.js';
import { HttpError, ipHash, newId, parse, row } from '../lib/http.js';
import { MAX_PHOTOS, photoUpload, saveStoryPhotos } from '../lib/uploads.js';

interface StoryRow { id: string; created_at: string; name: string; country: string; trip: string; rating: number; story: string; photos: string[]; status: string }

/** Shape the website expects (src/lib/stories.ts → Story). */
const toPublic = (s: StoryRow) => ({ id: s.id, name: s.name, country: s.country, trip: s.trip, rating: s.rating, text: s.story, photos: s.photos, createdAt: s.created_at });

const storyInput = z.object({
  name: z.string().trim().min(1, 'Please add your name.').max(60),
  country: z.string().trim().max(60).default(''),
  trip: z.string().trim().max(120).default(''),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  text: z.string().trim().min(10, 'Please write a few words about your trip.').max(2000),
  website: z.string().max(0, 'Spam detected.').optional(),
});

export function storyRoutes({ db, cfg, mailer, limits }: Deps) {
  const r = Router();

  /** GET /api/stories: approved stories, newest first */
  r.get('/', (req, res) => {
    const limit = parse(z.coerce.number().int().min(1).max(200).default(100), req.query.limit);
    const items = db.prepare("SELECT * FROM stories WHERE status = 'approved' ORDER BY created_at DESC LIMIT ?").all(limit)
      .map((x) => toPublic(row<StoryRow & Record<string, unknown>>(x, ['photos'])));
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ items });
  });

  /** POST /api/stories: multipart form: name, country, trip, rating, text + up to 6 "photos" files */
  r.post('/', limits.story, photoUpload.array('photos', MAX_PHOTOS), (req, res) => {
    const s = parse(storyInput, req.body);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const photos = saveStoryPhotos(files, cfg.UPLOAD_DIR, cfg.PUBLIC_URL);
    const id = newId();
    db.prepare('INSERT INTO stories (id, name, country, trip, rating, story, photos, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, s.name, s.country, s.trip, s.rating, s.text, JSON.stringify(photos), ipHash(req));
    void mailer.send(`New traveller story to review: ${s.name}`, `${s.name}${s.country ? ` (${s.country})` : ''} shared a story${s.trip ? ` about ${s.trip}` : ''} with ${photos.length} photo(s).\n\n${s.text}\n\nApprove or reject it in the admin panel.`);
    res.status(201).json({ id, status: 'pending', photos });
  });

  return r;
}

export function adminStoryRoutes({ db, cfg }: Deps) {
  const r = Router();
  r.use(requireAdmin(cfg.JWT_SECRET));

  r.get('/', (req, res) => {
    const status = parse(z.enum(['pending', 'approved', 'rejected']).optional(), req.query.status);
    const items = (status
      ? db.prepare('SELECT * FROM stories WHERE status = ? ORDER BY created_at DESC LIMIT 500').all(status)
      : db.prepare('SELECT * FROM stories ORDER BY created_at DESC LIMIT 500').all()
    ).map((x) => row<StoryRow & Record<string, unknown>>(x, ['photos']));
    res.json({ items });
  });

  /** PATCH /api/admin/stories/:id  { status: 'approved' | 'rejected' | 'pending' } */
  r.patch('/:id', (req, res) => {
    const { status } = parse(z.object({ status: z.enum(['pending', 'approved', 'rejected']) }), req.body);
    const result = db.prepare('UPDATE stories SET status = ?, reviewed_at = ? WHERE id = ?').run(status, new Date().toISOString(), req.params.id);
    if (!result.changes) throw new HttpError(404, 'Story not found.');
    db.prepare('INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)').run(req.admin!.sub, `story.${status}`, req.params.id);
    res.json({ ok: true });
  });

  /** DELETE /api/admin/stories/:id: removes the story and its uploaded photos */
  r.delete('/:id', (req, res) => {
    const s = db.prepare('SELECT photos FROM stories WHERE id = ?').get(req.params.id) as { photos: string } | undefined;
    if (!s) throw new HttpError(404, 'Story not found.');
    for (const url of JSON.parse(s.photos) as string[]) {
      const rel = url.split('/uploads/')[1];
      if (rel && /^stories\/\d{4}-\d{2}\/[\w-]+\.(jpg|png|webp)$/.test(rel)) rmSync(join(cfg.UPLOAD_DIR, rel), { force: true });
    }
    db.prepare('DELETE FROM stories WHERE id = ?').run(req.params.id);
    db.prepare('INSERT INTO audit_log (admin_id, action, target) VALUES (?, ?, ?)').run(req.admin!.sub, 'story.delete', req.params.id);
    res.json({ ok: true });
  });

  return r;
}
