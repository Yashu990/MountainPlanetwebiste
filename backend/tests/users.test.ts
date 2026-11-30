import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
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
const mails: { to: string; subject: string; text: string }[] = [];

/** A tiny cookie jar per "browser". */
class Browser {
  cookie = '';
  async call(path: string, init: { method?: string; json?: unknown; headers?: Record<string, string> } = {}) {
    const headers: Record<string, string> = { ...(init.headers ?? {}) };
    if (init.json !== undefined) headers['Content-Type'] = 'application/json';
    if (this.cookie) headers.Cookie = this.cookie;
    const res = await fetch(base + path, { method: init.method ?? 'GET', headers, body: init.json !== undefined ? JSON.stringify(init.json) : undefined });
    const set = res.headers.get('set-cookie');
    if (set) {
      const [pair] = set.split(';');
      this.cookie = pair.endsWith('=') ? '' : pair;
    }
    const type = res.headers.get('content-type') ?? '';
    return { status: res.status, body: type.includes('json') ? await res.json() : await res.text(), setCookie: set };
  }
}

before(async () => {
  uploadDir = mkdtempSync(join(tmpdir(), 'mpn-users-'));
  const cfg = loadConfig({ NODE_ENV: 'test', DATABASE_FILE: ':memory:', UPLOAD_DIR: uploadDir, JWT_SECRET: 'test-secret-'.padEnd(40, 'y'), PUBLIC_URL: 'http://localhost:4000', APP_URL: 'https://site.example' });
  db = openDatabase(':memory:');
  db.prepare('INSERT INTO admins (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(newId(), 'owner@test.dev', 'Owner', await hashPassword('owner-password-1'), 'owner');
  const app = createApp(cfg, db, { send: async () => {}, sendTo: async (to, subject, text) => { mails.push({ to, subject, text }); return true; } });
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
  db.close();
  rmSync(uploadDir, { recursive: true, force: true });
});

describe('customer accounts', () => {
  const anita = new Browser();

  it('signs up, sets an httpOnly session cookie and logs in', async () => {
    const r = await anita.call('/api/users/register', { method: 'POST', json: { name: 'Anita Sharma', email: 'Anita@Example.com', password: 'trek2Nepal', phone: '+977 9800000000' } });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.user.email, 'anita@example.com');
    assert.match(r.setCookie ?? '', /HttpOnly/i);
    assert.match(r.setCookie ?? '', /SameSite=Lax/i);
    assert.equal(r.body.user.password_hash, undefined, 'never leaks the hash');
    const me = await anita.call('/api/users/me');
    assert.equal(me.body.user.name, 'Anita Sharma');
  });

  it('rejects weak passwords, bad emails and duplicate accounts', async () => {
    const b = new Browser();
    assert.equal((await b.call('/api/users/register', { method: 'POST', json: { name: 'X', email: 'x@example.com', password: 'short' } })).status, 400);
    assert.equal((await b.call('/api/users/register', { method: 'POST', json: { name: 'X', email: 'x@example.com', password: 'onlyletters' } })).status, 400);
    assert.equal((await b.call('/api/users/register', { method: 'POST', json: { name: 'X', email: 'not-an-email', password: 'trek2Nepal' } })).status, 400);
    assert.equal((await b.call('/api/users/register', { method: 'POST', json: { name: 'Copy', email: 'anita@example.com', password: 'trek2Nepal' } })).status, 409);
  });

  it('logs out and back in; wrong password fails with a generic message', async () => {
    await anita.call('/api/users/logout', { method: 'POST' });
    assert.equal((await anita.call('/api/users/me')).body.user, null);
    const bad = await anita.call('/api/users/login', { method: 'POST', json: { email: 'anita@example.com', password: 'wrong1pass' } });
    assert.equal(bad.status, 401);
    const nobody = await anita.call('/api/users/login', { method: 'POST', json: { email: 'nobody@example.com', password: 'wrong1pass' } });
    assert.equal(nobody.body.error, bad.body.error, 'same message for unknown emails');
    const ok = await anita.call('/api/users/login', { method: 'POST', json: { email: 'ANITA@example.com', password: 'trek2Nepal' } });
    assert.equal(ok.status, 200);
  });

  it('protects account routes and rejects tampered cookies', async () => {
    const guest = new Browser();
    assert.equal((await guest.call('/api/users/me/saved')).status, 401);
    guest.cookie = 'mpn_session=eyJhbGciOiJIUzI1NiJ9.e30.forged';
    assert.equal((await guest.call('/api/users/me')).body.user, null);
  });

  it('a customer session can never open the admin API', async () => {
    const r = await anita.call('/api/admin/enquiries');
    assert.equal(r.status, 401);
  });

  it('updates the profile', async () => {
    const r = await anita.call('/api/users/me', { method: 'PATCH', json: { name: 'Anita S.', country: 'India' } });
    assert.equal(r.body.user.name, 'Anita S.');
    assert.equal(r.body.user.country, 'India');
  });

  it('saves trips to the account', async () => {
    const r = await anita.call('/api/users/me/saved', { method: 'PUT', json: { slugs: ['everest-base-camp-trek', 'chitwan-jungle-safari', 'everest-base-camp-trek'] } });
    assert.deepEqual(r.body.slugs.sort(), ['chitwan-jungle-safari', 'everest-base-camp-trek']);
    assert.equal((await anita.call('/api/users/me/saved', { method: 'PUT', json: { slugs: ['<script>'] } })).status, 400);
  });

  it('links enquiries to the account and lists them', async () => {
    const e = await anita.call('/api/enquiries', { method: 'POST', json: { service: 'flights', name: 'Anita S.', details: { From: 'Kathmandu', To: 'Lukla' } } });
    assert.equal(e.status, 201, 'logged-in customers do not need to retype email or phone');
    const mine = await anita.call('/api/users/me/enquiries');
    assert.equal(mine.body.items.length, 1);
    assert.equal(mine.body.items[0].details.To, 'Lukla');
    const other = new Browser();
    await other.call('/api/users/register', { method: 'POST', json: { name: 'Ram', email: 'ram@example.com', password: 'trek2Nepal' } });
    assert.equal((await other.call('/api/users/me/enquiries')).body.items.length, 0, 'customers only see their own enquiries');
  });

  it('changing the password logs out other devices', async () => {
    const laptop = new Browser();
    await laptop.call('/api/users/login', { method: 'POST', json: { email: 'anita@example.com', password: 'trek2Nepal' } });
    assert.ok((await laptop.call('/api/users/me')).body.user);
    const ch = await anita.call('/api/users/me/password', { method: 'POST', json: { current: 'trek2Nepal', next: 'newPass99' } });
    assert.equal(ch.status, 200);
    assert.ok((await anita.call('/api/users/me')).body.user, 'this device stays logged in');
    assert.equal((await laptop.call('/api/users/me')).body.user, null, 'other device is logged out');
  });

  it('resets a forgotten password with a one-time link', async () => {
    const guest = new Browser();
    const unknown = await guest.call('/api/users/forgot', { method: 'POST', json: { email: 'nobody@example.com' } });
    const known = await guest.call('/api/users/forgot', { method: 'POST', json: { email: 'anita@example.com' } });
    assert.equal(unknown.body.message, known.body.message, 'same answer for unknown emails');
    const mail = mails.find((m) => m.to === 'anita@example.com');
    assert.ok(mail, 'reset email sent');
    const token = new URL(mail!.text.match(/https:\/\/site\.example\S+/)![0]).searchParams.get('token')!;
    assert.equal((await guest.call('/api/users/reset', { method: 'POST', json: { token: 'x'.repeat(40), password: 'another1Pass' } })).status, 400);
    const ok = await guest.call('/api/users/reset', { method: 'POST', json: { token, password: 'another1Pass' } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.email, 'anita@example.com');
    assert.equal((await guest.call('/api/users/reset', { method: 'POST', json: { token, password: 'third1Pass' } })).status, 400, 'link works only once');
    assert.equal((await anita.call('/api/users/me')).body.user, null, 'old sessions end after a reset');
    assert.equal((await guest.call('/api/users/login', { method: 'POST', json: { email: 'anita@example.com', password: 'another1Pass' } })).status, 200);
  });

  it('admins can list customers', async () => {
    const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'owner@test.dev', password: 'owner-password-1' }) });
    const { token } = await login.json();
    const r = await fetch(base + '/api/admin/customers', { headers: { Authorization: `Bearer ${token}` } });
    const body = await r.json();
    const anitaRow = body.items.find((u: { email: string }) => u.email === 'anita@example.com');
    assert.equal(anitaRow.enquiries, 1);
    assert.equal(anitaRow.saved, 2);
  });

  it('deletes the account', async () => {
    const b = new Browser();
    await b.call('/api/users/login', { method: 'POST', json: { email: 'ram@example.com', password: 'trek2Nepal' } });
    assert.equal((await b.call('/api/users/me', { method: 'DELETE', json: { password: 'wrong' } })).status, 400);
    assert.equal((await b.call('/api/users/me', { method: 'DELETE', json: { password: 'trek2Nepal' } })).status, 200);
    assert.equal((await b.call('/api/users/login', { method: 'POST', json: { email: 'ram@example.com', password: 'trek2Nepal' } })).status, 401);
  });
});
