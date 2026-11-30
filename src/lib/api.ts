/**
 * Connection to the Mountain Planet backend (see /backend).
 * Set VITE_API_URL (e.g. https://api.mountainplanetnepal.com) to turn it on. Without it the site
 * works exactly as before: enquiries go out by WhatsApp / email only and stories stay in the browser.
 */
export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');
export const apiEnabled = API_URL !== '';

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
      keepalive: true,
    }).catch(() => { /* offline or API down: the customer still has WhatsApp / email */ });
  } catch { /* ignore */ }
}
