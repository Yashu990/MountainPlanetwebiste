import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import multer from 'multer';
import { HttpError, newId } from './http.js';

export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Keep uploads in memory first so we can check the real file type before anything touches disk. */
export const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_PHOTOS, fields: 20, fieldSize: 10_000 },
});

/** Detect JPEG / PNG / WebP from the file's first bytes (never trust the browser's MIME type). */
export function sniffImage(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
}

/** Save validated photos under <uploadDir>/stories/YYYY-MM/ with random names; returns public URLs. */
export function saveStoryPhotos(files: Express.Multer.File[], uploadDir: string, publicUrl: string): string[] {
  const month = new Date().toISOString().slice(0, 7);
  const dir = join(uploadDir, 'stories', month);
  const checked = files.map((f) => {
    const ext = sniffImage(f.buffer);
    if (!ext) throw new HttpError(400, `“${f.originalname}” is not a JPG, PNG or WebP photo.`);
    return { f, ext };
  });
  mkdirSync(dir, { recursive: true });
  return checked.map(({ f, ext }) => {
    const name = `${newId()}.${ext}`;
    writeFileSync(join(dir, name), f.buffer);
    return `${publicUrl}/uploads/stories/${month}/${name}`;
  });
}
