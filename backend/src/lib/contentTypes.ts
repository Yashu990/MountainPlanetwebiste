import { z } from 'zod';

/**
 * Editable content types. Each mirrors a data file in the website (src/data/*.ts) so the frontend
 * can read the same shape from the API. Unknown extra fields are kept (passthrough) so the website
 * can grow without backend changes; the listed fields are required and checked.
 */
const text = (max = 2000) => z.string().trim().min(1).max(max);
const opt = (max = 2000) => z.string().trim().max(max).optional();
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');

export const CONTENT_TYPES = {
  tours: {
    label: 'Tours & packages',
    schema: z.object({
      slug: text(120), title: text(200), region: text(120), category: text(40), days: z.number().int().positive(), price: z.number().nonnegative(),
      difficulty: text(30), maxAlt: z.number().int().nonnegative(), season: text(120), img: text(300), summary: text(),
      rating: z.number().min(0).max(5).optional(), reviews: z.number().int().nonnegative().optional(), groupSize: opt(40),
      tags: z.array(z.string()).default([]), highlights: z.array(z.string()).default([]), includes: z.array(z.string()).default([]),
      itinerary: z.array(z.object({ day: z.string(), title: z.string() })).default([]),
    }).passthrough(),
    slugOf: (d: { slug: string }) => d.slug,
  },
  hotels: {
    label: 'Hotels',
    schema: z.object({ name: text(160), stars: z.union([z.literal(3), z.literal(4), z.literal(5)]), city: text(60), area: text(120), note: text(300), img: opt(300), photo: opt(120) }).passthrough(),
    slugOf: (d: { name: string }) => slugify(d.name),
  },
  'hotel-cities': {
    label: 'Hotel cities',
    schema: z.object({ name: text(60), img: text(300), line: text(200) }).passthrough(),
    slugOf: (d: { name: string }) => slugify(d.name),
  },
  places: {
    label: 'Temples, heritage & places',
    schema: z.object({ slug: text(120), name: text(160), kind: text(40), area: text(60), where: text(120), text: text(600), best: opt(80), fallback: opt(300) }).passthrough(),
    slugOf: (d: { slug: string }) => d.slug,
  },
  festivals: {
    label: 'Festivals',
    schema: z.object({ slug: text(120), name: text(120), when: text(80), where: text(160), text: text(600) }).passthrough(),
    slugOf: (d: { slug: string }) => d.slug,
  },
  'homestay-villages': {
    label: 'Homestay villages',
    schema: z.object({ slug: text(120), name: text(120), people: text(80), where: text(120), text: text(600) }).passthrough(),
    slugOf: (d: { slug: string }) => d.slug,
  },
  'flight-routes': {
    label: 'Flight routes',
    schema: z.object({ from: text(60), fromCode: z.string().length(3), to: text(60), toCode: z.string().length(3), note: text(400), kind: z.enum(['domestic', 'international']).optional() }).passthrough(),
    slugOf: (d: { fromCode: string; toCode: string }) => `${d.fromCode}-${d.toCode}`.toLowerCase(),
  },
  destinations: {
    label: 'Destinations',
    schema: z.object({ name: text(80), area: text(30), img: text(300), fact: text(600), best: text(80), q: text(60), alt: opt(30), tagline: opt(200) }).passthrough(),
    slugOf: (d: { name: string }) => slugify(d.name),
  },
  promotions: {
    label: 'Offers & highlights',
    schema: z.object({ id: text(60), eyebrow: text(60), title: text(120), text: text(400), cta: text(60), to: text(300), img: opt(300), tone: text(20), active: z.boolean(), endsOn: opt(10) }).passthrough(),
    slugOf: (d: { id: string }) => d.id,
  },
  guides: {
    label: 'Travel guides',
    schema: z.object({ slug: text(120), title: text(200), kicker: text(60), img: text(300), minutes: z.number().int().positive(), intro: text(), sections: z.array(z.object({ h: z.string(), p: z.string() })) }).passthrough(),
    slugOf: (d: { slug: string }) => d.slug,
  },
  faqs: {
    label: 'FAQs',
    schema: z.object({ page: text(40), q: text(300), a: text(3000) }).passthrough(),
    slugOf: (d: { page: string; q: string }) => `${d.page}-${slugify(d.q).slice(0, 80)}`,
  },
} as const;

export type ContentType = keyof typeof CONTENT_TYPES;
export const isContentType = (t: string): t is ContentType => Object.prototype.hasOwnProperty.call(CONTENT_TYPES, t);

/** Validate an item for a type and work out its slug. */
export function validateContent(type: ContentType, data: unknown): { slug: string; data: Record<string, unknown> } {
  const def = CONTENT_TYPES[type];
  const parsed = def.schema.parse(data) as Record<string, unknown>;
  const slug = (def.slugOf as (d: unknown) => string)(parsed);
  if (!slug) throw new Error('Could not work out a slug for this item.');
  return { slug, data: parsed };
}
