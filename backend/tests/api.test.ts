import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { loadConfig } from '../src/config.ts';
import { openDatabase, type DB } from '../src/db/index.ts';
import { createApp } from '../src/app.ts';
import { hashPassword } from '../src/lib/auth.ts';
import { newId } from '../src/lib/http.ts';

let server: Server;
let base = '';
let db: DB;
let uploadDir = '';
let ownerToken = '';
let editorToken = '';
const sent: string[] = [];
const mails: { to: string; subject: string; text: string }[] = [];

async function api(path: string, init: RequestInit & { token?: string; json?: unknown } = {}) {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.json !== undefined) headers['Content-Type'] = 'application/json';
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  const res = await fetch(base + path, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body });
  const type = res.headers.get('content-type') ?? '';
  return { status: res.status, body: type.includes('json') ? await res.json() : await res.text(), headers: res.headers };
}

// smallest valid JPEG header + filler, enough for the type sniffer
const fakeJpeg = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(64).fill(0)])], { type: 'image/jpeg' });

before(async () => {
  uploadDir = mkdtempSync(join(tmpdir(), 'mpn-uploads-'));
  const cfg = loadConfig({ NODE_ENV: 'test', DATABASE_FILE: ':memory:', UPLOAD_DIR: uploadDir, JWT_SECRET: 'test-secret-'.padEnd(40, 'x'), PUBLIC_URL: 'http://localhost:4000', CORS_ORIGINS: 'http://localhost:5173' });
  db = openDatabase(':memory:');
  db.prepare('INSERT INTO admins (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(newId(), 'owner@test.dev', 'Owner', await hashPassword('owner-password-1'), 'owner');
  db.prepare('INSERT INTO admins (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(newId(), 'editor@test.dev', 'Editor', await hashPassword('editor-password-1'), 'editor');
  const app = createApp(cfg, db, { send: async (subject) => { sent.push(subject); }, sendTo: async (to, subject, text) => { mails.push({ to, subject, text }); return true; } });
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
  db.close();
  rmSync(uploadDir, { recursive: true, force: true });
});

describe('health', () => {
  it('reports ok', async () => {
    const r = await api('/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
  });
  it('unknown API routes return JSON 404', async () => {
    const r = await api('/api/nope');
    assert.equal(r.status, 404);
    assert.match(r.body.error, /not found/i);
  });
});

describe('auth', () => {
  it('rejects a wrong password', async () => {
    const r = await api('/api/auth/login', { method: 'POST', json: { email: 'owner@test.dev', password: 'wrong-password' } });
    assert.equal(r.status, 401);
  });
  it('logs in owner and editor', async () => {
    const o = await api('/api/auth/login', { method: 'POST', json: { email: 'OWNER@test.dev', password: 'owner-password-1' } });
    assert.equal(o.status, 200);
    assert.equal(o.body.admin.role, 'owner');
    ownerToken = o.body.token;
    const e = await api('/api/auth/login', { method: 'POST', json: { email: 'editor@test.dev', password: 'editor-password-1' } });
    editorToken = e.body.token;
    const me = await api('/api/auth/me', { token: editorToken });
    assert.equal(me.body.admin.email, 'editor@test.dev');
  });
  it('blocks admin routes without a token or with a bad token', async () => {
    assert.equal((await api('/api/admin/enquiries')).status, 401);
    assert.equal((await api('/api/admin/enquiries', { token: 'garbage' })).status, 401);
  });
  it('only owners manage the team', async () => {
    assert.equal((await api('/api/admin/users', { token: editorToken })).status, 403);
    const add = await api('/api/admin/users', { method: 'POST', token: ownerToken, json: { email: 'new@test.dev', name: 'New', password: 'new-password-123' } });
    assert.equal(add.status, 201);
    const dup = await api('/api/admin/users', { method: 'POST', token: ownerToken, json: { email: 'new@test.dev', name: 'New', password: 'new-password-123' } });
    assert.equal(dup.status, 409);
  });
  it('changes a password', async () => {
    const bad = await api('/api/auth/password', { method: 'POST', token: editorToken, json: { current: 'nope', next: 'another-password-9' } });
    assert.equal(bad.status, 400);
    const ok = await api('/api/auth/password', { method: 'POST', token: editorToken, json: { current: 'editor-password-1', next: 'another-password-9' } });
    assert.equal(ok.status, 200);
    const login = await api('/api/auth/login', { method: 'POST', json: { email: 'editor@test.dev', password: 'another-password-9' } });
    assert.equal(login.status, 200);
  });
});

describe('enquiries', () => {
  let id = '';
  it('accepts a flight enquiry and notifies the team', async () => {
    const r = await api('/api/enquiries', { method: 'POST', json: { service: 'flights', name: 'Anita', email: 'anita@example.com', details: { From: 'Kathmandu', To: 'Lukla', Departure: '2026-12-10' }, sourcePage: '/flights' } });
    assert.equal(r.status, 201);
    id = r.body.id;
    assert.ok(sent.some((s) => s.includes('flights') && s.includes('Anita')));
  });
  it('accepts a WhatsApp-channel enquiry without email or phone', async () => {
    const r = await api('/api/enquiries', { method: 'POST', json: { service: 'hotels', name: 'Ram', channel: 'whatsapp', details: { Destination: 'Pokhara' } } });
    assert.equal(r.status, 201);
  });
  it('requires a way to reply for web enquiries', async () => {
    const r = await api('/api/enquiries', { method: 'POST', json: { service: 'trip-plan', name: 'No Contact' } });
    assert.equal(r.status, 400);
    assert.ok(r.body.details.email);
  });
  it('rejects invalid input and spam bots', async () => {
    assert.equal((await api('/api/enquiries', { method: 'POST', json: { service: 'rockets', name: 'x', email: 'a@b.co' } })).status, 400);
    assert.equal((await api('/api/enquiries', { method: 'POST', json: { service: 'flights', name: 'x', email: 'not-an-email' } })).status, 400);
    assert.equal((await api('/api/enquiries', { method: 'POST', json: { service: 'flights', name: 'Bot', email: 'bot@spam.io', website: 'http://spam' } })).status, 400);
  });
  it('rejects malformed JSON cleanly', async () => {
    const r = await api('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
    assert.equal(r.status, 400);
  });
  it('lets admins list, filter, update and export', async () => {
    const list = await api('/api/admin/enquiries?status=new', { token: editorToken });
    assert.equal(list.status, 200);
    assert.equal(list.body.total, 2);
    const search = await api('/api/admin/enquiries?q=Lukla', { token: editorToken });
    assert.equal(search.body.items.length, 1);
    assert.equal(search.body.items[0].details.To, 'Lukla');
    const upd = await api(`/api/admin/enquiries/${id}`, { method: 'PATCH', token: editorToken, json: { status: 'quoted', notes: 'Sent Buddha Air + Tara Air options' } });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.status, 'quoted');
    const stats = await api('/api/admin/enquiries/stats', { token: editorToken });
    assert.ok(stats.body.byStatus.some((s: { status: string; n: number }) => s.status === 'quoted' && s.n === 1));
    const csv = await api('/api/admin/enquiries/export.csv', { token: editorToken });
    assert.equal(csv.status, 200);
    assert.match(String(csv.body), /Anita/);
    assert.match(csv.headers.get('content-type') ?? '', /text\/csv/);
  });
  it('only owners delete enquiries', async () => {
    assert.equal((await api(`/api/admin/enquiries/${id}`, { method: 'DELETE', token: editorToken })).status, 403);
    assert.equal((await api(`/api/admin/enquiries/${id}`, { method: 'DELETE', token: ownerToken })).status, 200);
    assert.equal((await api(`/api/admin/enquiries/${id}`, { token: ownerToken })).status, 404);
  });
});

describe('stories', () => {
  let id = '';
  it('accepts a story with photos as pending', async () => {
    const form = new FormData();
    form.set('name', 'Sophie');
    form.set('country', 'France');
    form.set('trip', 'Everest Base Camp Trek');
    form.set('rating', '5');
    form.set('text', 'An unforgettable trek with a wonderful guide.');
    form.append('photos', fakeJpeg(), 'one.jpg');
    form.append('photos', fakeJpeg(), 'two.jpg');
    const r = await api('/api/stories', { method: 'POST', body: form });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.status, 'pending');
    assert.equal(r.body.photos.length, 2);
    id = r.body.id;
    const file = join(uploadDir, r.body.photos[0].split('/uploads/')[1]);
    assert.ok(existsSync(file), 'photo saved to disk');
    const served = await fetch(base + '/uploads/' + r.body.photos[0].split('/uploads/')[1]);
    assert.equal(served.status, 200);
  });
  it('rejects files that are not images', async () => {
    const form = new FormData();
    form.set('name', 'Mallory');
    form.set('text', 'Trying to upload something nasty here.');
    form.append('photos', new Blob(['<script>alert(1)</script>'], { type: 'image/jpeg' }), 'evil.jpg');
    const r = await api('/api/stories', { method: 'POST', body: form });
    assert.equal(r.status, 400);
  });
  it('hides pending stories until approved', async () => {
    assert.equal((await api('/api/stories')).body.items.length, 0);
    assert.equal((await api(`/api/admin/stories/${id}`, { method: 'PATCH', token: editorToken, json: { status: 'approved' } })).status, 200);
    const pub = await api('/api/stories');
    assert.equal(pub.body.items.length, 1);
    assert.equal(pub.body.items[0].text, 'An unforgettable trek with a wonderful guide.');
  });
  it('deletes a story and its photos', async () => {
    const before = (await api('/api/admin/stories', { token: editorToken })).body.items[0].photos as string[];
    assert.equal((await api(`/api/admin/stories/${id}`, { method: 'DELETE', token: editorToken })).status, 200);
    assert.ok(!existsSync(join(uploadDir, before[0].split('/uploads/')[1])));
  });
});

describe('content', () => {
  const hotel = { name: 'Test Lodge', stars: 4, city: 'Pokhara', area: 'Lakeside', note: 'A test lodge by the lake' };
  it('creates, reads, updates, hides and deletes items', async () => {
    const c = await api('/api/admin/content/hotels', { method: 'POST', token: editorToken, json: { data: hotel } });
    assert.equal(c.status, 201);
    assert.equal(c.body.slug, 'test-lodge');
    assert.equal((await api('/api/content/hotels/test-lodge')).body.city, 'Pokhara');
    const u = await api('/api/admin/content/hotels/test-lodge', { method: 'PUT', token: editorToken, json: { data: { ...hotel, name: 'Test Lodge Two', stars: 5 } } });
    assert.equal(u.body.slug, 'test-lodge-two');
    assert.equal((await api('/api/content/hotels/test-lodge')).status, 404);
    await api('/api/admin/content/hotels/test-lodge-two', { method: 'PATCH', token: editorToken, json: { published: false } });
    assert.equal((await api('/api/content/hotels/test-lodge-two')).status, 404, 'unpublished items are hidden');
    assert.equal((await api('/api/admin/content/hotels', { token: editorToken })).body.items.length, 1);
    assert.equal((await api('/api/admin/content/hotels/test-lodge-two', { method: 'DELETE', token: editorToken })).status, 200);
  });
  it('validates content shape and type', async () => {
    const bad = await api('/api/admin/content/hotels', { method: 'POST', token: editorToken, json: { data: { name: 'X', stars: 7 } } });
    assert.equal(bad.status, 400);
    assert.equal((await api('/api/content/spaceships')).status, 404);
  });
  it('lists types', async () => {
    const r = await api('/api/content');
    assert.ok(r.body.types.some((t: { type: string }) => t.type === 'festivals'));
  });
});

describe('newsletter and audit', () => {
  it('signs up an email once', async () => {
    assert.equal((await api('/api/newsletter', { method: 'POST', json: { email: 'fan@example.com' } })).status, 201);
    assert.equal((await api('/api/newsletter', { method: 'POST', json: { email: 'fan@example.com' } })).status, 201);
    assert.equal((await api('/api/newsletter', { token: editorToken })).body.items.length, 1);
  });
  it('records admin actions for the owner', async () => {
    const r = await api('/api/admin/audit', { token: ownerToken });
    assert.ok(r.body.items.some((a: { action: string }) => a.action === 'story.approved'));
    assert.equal((await api('/api/admin/audit', { token: editorToken })).status, 403);
  });
});

describe('security headers and CORS', () => {
  it('sets helmet headers and only allows configured origins', async () => {
    const ok = await fetch(base + '/api/health', { headers: { Origin: 'http://localhost:5173' } });
    assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');
    const other = await fetch(base + '/api/health', { headers: { Origin: 'https://evil.example' } });
    assert.equal(other.headers.get('access-control-allow-origin'), null);
  });
});
