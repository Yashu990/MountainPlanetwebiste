import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import type { DB } from '../db/index.js';
import type { Config } from '../config.js';
import { HttpError } from './http.js';

/**
 * Customer sessions: a signed token in an httpOnly cookie, so page scripts can never read it.
 * SameSite=Lax stops other websites from sending it with their requests (CSRF), and the token
 * carries a "token version" so changing the password logs out every other device.
 * Admin tokens use a different issuer, so a customer token can never open the admin API.
 */
export const USER_COOKIE = 'mpn_session';
const ISSUER = 'mountain-planet-users';

export interface UserClaims { sub: string; tv: number }
export interface PublicUser { id: string; email: string; name: string; phone: string; country: string; createdAt: string }

declare module 'express-serve-static-core' {
  interface Request { user?: PublicUser }
}

export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

export function setSessionCookie(res: Response, cfg: Config, userId: string, tokenVersion: number) {
  const maxAge = cfg.USER_SESSION_DAYS * 24 * 60 * 60;
  const token = jwt.sign({ sub: userId, tv: tokenVersion } satisfies UserClaims, cfg.JWT_SECRET, { issuer: ISSUER, expiresIn: maxAge });
  res.cookie(USER_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: cfg.NODE_ENV === 'production', path: '/', maxAge: maxAge * 1000 });
}

export function clearSessionCookie(res: Response, cfg: Config) {
  res.clearCookie(USER_COOKIE, { httpOnly: true, sameSite: 'lax', secure: cfg.NODE_ENV === 'production', path: '/' });
}

interface UserRow { id: string; email: string; name: string; phone: string; country: string; created_at: string; token_version: number }
export const toPublicUser = (u: UserRow): PublicUser => ({ id: u.id, email: u.email, name: u.name, phone: u.phone, country: u.country, createdAt: u.created_at });

/** Attach req.user when a valid session cookie is present; never fails the request. */
export function loadUser(db: DB, cfg: Config) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const token = readCookie(req, USER_COOKIE);
    if (token) {
      try {
        const claims = jwt.verify(token, cfg.JWT_SECRET, { issuer: ISSUER }) as unknown as UserClaims;
        const u = db.prepare('SELECT * FROM users WHERE id = ?').get(claims.sub) as UserRow | undefined;
        if (u && u.token_version === claims.tv) req.user = toPublicUser(u);
      } catch { /* expired or tampered: treat as logged out */ }
    }
    next();
  };
}

export function requireUser(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new HttpError(401, 'Please log in.'));
  next();
}
