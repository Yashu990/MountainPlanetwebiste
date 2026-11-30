import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type RequestHandler } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import type { Config } from './config.js';
import type { DB } from './db/index.js';
import { createMailer, type Mailer } from './lib/mailer.js';
import { errorHandler, HttpError } from './lib/http.js';
import { authRoutes, adminUserRoutes } from './routes/auth.js';
import { enquiryRoutes, adminEnquiryRoutes } from './routes/enquiries.js';
import { storyRoutes, adminStoryRoutes } from './routes/stories.js';
import { contentRoutes, adminContentRoutes } from './routes/content.js';
import { healthRoutes, newsletterRoutes, auditRoutes } from './routes/misc.js';
import { userRoutes, adminCustomerRoutes } from './routes/users.js';
import { loadUser } from './lib/userAuth.js';

export interface Deps {
  db: DB;
  cfg: Config;
  mailer: Mailer;
  limits: { enquiry: RequestHandler; story: RequestHandler; login: RequestHandler };
}

const here = dirname(fileURLToPath(import.meta.url));
/** backend/public (works from src/ with tsx and from dist/ after build) */
const PUBLIC_DIR = resolve(here, '..', 'public');

export function createApp(cfg: Config, db: DB, mailer: Mailer = createMailer(cfg)) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind one proxy (Render, Railway, Nginx...) so rate limits see the real client IP

  const limiter = (windowMin: number, max: number, message: string) =>
    cfg.NODE_ENV === 'test'
      ? ((_req, _res, next) => next()) as RequestHandler
      : rateLimit({ windowMs: windowMin * 60_000, limit: max, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: message } });
  const deps: Deps = {
    db, cfg, mailer,
    limits: {
      enquiry: limiter(15, 20, 'Too many requests. Please wait a few minutes or message us on WhatsApp.'),
      story: limiter(60, 5, 'Too many stories from this connection. Please try again later.'),
      login: limiter(15, 10, 'Too many login attempts. Please wait 15 minutes.'),
    },
  };

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // the website (another origin) shows uploaded photos
    contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:', 'https:', 'http:'], 'script-src': ["'self'"] } },
  }));
  app.use('/api', cors({
    origin: (origin, cb) => cb(null, !origin || cfg.corsOrigins.includes(origin) || cfg.corsOrigins.includes('*')),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true, // customer session cookie (when the website is on another origin in development)
    maxAge: 86400,
  }));
  app.use(express.json({ limit: '200kb' }));
  app.use('/api', loadUser(db, cfg));

  // uploaded story photos
  mkdirSync(cfg.UPLOAD_DIR, { recursive: true });
  app.use('/uploads', express.static(cfg.UPLOAD_DIR, { maxAge: '30d', immutable: true, index: false, dotfiles: 'deny', setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') }));
  // admin panel (static page that talks to /api/admin/*)
  app.use('/admin', express.static(join(PUBLIC_DIR, 'admin'), { index: 'index.html' }));
  app.get('/', (_req, res) => res.redirect('/admin/'));

  // public API
  app.use('/api/health', healthRoutes(deps));
  app.use('/api/enquiries', enquiryRoutes(deps));
  app.use('/api/stories', storyRoutes(deps));
  app.use('/api/content', contentRoutes(deps));
  app.use('/api/newsletter', newsletterRoutes(deps));
  app.use('/api/auth', authRoutes(deps));
  app.use('/api/users', userRoutes(deps));

  // admin API (JWT)
  app.use('/api/admin/enquiries', adminEnquiryRoutes(deps));
  app.use('/api/admin/stories', adminStoryRoutes(deps));
  app.use('/api/admin/content', adminContentRoutes(deps));
  app.use('/api/admin/users', adminUserRoutes(deps));
  app.use('/api/admin/audit', auditRoutes(deps));
  app.use('/api/admin/customers', adminCustomerRoutes(deps));

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found.')));
  app.use(errorHandler(cfg.NODE_ENV === 'production'));
  return app;
}
