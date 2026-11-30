# Mountain Planet Nepal: backend

The API and admin panel behind the website. It stores customer **enquiries**, **traveller stories**
(with photo uploads and approval) and all editable **site content** (tours, hotels, temples, festivals,
flight routes, offers…), and gives the team an **admin panel** at `/admin`.

- Node.js 22.13+ and TypeScript, Express 5, zod validation
- SQLite database (built into Node: nothing to install), one file you can back up
- Admin login with hashed passwords (scrypt) and expiring tokens (JWT)
- Email notifications for new enquiries and stories (optional, any SMTP provider)

## Run it locally

```bash
cd backend
npm install
cp .env.example .env          # then set JWT_SECRET (openssl rand -hex 32)
npm run seed                  # import the website's current content into the database
npm run create-admin -- you@example.com "Your Name"
npm run dev                   # http://localhost:4000, admin panel at http://localhost:4000/admin/
```

Connect the website by creating `.env.local` in the **frontend** folder:

```
VITE_API_URL=http://localhost:4000
```

then restart `npm run dev` there. Without `VITE_API_URL` the website still works as before
(WhatsApp / email only).

> These scripts call `node` directly instead of using `node_modules/.bin`, so they also work in folders
> whose path contains a `:` (like `Mountain:Web`), which breaks the usual npm binary lookup.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the API with auto-reload |
| `npm run build` then `npm start` | Production build and start |
| `npm test` | Run the API test suite (36 tests, in-memory database) |
| `npm run seed` | Import or update content from `../src/data/*.ts` (never deletes anything) |
| `npm run create-admin -- email "Name" [--owner]` | Create an admin, or reset an existing admin's password |
| `npm run typecheck` | TypeScript check |

## What the website sends

| Website feature | Backend |
| --- | --- |
| Search widget "Send request" (flights, hotels, homestays, cars, packages, activities) | `POST /api/enquiries` (a copy is saved even when the customer sends by WhatsApp or email) |
| Plan-a-trip enquiry form | `POST /api/enquiries` with `service: "trip-plan"` |
| Traveller stories page: read | `GET /api/stories` (approved only) |
| Share your story (text + up to 6 photos) | `POST /api/stories` (multipart); waits for approval |

## API reference

All responses are JSON. Errors look like `{ "error": "message", "details": { "field": ["problem"] } }`.

### Public

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/health` | Uptime check |
| POST | `/api/enquiries` | `{ service, name, email?, phone?, country?, message?, details?, channel?, sourcePage? }`. `service` is one of flights, hotels, homestays, packages, cars, tours, trip-plan, hotel, place, festival, general. Web enquiries need an email or phone. Rate-limited (20 per 15 min per IP). |
| GET | `/api/stories?limit=100` | Approved stories, newest first |
| POST | `/api/stories` | multipart: `name, country, trip, rating, text` + `photos` (JPG/PNG/WebP, ≤5 MB each, ≤6). File type is checked from the bytes, not the name. Rate-limited (5 per hour). |
| GET | `/api/content` | Content types and counts |
| GET | `/api/content/:type` | Published items, e.g. `/api/content/festivals` |
| GET | `/api/content/:type/:slug` | One item |
| POST | `/api/newsletter` | `{ email }` |
| POST | `/api/auth/login` | `{ email, password }` → `{ token, admin }`. Rate-limited (10 per 15 min). |

Content types: `tours, guides, hotels, hotel-cities, places, festivals, homestay-villages, flight-routes, destinations, promotions, faqs`
(shapes are defined in `src/lib/contentTypes.ts`).

### Customer accounts (session cookie)

Customers log in on the website (`/login`, `/register`, `/account`). The session is an **httpOnly, SameSite=Lax cookie**
(`mpn_session`, 30 days by default), so page scripts can't read it and other websites can't use it. Changing or resetting the
password logs out every other device. Customer sessions can never open the admin API.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/users/register` | `{ name, email, password, phone? }`; password needs 8+ characters with a letter and a number. Logs in. |
| POST | `/api/users/login` | `{ email, password }`; same error for unknown email and wrong password |
| POST | `/api/users/logout` | Clears the cookie |
| GET | `/api/users/me` | `{ user }` or `{ user: null }` |
| PATCH | `/api/users/me` | `{ name?, phone?, country? }` |
| POST | `/api/users/me/password` | `{ current, next }`; logs out other devices |
| DELETE | `/api/users/me` | `{ password }`; deletes the account and saved trips |
| POST | `/api/users/forgot` | `{ email }`; emails a one-time link (valid 1 hour); same answer whether or not the account exists |
| POST | `/api/users/reset` | `{ token, password }`; logs in |
| GET / PUT | `/api/users/me/saved` | Saved trips; PUT `{ slugs }` replaces the list |
| GET | `/api/users/me/enquiries` | The customer's own enquiries and their status |

Enquiries sent while logged in are linked to the account automatically. Password-reset emails need the `SMTP_*`
settings; in development without SMTP the reset link is printed in the server log. Set `APP_URL` to the website address
if the API runs on a different domain.

### Admin (header `Authorization: Bearer <token>`)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/auth/me` | Current admin |
| POST | `/api/auth/password` | `{ current, next }` |
| GET | `/api/admin/enquiries?status=&service=&q=&page=&pageSize=` | List and search |
| GET | `/api/admin/enquiries/stats` | Dashboard numbers |
| GET | `/api/admin/enquiries/export.csv` | CSV for Excel / Google Sheets (same filters) |
| GET / PATCH | `/api/admin/enquiries/:id` | PATCH `{ status?, notes? }`; status: new, contacted, quoted, booked, closed, spam |
| DELETE | `/api/admin/enquiries/:id` | Owner only |
| GET | `/api/admin/stories?status=pending` | Moderation queue |
| PATCH | `/api/admin/stories/:id` | `{ status: "approved" \| "rejected" \| "pending" }` |
| DELETE | `/api/admin/stories/:id` | Deletes the story and its photo files |
| GET | `/api/admin/content/:type` | All items, including hidden ones |
| POST | `/api/admin/content/:type` | `{ data, published?, sort? }` |
| PUT | `/api/admin/content/:type/:slug` | Replace an item (slug may change if the name does) |
| PATCH | `/api/admin/content/:type/:slug` | `{ published?, sort? }` |
| DELETE | `/api/admin/content/:type/:slug` | |
| GET | `/api/newsletter` | Sign-ups |
| GET / POST / DELETE | `/api/admin/users[/:id]` | Team management (owner only) |
| GET | `/api/admin/audit` | Recent admin actions (owner only) |
| GET | `/api/admin/customers?q=` | Customer accounts with enquiry and saved-trip counts |

## Security

- Passwords hashed with scrypt; login responses take the same time whether or not the email exists.
- Admin tokens expire (`JWT_EXPIRES_IN`); the server refuses to start in production without a strong `JWT_SECRET`.
- Two roles: **owner** (everything, including team and deletions) and **editor** (enquiries, stories, content).
- All input validated with zod; all SQL uses bound parameters.
- Spam protection: rate limits, a hidden honeypot field, and IPs stored only as a daily-salted hash.
- Uploads checked by file signature, stored with random names, served with `nosniff`.
- Helmet security headers; CORS limited to `CORS_ORIGINS`.
- The admin panel inserts customer text as plain text only, so submitted content can't run as code.
- CSV export escapes values that spreadsheets would treat as formulas.

## Deploying on Vercel (services)

The repo-root `vercel.json` deploys the website and this backend as one Vercel project:

| Path | Service |
| --- | --- |
| `/api/*`, `/admin`, `/admin/*`, `/uploads/*` | `backend` (this folder, Express, entry point `src/index.ts`) |
| everything else | `app` (the Vite website) |

The website calls the API on its own domain (`VITE_API_URL=/` in `.env.production`), so no CORS or
API URL setup is needed. Set these in Vercel → Project → Settings → Environment Variables:
`JWT_SECRET` (long random string, required) and the optional `SMTP_*` / `TEAM_EMAIL`.

**Demo mode.** On Vercel the API keeps its data in `/tmp`, which resets when the function restarts. That is fine for showing the site to a client; connect a permanent database before going live.

Vercel limits request bodies to 4.5 MB, so the website compresses story photos to about 1400 px before
uploading (six photos stay under 2 MB).

## Deploying on a server with a disk

The website stays on Vercel. The backend needs a server **with a persistent disk** (for the SQLite file
and uploaded photos), for example Render (with a disk), Railway (with a volume), Fly.io (with a volume)
or any small VPS.

1. Set the environment variables from `.env.example`: `NODE_ENV=production`, a long random `JWT_SECRET`,
   `PUBLIC_URL=https://api.yourdomain.com`, `CORS_ORIGINS=https://yourdomain.com`, and point
   `DATABASE_FILE` and `UPLOAD_DIR` at the persistent disk.
2. Build command `npm install && npm run build`, start command `npm start`.
3. Run `npm run seed` and `npm run create-admin -- you@example.com "Name"` once on the server.
4. In Vercel, set `VITE_API_URL=https://api.yourdomain.com` for the website and redeploy.

**Backups:** copy `DATABASE_FILE` and `UPLOAD_DIR` regularly (for example a nightly copy to cloud
storage). `sqlite3 mountain-planet.db ".backup backup.db"` makes a safe copy while the server runs.

**Email:** fill in the `SMTP_*` settings (Gmail with an app password, Zoho, Brevo, Amazon SES…) and
`TEAM_EMAIL`. Without them, notifications are only logged.

## Next steps

- The website still reads tours, hotels, temples and festivals from its bundled data files. The same
  content is now in the API (`/api/content/...`), so the website can switch to it, making admin-panel edits
  appear without a redeploy.
- Hotel "Get best price" and "Plan a visit" buttons open WhatsApp directly and aren't recorded yet,
  because they don't ask for a name or contact.
