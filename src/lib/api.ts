/**
 * Connection to the Mountain Planet backend (see /backend).
 * VITE_API_URL turns it on:
 *   "/"                          → same domain as the website (Vercel services: /api is routed to the backend)
 *   "http://localhost:4000"      → a backend running elsewhere (local development, separate host)
 *   empty / not set              → no backend: enquiries go out by WhatsApp / email only, stories stay in the browser
 */
const RAW = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').trim();
export const apiEnabled = RAW !== '';
/** Base URL to put in front of "/api/…" ('' = same origin). */
export const API_URL = RAW === '/' ? '' : RAW.replace(/\/$/, '');

export type EnquiryService = 'flights' | 'hotels' | 'homestays' | 'packages' | 'cars' | 'tours' | 'trip-plan' | 'hotel' | 'place' | 'festival' | 'general';

export interface EnquiryPayload {
  service: EnquiryService;
  name: string;
  email?: string;
  phone?: string;
  country?: string;
  message?: string;
  details?: Record<string, string | number | boolean | string[]>;
  channel?: 'web' | 'whatsapp' | 'email';
  sourcePage?: string;
}

/** Split a "phone or email" field into the right property. */
export function contactFields(reach: string): { email?: string; phone?: string } {
  const r = reach.trim();
  if (!r) return {};
  return /@/.test(r) ? { email: r } : { phone: r };
}

/**
 * Save a copy of an enquiry in the backend. Fire-and-forget: it never blocks or breaks the
 * WhatsApp / email flow, and `keepalive` lets it finish even if the page opens WhatsApp.
 */
export function recordEnquiry(payload: EnquiryPayload): void {
  if (!apiEnabled) return;
  try {
    void fetch(`${API_URL}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourcePage: window.location.pathname, ...payload }),
      credentials: 'include',
      keepalive: true,
    }).catch(() => { /* offline or API down: the customer still has WhatsApp / email */ });
  } catch { /* ignore */ }
}
