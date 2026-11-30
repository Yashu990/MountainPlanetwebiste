import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { CONTACT, tours } from '../data/tours';
import { WHATSAPP_NUMBER } from '../data/services';
import { WhatsAppIcon } from './BookingWidget';
import { recordEnquiry } from '../lib/api';

const INTERESTS = ['Holiday package', 'Trekking', 'Hotels & resorts', 'Homestay', 'Car rental', 'Flights', 'Cultural tour', 'Janakpur & Mithila', 'Something else'];
const field = 'mt-1.5 h-12 w-full rounded-2xl border bg-white px-4 text-[15px] font-normal text-ink outline-none transition focus:ring-4';
const ok = 'border-line hover:border-forest/40 focus:border-forest focus:ring-forest/10';
const bad = 'border-red-400 focus:ring-red-100';

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export interface EnquiryValues { name: string; email: string; phone: string; country: string; interests: string[]; trips: string[]; date: string; travellers: string; budget: string; message: string }

/**
 * Customer enquiry form. There is no server: the details are turned into a WhatsApp message or an email
 * that the customer sends themselves, so the confirmation says exactly that.
 */
export default function EnquiryForm({ initialMessage = '', initialTrips = [] as string[], showTrips = false, compact = false }: { initialMessage?: string; initialTrips?: string[]; showTrips?: boolean; compact?: boolean }) {
  const [f, setF] = useState<EnquiryValues>({ name: '', email: '', phone: '', country: '', interests: [], trips: initialTrips, date: '', travellers: '2', budget: 'Not sure', message: initialMessage });
  const [errors, setErrors] = useState<Partial<Record<keyof EnquiryValues, string>>>({});
  const [sent, setSent] = useState<null | 'WhatsApp' | 'email'>(null);

  const upd = (k: keyof EnquiryValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const val = e.target.value;
    setF((prev) => ({ ...prev, [k]: val }));
    setErrors((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
  };
  const toggle = (k: 'interests' | 'trips', val: string) => setF((prev) => ({ ...prev, [k]: prev[k].includes(val) ? prev[k].filter((x) => x !== val) : [...prev[k], val] }));

  const validate = () => {
    const e: typeof errors = {};
    if (!f.name.trim()) e.name = 'Please enter your name.';
    if (!f.email.trim() && !f.phone.trim()) e.email = 'Please add an email address or a phone number so we can reply.';
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Please enter a valid email address.';
    if (f.phone.trim() && !/^[+\d][\d\s()-]{6,}$/.test(f.phone.trim())) e.phone = 'Please enter a valid phone number.';
    if (f.date && f.date < todayIso()) e.date = 'Please choose today or a later date.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const body = () => {
    const trips = f.trips.map((s) => tours.find((t) => t.slug === s)?.title).filter(Boolean).join(', ');
    return [
      'Hello Mountain Planet Nepal, I would like to plan a trip.',
      '',
      `Name: ${f.name.trim()}`,
      f.email.trim() && `Email: ${f.email.trim()}`,
      f.phone.trim() && `Phone: ${f.phone.trim()}`,
      f.country.trim() && `Country: ${f.country.trim()}`,
      f.interests.length > 0 && `Interested in: ${f.interests.join(', ')}`,
      trips && `Journeys: ${trips}`,
      f.date && `Preferred start date: ${new Date(`${f.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      `Travellers: ${f.travellers}`,
      `Budget per person: ${f.budget}`,
      f.message.trim() && `\n${f.message.trim()}`,
    ].filter(Boolean).join('\n');
  };
  const subject = () => `Trip enquiry from ${f.name.trim() || 'a traveller'}${f.interests[0] ? ` – ${f.interests[0]}` : ''}`;
  const wa = () => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(body())}`;
  const mail = () => `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(body())}`;

  /** Save a copy in the backend (when configured) so the team sees every enquiry in the admin panel. */
  const record = (via: 'WhatsApp' | 'email') => recordEnquiry({
    service: 'trip-plan',
    name: f.name.trim(),
    email: f.email.trim() || undefined,
    phone: f.phone.trim() || undefined,
    country: f.country.trim() || undefined,
    message: f.message.trim() || undefined,
    details: {
      ...(f.interests.length ? { Interests: f.interests } : {}),
      ...(f.trips.length ? { Journeys: f.trips.map((s) => tours.find((t) => t.slug === s)?.title ?? s) } : {}),
      ...(f.date ? { 'Start date': f.date } : {}),
      Travellers: f.travellers,
      Budget: f.budget,
    },
    channel: via === 'WhatsApp' ? 'whatsapp' : 'email',
  });

  const send = (via: 'WhatsApp' | 'email') => (e: React.MouseEvent) => {
    if (!validate()) { e.preventDefault(); return; }
    record(via);
    setSent(via);
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sent ? (
        <motion.div key="done" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center rounded-[28px] bg-white px-6 py-12 text-center shadow-card ring-1 ring-line sm:px-10">
          <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="grid h-20 w-20 place-items-center rounded-full bg-sage text-forest">
            <CheckCircle2 className="h-11 w-11" />
          </motion.span>
          <h3 className="mt-6 font-display text-3xl text-ink">Dhanyabad, {f.name.trim().split(' ')[0]}!</h3>
          <p className="mt-3 max-w-md leading-relaxed text-ink-soft">
            Your enquiry is ready in {sent === 'WhatsApp' ? 'WhatsApp' : 'your email app'}. <b className="text-ink">Press send there</b> and our Kathmandu team will reply with a free, tailor-made plan. Nothing is booked until you confirm.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {sent === 'WhatsApp'
              ? <a href={mail()} onClick={() => setSent('email')} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep"><Mail className="h-4 w-4 text-accent" /> Send by email instead</a>
              : <a href={wa()} target="_blank" rel="noreferrer" onClick={() => setSent('WhatsApp')} className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-5 py-3 text-sm font-semibold text-[#073B1C]"><WhatsAppIcon className="h-4 w-4" /> Send on WhatsApp instead</a>}
            <button type="button" onClick={() => setSent(null)} className="rounded-full px-5 py-3 text-sm font-semibold text-muted hover:text-ink">Edit my enquiry</button>
          </div>
        </motion.div>
      ) : (
        <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} noValidate onSubmit={(e) => { e.preventDefault(); if (validate()) { record('WhatsApp'); window.open(wa(), '_blank', 'noopener'); setSent('WhatsApp'); } }}
          className={`rounded-[28px] bg-white shadow-card ring-1 ring-line ${compact ? 'p-5 sm:p-7' : 'p-5 sm:p-8'}`} aria-label="Trip enquiry form">
          <fieldset>
            <legend className="text-sm font-semibold text-ink">What are you interested in?</legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {INTERESTS.map((x) => (
                <button key={x} type="button" aria-pressed={f.interests.includes(x)} onClick={() => toggle('interests', x)}
                  className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition ${f.interests.includes(x) ? 'bg-forest-deep text-white' : 'bg-canvas text-ink-soft ring-1 ring-line hover:text-forest-deep hover:ring-forest/40'}`}>{x}</button>
              ))}
            </div>
          </fieldset>

          {showTrips && (
            <fieldset className="mt-6">
              <legend className="text-sm font-semibold text-ink">Any journeys you like? <span className="font-normal text-muted">(optional)</span></legend>
              <div className="no-scrollbar mt-2.5 flex max-h-44 flex-wrap gap-2 overflow-y-auto">
                {tours.map((t) => (
                  <button type="button" key={t.slug} aria-pressed={f.trips.includes(t.slug)} onClick={() => toggle('trips', t.slug)}
                    className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-[13px] font-semibold transition ${f.trips.includes(t.slug) ? 'bg-forest-deep text-white' : 'bg-chip text-ink-soft hover:bg-line'}`}>
                    <img src={t.img} alt="" className="h-7 w-7 rounded-full object-cover" loading="lazy" /> {t.title}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">Full name <span className="text-red-600">*</span>
              <input value={f.name} onChange={upd('name')} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} className={`${field} ${errors.name ? bad : ok}`} />
              {errors.name && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.name}</span>}
            </label>
            <label className="block text-sm font-semibold text-ink">Country <span className="font-normal text-muted">(optional)</span>
              <input value={f.country} onChange={upd('country')} autoComplete="country-name" maxLength={60} className={`${field} ${ok}`} />
            </label>
            <label className="block text-sm font-semibold text-ink">Email
              <input type="email" value={f.email} onChange={upd('email')} autoComplete="email" maxLength={120} aria-invalid={!!errors.email} className={`${field} ${errors.email ? bad : ok}`} />
              {errors.email && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.email}</span>}
            </label>
            <label className="block text-sm font-semibold text-ink">Phone / WhatsApp
              <input type="tel" value={f.phone} onChange={upd('phone')} autoComplete="tel" maxLength={30} aria-invalid={!!errors.phone} className={`${field} ${errors.phone ? bad : ok}`} />
              {errors.phone && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.phone}</span>}
            </label>
            <label className="block text-sm font-semibold text-ink">Preferred start date
              <input type="date" min={todayIso()} value={f.date} onChange={upd('date')} aria-invalid={!!errors.date} className={`${field} ${errors.date ? bad : ok}`} />
              {errors.date && <span className="mt-1 block text-xs font-semibold text-red-700">{errors.date}</span>}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-semibold text-ink">Travellers
                <select value={f.travellers} onChange={upd('travellers')} className={`${field} ${ok}`}>
                  {['1', '2', '3–4', '5–8', '9+'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold text-ink">Budget / person
                <select value={f.budget} onChange={upd('budget')} className={`${field} ${ok}`}>
                  {['Not sure', 'Under $500', '$500 – $1,000', '$1,000 – $2,000', '$2,000 – $3,500', '$3,500+'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </label>
            </div>
          </div>
          <label className="mt-4 block text-sm font-semibold text-ink">Tell us about your trip
            <textarea value={f.message} onChange={upd('message')} rows={compact ? 3 : 4} maxLength={1500} placeholder="Dates, pace, interests, hotel preferences, special requests…" className={`${field} ${ok} h-auto py-3`} />
          </label>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <a href={wa()} target="_blank" rel="noreferrer" onClick={send('WhatsApp')} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-whatsapp px-6 py-3.5 font-semibold text-[#073B1C] transition hover:-translate-y-0.5 hover:brightness-95">
              <WhatsAppIcon className="h-5 w-5" /> Send on WhatsApp
            </a>
            <a href={mail()} onClick={send('email')} className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-forest-deep px-6 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-forest">
              <Send className="h-4 w-4" /> Send by email
            </a>
            <p className="text-xs leading-relaxed text-muted sm:ml-2 sm:max-w-[220px]">Free and with no obligation. Your details go only to Mountain Planet Nepal.</p>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
