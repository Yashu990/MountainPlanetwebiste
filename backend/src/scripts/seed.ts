/**
 * Import the website's current content (src/data/*.ts in the frontend) into the database, so it can
 * be edited in the admin panel. Safe to run again: existing items are updated, nothing is deleted.
 *
 *   npm run seed
 */
import { loadConfig } from '../config.js';
import { openDatabase, transaction } from '../db/index.js';
import { validateContent, type ContentType } from '../lib/contentTypes.js';
// The frontend data files (plain TypeScript with no imports).
import { tours, guides } from '../../../src/data/tours.ts';
import { HOTELS, HOTEL_CITIES } from '../../../src/data/hotels.ts';
import { PLACES, FESTIVALS, HOMESTAY_VILLAGES } from '../../../src/data/nepal.ts';
import { FLIGHT_ROUTES, PROMOTIONS } from '../../../src/data/services.ts';
import { destinations } from '../../../src/data/destinations.ts';
import { FLIGHT_FAQ } from '../../../src/data/flights.ts';

const cfg = loadConfig();
const db = openDatabase(cfg.DATABASE_FILE);

const sets: [ContentType, unknown[]][] = [
  ['tours', tours],
  ['guides', guides],
  ['hotels', HOTELS],
  ['hotel-cities', HOTEL_CITIES],
  ['places', PLACES],
  ['festivals', FESTIVALS],
  ['homestay-villages', HOMESTAY_VILLAGES],
  ['flight-routes', FLIGHT_ROUTES],
  ['destinations', destinations],
  ['promotions', PROMOTIONS],
  ['faqs', FLIGHT_FAQ.map((f) => ({ page: 'flights', ...f }))],
];

const upsert = db.prepare(`
  INSERT INTO content (type, slug, data, published, sort, updated_at) VALUES (?, ?, ?, 1, ?, ?)
  ON CONFLICT (type, slug) DO UPDATE SET data = excluded.data, sort = excluded.sort, updated_at = excluded.updated_at`);

let total = 0;
const problems: string[] = [];
transaction(db, () => {
  for (const [type, items] of sets) {
    items.forEach((item, i) => {
      try {
        const { slug, data } = validateContent(type, item);
        upsert.run(type, slug, JSON.stringify(data), i, new Date().toISOString());
        total++;
      } catch (e) {
        problems.push(`${type} #${i}: ${(e as Error).message.slice(0, 200)}`);
      }
    });
    console.log(`${type.padEnd(18)} ${items.length}`);
  }
});
console.log(`\nImported ${total} items into ${cfg.DATABASE_FILE}`);
if (problems.length) {
  console.log(`\n${problems.length} item(s) skipped:\n${problems.join('\n')}`);
  process.exitCode = 1;
}
db.close();
