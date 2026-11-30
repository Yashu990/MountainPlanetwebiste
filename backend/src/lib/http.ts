import { createHash, randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny, type z } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const notFound = (what = 'Not found') => new HttpError(404, what);

/** Parse and validate a request body/query with zod; throws a 400 with field errors. */
export function parse<S extends ZodTypeAny>(schema: S, value: unknown): z.infer<S> {
  const r = schema.safeParse(value);
  if (!r.success) throw new HttpError(400, 'Please check the highlighted fields.', r.error.flatten().fieldErrors);
  return r.data;
}

export const newId = () => randomUUID();

/** One-way hash of the client IP (with a daily salt) for spam checks without storing raw IPs. */
export function ipHash(req: Request) {
  const day = new Date().toISOString().slice(0, 10);
  return createHash('sha256').update(`${req.ip ?? ''}|${day}|mpn`).digest('hex').slice(0, 24);
}

/** JSON error responses for everything, including unexpected errors (details hidden in production). */
export function errorHandler(isProd: boolean) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, details: err.details });
    if (err instanceof ZodError) return res.status(400).json({ error: 'Invalid request', details: err.flatten().fieldErrors });
    const e = err as { type?: string; status?: number; code?: string; message?: string };
    if (e?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
    if (e?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON.' });
    if (e?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Each photo must be 5 MB or smaller.' });
    if (e?.code === 'LIMIT_FILE_COUNT' || e?.code === 'LIMIT_UNEXPECTED_FILE') return res.status(400).json({ error: 'You can add up to 6 photos.' });
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong on our side.', ...(isProd ? {} : { debug: e?.message }) });
  };
}

/** Rows from SQLite come back as null-prototype objects with JSON stored as text; tidy them for the API. */
export function row<T extends Record<string, unknown>>(r: unknown, jsonFields: string[] = []): T {
  const o = { ...(r as Record<string, unknown>) };
  for (const f of jsonFields) if (typeof o[f] === 'string') o[f] = JSON.parse(o[f] as string);
  return o as T;
}
