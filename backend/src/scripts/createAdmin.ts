/**
 * Create (or reset the password of) an admin account.
 *
 *   npm run create-admin -- owner@example.com "Your Name"            → asks for a password
 *   ADMIN_PASSWORD='…' npm run create-admin -- owner@example.com "Name" → non-interactive
 *
 * The first account created is an "owner" (can manage the team); later ones are "editors"
 * unless you pass --owner.
 */
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { loadConfig } from '../config.js';
import { openDatabase } from '../db/index.js';
import { hashPassword } from '../lib/auth.js';
import { newId } from '../lib/http.js';

const args = process.argv.slice(2).filter((a) => a !== '--');
const asOwner = args.includes('--owner');
const [email, ...nameParts] = args.filter((a) => a !== '--owner');
const name = nameParts.join(' ').trim() || 'Admin';
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: npm run create-admin -- you@example.com "Your Name" [--owner]');
  process.exit(1);
}

let password = process.env.ADMIN_PASSWORD ?? '';
let generated = false;
if (!password && process.stdin.isTTY) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = (await rl.question('Password (at least 10 characters, leave empty to generate one): ')).trim();
  rl.close();
}
if (!password) { password = randomBytes(12).toString('base64url'); generated = true; }
if (password.length < 10) { console.error('Password must be at least 10 characters.'); process.exit(1); }

const db = openDatabase(loadConfig().DATABASE_FILE);
const hash = await hashPassword(password);
const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(email) as { id: string } | undefined;
const count = (db.prepare('SELECT COUNT(*) AS n FROM admins').get() as { n: number }).n;

if (existing) {
  db.prepare('UPDATE admins SET password_hash = ?, name = ? WHERE id = ?').run(hash, name, existing.id);
  console.log(`Password reset for ${email}.`);
} else {
  const role = asOwner || count === 0 ? 'owner' : 'editor';
  db.prepare('INSERT INTO admins (id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(newId(), email, name, hash, role);
  console.log(`Created ${role} account for ${email}.`);
}
if (generated) console.log(`Generated password: ${password}\n(Save it now. You can change it in the admin panel.)`);
db.close();
