import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Plane, BedDouble, House, Luggage, Car, Mountain, MapPin, CalendarDays, Users, Search, Clock, Info, Mail, X, ArrowRight, CircleAlert, DoorOpen, Compass, Pencil, ArrowLeftRight, CheckCircle2, Loader2, PlaneTakeoff, Route } from 'lucide-react';
import { WHATSAPP_NUMBER, FLIGHT_ROUTES, STAY_CATEGORIES, HOMESTAY_REGIONS, VEHICLES, ROAD_ROUTES, type ServiceId } from '../data/services';
import { tours, CONTACT, type Tour, type Category } from '../data/tours';
import { destinations, slug } from '../data/destinations';

/* ------------------------------------------------------------------ form definition */

type Base = { key: string; label: string; icon: typeof MapPin; required?: boolean };
type Field =
  | (Base & { type: 'text'; placeholder: string; list?: string })
  | (Base & { type: 'date'; after?: string })
  | (Base & { type: 'select'; options: string[] });

interface Tab {
  id: ServiceId;
  label: string;
  short: string;
  icon: typeof MapPin;
  submit: string;
  /** 'discover' shows real results from the site's tours; 'enquiry' turns the search into a request. */
  mode: 'discover' | 'enquiry';
  hint: string;
  fields: Field[];
}

const travellers = ['1 traveller', '2 travellers', '3 travellers', '4 travellers', '5–8 travellers', '9+ travellers'];
const guests = ['1 adult', '2 adults', '2 adults + 1 child', '2 adults + 2 children', '3 adults', '4 adults', '5+ guests'];
const VEHICLE_OPTIONS = ['Any vehicle', 'Private car', 'SUV', 'Jeep (4×4)', 'Tourist van', 'Tourist bus', 'Airport transfer'];
const VEHICLE_IDS: Record<string, string> = { 'Private car': 'car', SUV: 'suv', 'Jeep (4×4)': 'jeep', 'Tourist van': 'van', 'Tourist bus': 'bus', 'Airport transfer': 'airport' };

const ACTIVITIES: { label: string; cats: Category[] }[] = [
  { label: 'Any activity', cats: [] },
  { label: 'Trekking', cats: ['Trekking'] },
  { label: 'Peak climbing', cats: ['Peak Climbing'] },
  { label: 'Cultural tour & sightseeing', cats: ['Culture'] },
  { label: 'Wildlife safari', cats: ['Wildlife'] },
  { label: 'Adventure (paragliding, rafting)', cats: ['Adventure'] },
  { label: 'Helicopter tour', cats: ['Heli Tours'] },
];

const DURATIONS: { label: string; f: (d: number) => boolean; param?: string }[] = [
  { label: 'Any length', f: () => true },
  { label: '1–5 days', f: (d) => d <= 5, param: 'short' },
  { label: '6–12 days', f: (d) => d >= 6 && d <= 12, param: 'mid' },
  { label: '13+ days', f: (d) => d >= 13, param: 'long' },
];

const TABS: Tab[] = [
  {
    id: 'flights', label: 'Flights', short: 'Flights', icon: Plane, submit: 'Search flights', mode: 'enquiry',
    hint: 'Domestic and international flight requests. We check schedules and fares with airlines and reply to you.',
    fields: [
      { key: 'From', label: 'From', type: 'text', placeholder: 'Kathmandu', icon: PlaneTakeoff, required: true, list: 'mp-airports' },
      { key: 'To', label: 'To', type: 'text', placeholder: 'Lukla, Pokhara, Jomsom…', icon: MapPin, required: true, list: 'mp-airports' },
      { key: 'Departure', label: 'Departure', type: 'date', icon: CalendarDays, required: true },
      { key: 'Return', label: 'Return (optional)', type: 'date', icon: CalendarDays, after: 'Departure' },
      { key: 'Travellers', label: 'Travellers', type: 'select', options: travellers, icon: Users },
    ],
  },
  {
    id: 'hotels', label: 'Hotels', short: 'Hotels', icon: BedDouble, submit: 'Search hotels', mode: 'enquiry',
    hint: 'Tell us where and when. Our team sends hand-picked hotels with current prices.',
    fields: [
      { key: 'Destination', label: 'Destination', type: 'text', placeholder: 'Kathmandu, Pokhara, Chitwan…', icon: MapPin, required: true, list: 'mp-places' },
      { key: 'Check-in', label: 'Check-in', type: 'date', icon: CalendarDays, required: true },
      { key: 'Check-out', label: 'Check-out', type: 'date', icon: CalendarDays, required: true, after: 'Check-in' },
      { key: 'Guests', label: 'Guests', type: 'select', options: guests, icon: Users },
      { key: 'Rooms', label: 'Rooms', type: 'select', options: ['1 room', '2 rooms', '3 rooms', '4 rooms', '5+ rooms'], icon: DoorOpen },
    ],
  },
  {
    id: 'homestays', label: 'Homestays', short: 'Homestays', icon: House, submit: 'Find homestays', mode: 'enquiry',
    hint: 'Stay with a local family. We match you with a homestay that suits your route and dates.',
    fields: [
      { key: 'Location', label: 'Location', type: 'text', placeholder: 'Ghandruk, Bandipur, Chitwan…', icon: MapPin, required: true, list: 'mp-places' },
      { key: 'Check-in', label: 'Check-in', type: 'date', icon: CalendarDays, required: true },
      { key: 'Check-out', label: 'Check-out', type: 'date', icon: CalendarDays, required: true, after: 'Check-in' },
      { key: 'Guests', label: 'Guests', type: 'select', options: guests, icon: Users },
    ],
  },
  {
    id: 'packages', label: 'Holiday Packages', short: 'Packages', icon: Luggage, submit: 'Search packages', mode: 'discover',
    hint: 'Search our published holiday packages.',
    fields: [
      { key: 'Destination', label: 'Destination', type: 'text', placeholder: 'Everest, Annapurna, Pokhara…', icon: MapPin, list: 'mp-places' },
      { key: 'Travel date', label: 'Travel date', type: 'date', icon: CalendarDays },
      { key: 'Travellers', label: 'Travellers', type: 'select', options: travellers, icon: Users },
      { key: 'Duration', label: 'Duration', type: 'select', options: DURATIONS.map((d) => d.label), icon: Clock },
    ],
  },
  {
    id: 'cars', label: 'Car Rentals', short: 'Cars', icon: Car, submit: 'Find a vehicle', mode: 'enquiry',
    hint: 'Every vehicle comes with a driver. We confirm the right vehicle, availability and price.',
    fields: [
      { key: 'Pickup location', label: 'Pickup', type: 'text', placeholder: 'Kathmandu airport, Thamel…', icon: MapPin, required: true, list: 'mp-places' },
      { key: 'Drop-off location', label: 'Drop-off', type: 'text', placeholder: 'Pokhara, Chitwan, same place…', icon: MapPin, list: 'mp-places' },
      { key: 'Pickup date', label: 'Pickup date', type: 'date', icon: CalendarDays, required: true },
      { key: 'Return date', label: 'Return date', type: 'date', icon: CalendarDays, after: 'Pickup date' },
      { key: 'Vehicle type', label: 'Vehicle', type: 'select', options: VEHICLE_OPTIONS, icon: Car },
    ],
  },
  {
    id: 'tours', label: 'Tours & Activities', short: 'Activities', icon: Mountain, submit: 'Search activities', mode: 'discover',
    hint: 'Search our published tours and activities.',
    fields: [
      { key: 'Destination', label: 'Destination', type: 'text', placeholder: 'Pokhara, Chitwan, Everest…', icon: MapPin, list: 'mp-places' },
      { key: 'Activity type', label: 'Activity', type: 'select', options: ACTIVITIES.map((a) => a.label), icon: Compass },
      { key: 'Travel date', label: 'Travel date', type: 'date', icon: CalendarDays },
      { key: 'Travellers', label: 'Travellers', type: 'select', options: travellers, icon: Users },
    ],
  },
];

const PLACES = ['Kathmandu', 'Pokhara', 'Chitwan', 'Everest', 'Annapurna', 'Langtang', 'Mustang', 'Janakpur', 'Lumbini', 'Bhaktapur', 'Nagarkot', 'Bandipur', 'Ghandruk', 'Lukla'];
const AIRPORTS = ['Kathmandu', 'Pokhara', 'Lukla', 'Jomsom', 'Bharatpur (Chitwan)', 'Bhairahawa (Lumbini)', 'Janakpur', 'Biratnagar', 'Nepalgunj'];

/* ------------------------------------------------------------------ helpers */

const today = () => {
  const d = new Date(); // the visitor's local date, not UTC
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const niceDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').trim();
const fuzzy = (a: string, b: string) => { const x = norm(a), y = norm(b); return x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x)); };

function matchTours(text: string, cats: Category[], dur: (d: number) => boolean): Tour[] {
  const words = text.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 1);
  return tours.filter((t) => {
    if (cats.length && !cats.includes(t.category)) return false;
    if (!dur(t.days)) return false;
    if (!words.length) return true;
    const hay = `${t.title} ${t.region} ${t.tags.join(' ')} ${t.summary}`.toLowerCase();
    return words.some((w) => hay.includes(w));
  });
}

const findDestination = (text: string) => destinations.find((d) => fuzzy(text, d.name) || (d.name === 'Upper Mustang' && fuzzy(text, 'Mustang')));

/* ------------------------------------------------------------------ component */

const fieldCls = (bad: boolean) =>
  `peer h-[52px] w-full rounded-2xl border bg-white pl-10 pr-2.5 text-[15px] font-medium lg:text-[14px] text-ink outline-none transition placeholder:font-normal placeholder:text-muted/80 focus:ring-4 ${bad ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-line hover:border-forest/40 focus:border-forest focus:ring-forest/10'}`;
const inputCls = (bad = false) => `mt-1.5 h-12 w-full rounded-2xl border bg-white px-4 font-normal outline-none transition focus:ring-4 ${bad ? 'border-red-400 focus:ring-red-100' : 'border-line focus:border-forest focus:ring-forest/10'}`;

type Phase = 'form' | 'searching' | 'results' | 'request';

export default function BookingWidget({ initial = 'packages', overlap = true, prefill, title }: { initial?: ServiceId; overlap?: boolean; prefill?: Record<string, string>; title?: string }) {
  const [tab, setTab] = useState<ServiceId>(initial);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(prefill ?? {}).map(([k, val]) => [`${initial}:${k}`, val])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>('form');
  const [contact, setContact] = useState({ name: '', reach: '', notes: '' });
  const [contactError, setContactError] = useState<{ name?: string; reach?: string }>({});
  const [sent, setSent] = useState<null | 'WhatsApp' | 'email'>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const t = TABS.find((x) => x.id === tab)!;

  const v = (k: string) => values[`${tab}:${k}`] ?? '';
  const set = (k: string, val: string) => {
    setValues((s) => ({ ...s, [`${tab}:${k}`]: val }));
    if (errors[k]) setErrors((e) => { const n = { ...e }; delete n[k]; return n; });
  };
  const selectVal = (f: Field) => (f.type === 'select' ? v(f.key) || f.options[0] : v(f.key));

  const switchTab = (id: ServiceId) => { setTab(id); setErrors({}); setPhase('form'); setContactError({}); setSent(null); };

  const validate = () => {
    const e: Record<string, string> = {};
    const now = today();
    for (const f of t.fields) {
      const val = v(f.key).trim();
      if (f.required && !val) {
        const special: Record<string, string> = { From: 'Please enter where you are flying from.', To: 'Please enter where you are flying to.', 'Pickup location': 'Please enter a pickup location.' };
        e[f.key] = special[f.key] ?? (f.type === 'date' ? `Please choose a ${f.label.toLowerCase().replace(/ date$/, '')} date.` : `Please enter a ${f.label.toLowerCase()}.`);
      }
      if (f.type === 'date' && val) {
        if (val < now) e[f.key] = 'Please choose today or a later date.';
        else if (f.key === 'Check-out' && v('Check-in') && val <= v('Check-in')) e[f.key] = 'Check-out must be after check-in.';
        else if (f.after && v(f.after) && val < v(f.after)) e[f.key] = `Must be on or after the ${f.after.toLowerCase()}.`;
      }
    }
    if (tab === 'flights' && v('From').trim() && norm(v('From')) === norm(v('To'))) e.To = 'Departure and arrival must be different.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) { setPhase('form'); return; }
    setSent(null);
    setPhase('searching');
  };

  // Short, honest "searching" state while we filter the site's own data, then reveal results.
  useEffect(() => {
    if (phase !== 'searching') return;
    const id = window.setTimeout(() => {
      setPhase(t.mode === 'discover' ? 'results' : 'request');
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    }, 450);
    return () => window.clearTimeout(id);
  }, [phase, t.mode]);

  // Real results from the site's own tours (Holiday Packages / Tours & Activities)
  const results = useMemo(() => {
    if (t.mode !== 'discover') return [];
    const text = v('Destination');
    const cats = tab === 'tours' ? ACTIVITIES.find((a) => a.label === selectVal(t.fields[1]))?.cats ?? [] : [];
    const dur = tab === 'packages' ? DURATIONS.find((d) => d.label === v('Duration'))?.f ?? (() => true) : () => true;
    return matchTours(text, cats, dur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, values, phase]);

  const exploreLink = () => {
    const p = new URLSearchParams();
    if (v('Destination').trim()) p.set('q', v('Destination').trim());
    const d = DURATIONS.find((x) => x.label === v('Duration'));
    if (tab === 'packages' && d?.param) p.set('dur', d.param);
    const a = ACTIVITIES.find((x) => x.label === v('Activity type'));
    if (tab === 'tours' && a?.cats.length === 1) p.set('cat', a.cats[0]);
    return `/explore${p.toString() ? `?${p}` : ''}`;
  };

  // The customer's search, kept exactly as entered, for the request message
  const summary = t.fields
    .map((f) => [f.label.replace(' (optional)', ''), f.type === 'date' && v(f.key) ? niceDate(v(f.key)) : selectVal(f)] as const)
    .filter(([, val]) => val && val.trim());

  const buildMessage = () => {
    const lines = [
      `Hello Mountain Planet Nepal, I would like to request: ${t.label}.`,
      '',
      ...summary.map(([k, val]) => `${k}: ${val}`),
      '',
      `Name: ${contact.name.trim()}`,
      ...(contact.reach.trim() ? [`Contact: ${contact.reach.trim()}`] : []),
      ...(contact.notes.trim() ? [`Notes: ${contact.notes.trim()}`] : []),
    ];
    return lines.join('\n');
  };
  const waHref = () => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage())}`;
  const mailHref = () => `mailto:${CONTACT.email}?subject=${encodeURIComponent(`${t.label} request – ${summary[0]?.[1] ?? 'Nepal'}`)}&body=${encodeURIComponent(buildMessage())}`;
  const guardSend = (via: 'WhatsApp' | 'email') => (e: React.MouseEvent) => {
    const errs: { name?: string; reach?: string } = {};
    if (!contact.name.trim()) errs.name = 'Please add your name so our team knows who to reply to.';
    const r = contact.reach.trim();
    if (r && !(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r) || /^[+\d][\d\s()-]{6,}$/.test(r))) errs.reach = 'Please enter a valid email address or phone number.';
    if (errs.name || errs.reach) { e.preventDefault(); setContactError(errs); return; }
    setSent(via);
  };

  const errorList = Object.values(errors);
  const swapFlight = () => { const a = v('From'), b = v('To'); setValues((s) => ({ ...s, 'flights:From': b, 'flights:To': a })); };

  return (
    <section aria-label={title ?? 'Search and enquire'} className={`relative z-20 mx-auto max-w-[1220px] px-3 sm:px-6 ${overlap ? '-mt-24 sm:-mt-32' : 'mt-10'}`}>
      <datalist id="mp-places">{PLACES.map((p) => <option key={p} value={p} />)}</datalist>
      <datalist id="mp-airports">{AIRPORTS.map((p) => <option key={p} value={p} />)}</datalist>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6 }} className="overflow-hidden rounded-[30px] bg-white shadow-float ring-1 ring-line">
        {/* tabs */}
        <div role="tablist" aria-label="What would you like to plan?" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line bg-canvas/70 px-2 pt-2 sm:grid sm:grid-cols-6 sm:gap-0 sm:px-3 sm:pt-3">
          {TABS.map(({ id, label, short, icon: Icon }) => {
            const on = tab === id;
            return (
              <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={on} aria-controls="booking-panel" onClick={() => switchTab(id)}
                className={`relative flex shrink-0 items-center gap-2 rounded-t-2xl px-4 py-3 text-sm font-semibold transition sm:flex-col sm:gap-1.5 sm:px-2 sm:py-3.5 ${on ? 'bg-white text-forest-deep' : 'text-ink-soft hover:bg-white/60 hover:text-ink'}`}>
                <span className={`grid h-9 w-9 place-items-center rounded-xl transition ${on ? 'bg-forest-deep text-white shadow-[0_8px_18px_-8px_rgba(44,107,72,.8)]' : 'bg-white text-forest ring-1 ring-line'}`}><Icon className="h-[18px] w-[18px]" /></span>
                <span className="whitespace-nowrap"><span className="lg:hidden">{short}</span><span className="hidden lg:inline">{label}</span></span>
                {on && <motion.span layoutId="tab-line" className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-forest" />}
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6">
          <form id="booking-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} noValidate onSubmit={submit}
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[var(--tpl)] lg:gap-3"
            style={{ ['--tpl' as string]: `${t.fields.map((f) => (f.type === 'text' ? 'minmax(0,1.45fr)' : f.type === 'date' ? 'minmax(0,1.15fr)' : 'minmax(0,1fr)')).join(' ')} auto` }}>
            {t.fields.map((f) => {
              const Icon = f.icon;
              const err = errors[f.key];
              const id = `bw-${tab}-${f.key.replace(/\W+/g, '-')}`;
              // Text fields take a full row on phones; if the short fields don't pair up, the last one does too.
              const halves = t.fields.filter((x) => x.type !== 'text');
              const wide = f.type === 'text' || (halves.length % 2 === 1 && halves[halves.length - 1] === f);
              return (
                <div key={id} className={`relative min-w-0 ${wide ? 'col-span-2 lg:col-span-1' : ''}`}>
                  <label htmlFor={id} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                    {f.label}{f.required && <span className="text-red-600" aria-hidden> *</span>}
                  </label>
                  <div className="relative">
                    <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-forest" aria-hidden />
                    {f.type === 'text' && (
                      <input id={id} value={v(f.key)} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} list={f.list} autoComplete="off" maxLength={80}
                        required={f.required} aria-invalid={!!err} aria-describedby={err ? `${id}-err` : undefined} className={fieldCls(!!err)} />
                    )}
                    {f.type === 'date' && (
                      <input id={id} type="date" value={v(f.key)} min={(f.after && v(f.after)) || today()} onChange={(e) => set(f.key, e.target.value)}
                        required={f.required} aria-invalid={!!err} aria-describedby={err ? `${id}-err` : undefined} className={fieldCls(!!err)} />
                    )}
                    {f.type === 'select' && (
                      <select id={id} value={selectVal(f)} onChange={(e) => set(f.key, e.target.value)} className={fieldCls(false)}>
                        {f.options.map((o) => <option key={o}>{o}</option>)}
                      </select>
                    )}
                  </div>
                  {tab === 'flights' && f.key === 'From' && (
                    <button type="button" onClick={swapFlight} aria-label="Swap departure and arrival" className="absolute -bottom-[18px] right-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white text-forest-deep shadow-card ring-1 ring-line transition hover:rotate-180 hover:text-forest lg:-right-[22px] lg:bottom-[8px] lg:rotate-0">
                      <ArrowLeftRight className="h-4 w-4 rotate-90 lg:rotate-0" />
                    </button>
                  )}
                  {err && <p id={`${id}-err`} className="mt-1.5 text-xs font-semibold text-red-700">{err}</p>}
                </div>
              );
            })}
            <button type="submit" disabled={phase === 'searching'} className="col-span-2 flex h-[52px] items-center justify-center gap-2 self-start whitespace-nowrap rounded-2xl bg-forest-deep px-6 font-semibold text-white shadow-[0_14px_26px_-14px_rgba(44,107,72,.8)] transition hover:bg-forest active:scale-[.98] disabled:opacity-80 lg:col-span-1 lg:mt-[25px]">
              {phase === 'searching' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />} {phase === 'searching' ? 'Searching…' : t.submit}
            </button>
          </form>

          <div aria-live="polite">
            {errorList.length > 0 && (
              <p className="mt-4 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> Please fix {errorList.length === 1 ? 'the highlighted field' : `the ${errorList.length} highlighted fields`} to continue.
              </p>
            )}
          </div>

          <div ref={resultsRef} aria-live="polite" className="scroll-mt-28">
            {/* ---------------- searching */}
            {phase === 'searching' && (
              <div className="mt-5 grid gap-3 sm:grid-cols-3" aria-label="Searching">
                {[0, 1, 2].map((k) => <div key={k} className="shimmer h-[76px] rounded-2xl" />)}
                <span className="sr-only">Searching…</span>
              </div>
            )}

            {/* ---------------- results (real tours) */}
            {phase === 'results' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-[22px] bg-canvas p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-ink">
                    {results.length > 0 ? `${results.length} ${tab === 'tours' ? (results.length === 1 ? 'tour or activity' : 'tours & activities') : results.length === 1 ? 'holiday package' : 'holiday packages'} found` : 'No exact match yet'}
                    {v('Destination').trim() && <span className="font-normal text-muted"> for “{v('Destination').trim()}”</span>}
                  </p>
                  <button type="button" onClick={() => setPhase('form')} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold text-muted hover:text-ink"><X className="h-4 w-4" /> Close</button>
                </div>
                {results.length > 0 ? (
                  <>
                    <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {results.slice(0, 6).map((r) => (
                        <li key={r.slug}>
                          <Link to={`/tour/${r.slug}`} className="group flex items-center gap-3 rounded-2xl bg-white p-2 pr-3 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card hover:ring-forest/40">
                            <img src={r.img} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                            <span className="min-w-0">
                              <b className="block truncate text-sm text-ink group-hover:text-forest-deep">{r.title}</b>
                              <span className="block truncate text-xs text-muted">{r.region} · {r.days === 1 ? '1 day' : `${r.days} days`} · {r.difficulty}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link to={exploreLink()} className="inline-flex items-center gap-1.5 rounded-full bg-forest-deep px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest">{results.length > 6 ? `See all ${results.length} results` : 'Open in Explore'} <ArrowRight className="h-4 w-4" /></Link>
                      <button type="button" onClick={() => setPhase('request')} className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep">Ask us to tailor it for you</button>
                    </div>
                  </>
                ) : (
                  <div className="mt-2 text-sm text-ink-soft">
                    We don’t have a published {tab === 'tours' ? 'activity' : 'package'} for this search yet, but our team can create one around your dates.
                    <button type="button" onClick={() => setPhase('request')} className="ml-2 font-semibold text-forest-deep underline">Send us a request</button>
                  </div>
                )}
              </motion.div>
            )}

            {/* ---------------- request form (no live inventory) */}
            {phase === 'request' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 overflow-hidden rounded-[24px] bg-sage/70 ring-1 ring-soft-green/60">
                <RelatedOnSite tab={tab} v={v} />
                <div className="p-4 sm:p-6">
                  <AnimatePresence mode="wait" initial={false}>
                    {sent ? (
                      <motion.div key="sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-forest shadow-card"><CheckCircle2 className="h-8 w-8" /></span>
                        <div className="flex-1">
                          <p className="font-display text-2xl text-ink">Dhanyabad, {contact.name.trim().split(' ')[0]}! Your request is ready.</p>
                          <p className="mt-1 text-sm leading-relaxed text-ink-soft">We opened {sent === 'WhatsApp' ? 'WhatsApp' : 'your email app'} with your {t.label.toLowerCase()} details filled in. <b>Press send there</b> and our Kathmandu team will reply with options and prices. Nothing is booked until you confirm.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <a href={sent === 'WhatsApp' ? mailHref() : waHref()} target={sent === 'WhatsApp' ? undefined : '_blank'} rel="noreferrer" onClick={() => setSent(sent === 'WhatsApp' ? 'email' : 'WhatsApp')} className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:text-forest-deep">Send by {sent === 'WhatsApp' ? 'email' : 'WhatsApp'} instead</a>
                          <button type="button" onClick={() => { setSent(null); setPhase('form'); }} className="rounded-full px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink">New search</button>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-2xl text-ink">Send your {t.label.toLowerCase()} request</p>
                            <p className="mt-1 flex max-w-2xl items-start gap-2 text-sm text-ink-soft"><Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> We don’t show live availability or prices online. Our team checks real options and replies to you directly.</p>
                          </div>
                          <button type="button" onClick={() => setPhase('form')} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink-soft ring-1 ring-line hover:text-ink"><Pencil className="h-3.5 w-3.5" /> Edit search</button>
                        </div>
                        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Your search">
                          {summary.map(([k, val]) => (
                            <li key={k} className="rounded-full bg-white px-3 py-1.5 text-xs text-ink-soft ring-1 ring-line"><span className="font-semibold text-ink">{k}:</span> {val}</li>
                          ))}
                        </ul>
                        <div className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_1.4fr]">
                          <label className="block text-sm font-semibold text-ink">Your name <span className="text-red-600">*</span>
                            <input value={contact.name} onChange={(e) => { const val = e.target.value; setContact((c) => ({ ...c, name: val })); setContactError((c) => ({ ...c, name: undefined })); }} maxLength={80} autoComplete="name" aria-invalid={!!contactError.name}
                              className={inputCls(!!contactError.name)} placeholder="e.g. Anita Sharma" />
                          </label>
                          <label className="block text-sm font-semibold text-ink">Phone or email <span className="font-normal text-muted">(optional)</span>
                            <input value={contact.reach} onChange={(e) => { const val = e.target.value; setContact((c) => ({ ...c, reach: val })); setContactError((c) => ({ ...c, reach: undefined })); }} maxLength={120} aria-invalid={!!contactError.reach} className={inputCls(!!contactError.reach)} placeholder="So we can reply" />
                          </label>
                          <label className="block text-sm font-semibold text-ink">Anything else? <span className="font-normal text-muted">(optional)</span>
                            <input value={contact.notes} onChange={(e) => { const val = e.target.value; setContact((c) => ({ ...c, notes: val })); }} maxLength={400} className={inputCls()} placeholder="Budget, preferences, special requests…" />
                          </label>
                        </div>
                        {(contactError.name || contactError.reach) && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{contactError.name ?? contactError.reach}</p>}
                        <div className="mt-5 flex flex-wrap gap-3">
                          <a href={waHref()} onClick={guardSend('WhatsApp')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-6 py-3.5 font-semibold text-[#073B1C] transition hover:-translate-y-0.5 hover:brightness-95">
                            <WhatsAppIcon className="h-5 w-5" /> Send on WhatsApp
                          </a>
                          <a href={mailHref()} onClick={guardSend('email')} className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink ring-1 ring-line transition hover:-translate-y-0.5 hover:text-accent-deep">
                            <Mail className="h-5 w-5 text-accent" /> Send by email
                          </a>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </div>

          {phase === 'form' && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
              {t.mode === 'enquiry' ? (
                <p className="flex items-start gap-2 text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {t.hint} Nothing is booked until you confirm.</p>
              ) : (
                <>
                  <span className="mr-1 font-semibold text-muted">Popular:</span>
                  {['Everest', 'Annapurna', 'Pokhara', 'Chitwan', 'Kathmandu', 'Mustang'].map((q) => (
                    <button key={q} type="button" onClick={() => set('Destination', q)} aria-pressed={v('Destination') === q} className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${v('Destination') === q ? 'bg-forest-deep text-white' : 'bg-sage text-forest-deep hover:bg-forest-deep hover:text-white'}`}>
                      {q}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ related published content */

/** Shows what the website actually publishes for an enquiry-only search (no invented availability). */
function RelatedOnSite({ tab, v }: { tab: ServiceId; v: (k: string) => string }) {
  const chip = 'group flex min-w-0 items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card hover:ring-forest/40';
  let heading = '';
  let items: React.ReactNode[] = [];

  if (tab === 'flights') {
    const from = v('From'), to = v('To');
    const routes = FLIGHT_ROUTES.filter((r) => (fuzzy(from, r.from) && fuzzy(to, r.to)) || (fuzzy(from, r.to) && fuzzy(to, r.from)));
    const nearby = routes.length ? routes : FLIGHT_ROUTES.filter((r) => fuzzy(to, r.to) || fuzzy(to, r.from)).slice(0, 2);
    heading = routes.length ? 'About this route' : nearby.length ? 'Common routes to this destination' : '';
    items = nearby.map((r) => (
      <div key={r.from + r.to} className="flex min-w-0 items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
        <span className="rounded-lg bg-ink px-2 py-1 font-mono text-[11px] font-bold tracking-wider text-white">{r.fromCode}–{r.toCode}</span>
        <span className="min-w-0 text-xs leading-relaxed text-ink-soft"><b className="block text-sm text-ink">{r.from} → {r.to}</b>{r.note}</span>
      </div>
    ));
  }
  if (tab === 'hotels' || tab === 'homestays') {
    const place = v(tab === 'hotels' ? 'Destination' : 'Location');
    const d = findDestination(place);
    if (d) items.push(<Link key="d" to={`/destinations/${slug(d.name)}`} className={chip}><img src={d.img} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /><span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{d.name} travel guide</b><span className="text-xs text-muted">Best time: {d.best}</span></span></Link>);
    if (tab === 'hotels') {
      heading = 'Styles of stay we arrange';
      STAY_CATEGORIES.filter((c) => c.id !== 'homestays').slice(0, d ? 2 : 3).forEach((c) => items.push(
        <Link key={c.id} to={`/stays/${c.id}`} className={chip}>{c.img && <img src={c.img} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />}<span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{c.title}</b><span className="line-clamp-1 text-xs text-muted">{c.bestFor}</span></span></Link>,
      ));
    } else {
      heading = 'Homestay regions';
      const regions = HOMESTAY_REGIONS.filter((r) => fuzzy(place, r.name));
      (regions.length ? regions : HOMESTAY_REGIONS.slice(0, d ? 2 : 3)).forEach((r) => items.push(
        <Link key={r.name} to="/homestays" className={chip}><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-peach text-forest-deep"><House className="h-5 w-5" /></span><span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{r.name}</b><span className="line-clamp-1 text-xs text-muted">{r.people}</span></span></Link>,
      ));
    }
  }
  if (tab === 'cars') {
    heading = 'Vehicles & popular routes';
    const vt = VEHICLE_IDS[v('Vehicle type')];
    const veh = vt ? VEHICLES.filter((x) => x.id === vt) : [];
    veh.forEach((x) => items.push(<Link key={x.id} to="/car-rentals" className={chip}><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sky text-sky-deep"><Car className="h-5 w-5" /></span><span className="min-w-0 text-sm"><b className="block truncate text-ink group-hover:text-forest-deep">{x.title}</b><span className="line-clamp-1 text-xs text-muted">Best for: {x.bestFor}</span></span></Link>));
    const p = v('Pickup location'), dr = v('Drop-off location');
    ROAD_ROUTES.filter((r) => (fuzzy(p, r.from) || fuzzy(p, r.to)) && (!dr || fuzzy(dr, r.to) || fuzzy(dr, r.from))).slice(0, 3 - veh.length).forEach((r) => items.push(
      <div key={r.from + r.to} className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sage text-forest-deep"><Route className="h-5 w-5" /></span><span className="min-w-0 text-sm"><b className="block truncate text-ink">{r.from} → {r.to}</b><span className="line-clamp-1 text-xs text-muted">{r.good}</span></span></div>,
    ));
  }
  if (tab === 'packages' || tab === 'tours') return null;
  if (!items.length) return null;
  return (
    <div className="border-b border-soft-green/60 bg-white/60 p-4 sm:px-6">
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{heading} · from our website</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items}</div>
    </div>
  );
}

export function WhatsAppIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z" />
    </svg>
  );
}
