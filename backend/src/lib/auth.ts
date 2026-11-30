import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { HttpError } from './http.js';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/** scrypt password hash: "scrypt$<salt hex>$<hash hex>". */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algo, saltHex, hashHex] = stored.split('$');
  if (algo !== 'scrypt' || !saltHex || !hashHex) return false;
  const hash = await scrypt(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(hashHex, 'hex');
  return expected.length === hash.length && timingSafeEqual(expected, hash);
}

export interface AdminClaims { sub: string; email: string; name: string; role: 'owner' | 'editor' }

export function signToken(claims: AdminClaims, secret: string, expiresIn: string) {
  return jwt.sign(claims, secret, { expiresIn: expiresIn as jwt.SignOptions['expiresIn'], issuer: 'mountain-planet-api' });
}

declare module 'express-serve-static-core' {
  interface Request { admin?: AdminClaims }
}

/** Require a valid "Authorization: Bearer <token>" header. */
export function requireAdmin(secret: string, role?: 'owner') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const h = req.headers.authorization ?? '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    if (!token) return next(new HttpError(401, 'Please log in.'));
    try {
      const claims = jwt.verify(token, secret, { issuer: 'mountain-planet-api' }) as AdminClaims;
      if (role && claims.role !== role) return next(new HttpError(403, 'Only the owner can do this.'));
      req.admin = claims;
      next();
    } catch {
      next(new HttpError(401, 'Your session has expired. Please log in again.'));
    }
  };
}
