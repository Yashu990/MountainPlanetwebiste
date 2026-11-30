/**
 * Database schema, applied in order. Never edit a migration that has already run in production:
 * add a new one at the end instead.
 */
export const MIGRATIONS: { id: number; name: string; sql: string }[] = [
  {
    id: 1,
    name: 'initial schema',
    sql: `
      CREATE TABLE admins (
        id            TEXT PRIMARY KEY,
        email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name          TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role          TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('owner', 'editor')),
        created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        last_login_at TEXT
      );

      -- Every request a customer sends: search widget (flights, hotels, cars...), plan-a-trip form,
      -- hotel "get best price", place "plan a visit", etc.
      CREATE TABLE enquiries (
        id          TEXT PRIMARY KEY,
        created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        service     TEXT NOT NULL,
        name        TEXT NOT NULL,
        email       TEXT,
        phone       TEXT,
        country     TEXT,
        message     TEXT,
        details     TEXT NOT NULL DEFAULT '{}',   -- JSON: the fields of the search / form
        channel     TEXT NOT NULL DEFAULT 'web', -- web | whatsapp | email (how the customer chose to send it)
        source_page TEXT,
        status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'booked', 'closed', 'spam')),
        notes       TEXT NOT NULL DEFAULT '',
        ip_hash     TEXT
      );
      CREATE INDEX enquiries_status_created ON enquiries (status, created_at DESC);
      CREATE INDEX enquiries_created ON enquiries (created_at DESC);

      CREATE TABLE stories (
        id         TEXT PRIMARY KEY,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        name       TEXT NOT NULL,
        country    TEXT NOT NULL DEFAULT '',
        trip       TEXT NOT NULL DEFAULT '',
        rating     INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
        story      TEXT NOT NULL,
        photos     TEXT NOT NULL DEFAULT '[]',   -- JSON array of public URLs
        status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
        reviewed_at TEXT,
        ip_hash    TEXT
      );
      CREATE INDEX stories_status_created ON stories (status, created_at DESC);

      -- Editable site content (tours, hotels, places, festivals...). One row per item; the shape of
      -- "data" is validated per type in src/lib/contentTypes.ts.
      CREATE TABLE content (
        type       TEXT NOT NULL,
        slug       TEXT NOT NULL,
        data       TEXT NOT NULL,
        published  INTEGER NOT NULL DEFAULT 1,
        sort       INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        PRIMARY KEY (type, slug)
      );
      CREATE INDEX content_type_sort ON content (type, published, sort);

      CREATE TABLE newsletter (
        email      TEXT PRIMARY KEY COLLATE NOCASE,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );

      CREATE TABLE audit_log (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        admin_id  TEXT,
        action    TEXT NOT NULL,
        target    TEXT
      );
    `,
  },
  {
    id: 2,
    name: 'customer accounts',
    sql: `
      -- Website customers (travellers). Separate from admins.
      CREATE TABLE IF NOT EXISTS users (
        id            TEXT PRIMARY KEY,
        email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name          TEXT NOT NULL,
        phone         TEXT NOT NULL DEFAULT '',
        country       TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        -- bumped on password change / "log out everywhere"; old tokens stop working
        token_version INTEGER NOT NULL DEFAULT 0,
        created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        last_login_at TEXT
      );

      -- One-time password reset links. Only a hash of the token is stored.
      CREATE TABLE IF NOT EXISTS password_resets (
        token_hash TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        used_at    TEXT
      );

      CREATE TABLE IF NOT EXISTS saved_trips (
        user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        slug       TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        PRIMARY KEY (user_id, slug)
      );

      ALTER TABLE enquiries ADD COLUMN user_id TEXT;
      CREATE INDEX IF NOT EXISTS enquiries_user ON enquiries (user_id, created_at DESC);
    `,
  },
];
