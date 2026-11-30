import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

/** Load KEY=value lines from backend/.env (no dependency needed). Real environment variables win. */
function loadDotEnv(file = resolve(process.cwd(), '.env')) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  /** Base URL for uploaded photo links. Empty = relative links ("/uploads/..."), right when the API shares the website's domain. */
  PUBLIC_URL: z.union([z.literal(''), z.string().url()]).default('http://localhost:4000'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  /** Website address used in password-reset emails. Empty = the address the request came from. */
  APP_URL: z.string().optional().default(''),
  /** How long a customer stays logged in */
  USER_SESSION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  DATABASE_FILE: z.string().default('./data/mountain-planet.db'),
  UPLOAD_DIR: z.string().default('./uploads'),
  JWT_SECRET: z.string().default('dev-only-secret-change-me'),
  JWT_EXPIRES_IN: z.string().default('12h'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z.enum(['true', 'false']).default('false'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  MAIL_FROM: z.string().default('Mountain Planet Nepal <no-reply@mountainplanetnepal.com>'),
  TEAM_EMAIL: z.string().default(''),
});

export type Config = z.infer<typeof schema> & { corsOrigins: string[] };

/** True when running as a Vercel serverless function (read-only disk except /tmp). */
export const onVercel = process.env.VERCEL === '1';

export function loadConfig(overrides: Partial<Record<keyof z.infer<typeof schema>, string>> = {}): Config {
  loadDotEnv();
  // Vercel functions can only write to /tmp, which is wiped whenever a function restarts. With Turso
  // and Vercel Blob connected nothing is written there; these defaults only keep a preview running.
  const vercelDefaults = onVercel
    ? { DATABASE_FILE: '/tmp/mountain-planet.db', UPLOAD_DIR: '/tmp/uploads', PUBLIC_URL: '' }
    : {};
  const parsed = schema.parse({ ...vercelDefaults, ...process.env, ...overrides });
  if (onVercel && parsed.DATABASE_FILE.startsWith('/tmp')) {
    console.warn('[config] Demo mode on Vercel: data is kept in /tmp and resets when the function restarts.');
  }
  if (parsed.NODE_ENV === 'production' && (parsed.JWT_SECRET.length < 32 || parsed.JWT_SECRET.startsWith('dev-only') || parsed.JWT_SECRET.startsWith('change-me'))) {
    throw new Error('JWT_SECRET must be set to a long random value (32+ characters) in production.');
  }
  return {
    ...parsed,
    PUBLIC_URL: parsed.PUBLIC_URL.replace(/\/$/, ''),
    corsOrigins: parsed.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
  };
}
