import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LogOut, User as UserIcon, Heart, ClipboardList, KeyRound, Trash2, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, ApiError, type User } from '../lib/apiClient';
import { useStore } from '../lib/store';
import { tours } from '../data/tours';
import { TourCard } from '../components/portal';
import { wrap } from '../lib/portal';

const input = 'mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink outline-none focus:border-[#2A86D6] focus:ring-4 focus:ring-[#2A86D6]/15';
const card = 'rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6';
const msg = (e: unknown) => (e instanceof ApiError ? Object.values(e.fields)[0]?.[0] ?? e.message : 'We could not reach the server. Please try again.');

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: 'Received', cls: 'bg-[#FFF1E6] text-[#C2410C]' },
  contacted: { label: 'We contacted you', cls: 'bg-sky text-[#1A5FA8]' },
  quoted: { label: 'Quote sent', cls: 'bg-lavender text-lavender-deep' },
  booked: { label: 'Booked', cls: 'bg-sage text-forest-deep' },
  closed: { label: 'Closed', cls: 'bg-canvas text-muted' },
  spam: { label: 'Closed', cls: 'bg-canvas text-muted' },
};

interface MyEnquiry { id: string; created_at: string; service: string; status: string; details: Record<string, unknown>; message: string | null }

type Tab = 'trips' | 'enquiries' | 'profile' | 'security';

export default function Account() {
  const { enabled, user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('trips');
  useEffect(() => { document.title = 'My account · Mountain Planet Nepal'; }, []);

  if (!enabled) return <Navigate to="/" replace />;
  if (loading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-[#1A5FA8]" /></div>;
  if (!user) return <Navigate to="/login?next=/account" replace />;

  const tabs: { id: Tab; label: string; Icon: typeof Heart }[] = [
    { id: 'trips', label: 'Saved trips', Icon: Heart },
    { id: 'enquiries', label: 'My enquiries', Icon: ClipboardList },
    { id: 'profile', label: 'Profile', Icon: UserIcon },
    { id: 'security', label: 'Password & account', Icon: KeyRound },
  ];

  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <section className="bg-gradient-to-r from-[#1A5FA8] via-[#2A7FCC] to-[#45AFE6] text-white">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-7`}>
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white/20 text-[22px] font-bold" aria-hidden>{user.name.trim()[0]?.toUpperCase()}</span>
            <div>
              <h1 className="text-[24px] font-bold leading-tight">Namaste, {user.name.split(' ')[0]}</h1>
              <p className="text-[14px] text-white/85">{user.email}</p>
            </div>
          </div>
          <button type="button" onClick={async () => { await logout(); navigate('/', { replace: true }); }} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/30 hover:bg-white/25">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </section>

      <div className={`${wrap} mt-6 grid gap-6 lg:grid-cols-[230px_1fr]`}>
        <nav aria-label="Account sections" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-left text-[15px] font-semibold transition ${tab === id ? 'bg-white text-[#1A5FA8] shadow-card ring-1 ring-line' : 'text-ink-soft hover:bg-white/70'}`}>
              <Icon className="h-4.5 w-4.5" /> {label}
            </button>
          ))}
        </nav>
        <div className="min-w-0">
          {tab === 'trips' && <SavedTrips />}
          {tab === 'enquiries' && <MyEnquiries />}
          {tab === 'profile' && <Profile user={user} />}
          {tab === 'security' && <Security />}
        </div>
      </div>
    </div>
  );
}

function SavedTrips() {
  const { saved } = useStore();
  const items = saved.map((s) => tours.find((t) => t.slug === s)).filter(Boolean) as typeof tours;
  return (
    <section aria-labelledby="saved-title">
      <h2 id="saved-title" className="mb-4 text-[20px] font-bold text-ink">Saved trips ({items.length})</h2>
      {items.length === 0 ? (
        <div className={`${card} text-center`}>
          <Heart className="mx-auto h-9 w-9 text-forest" />
          <p className="mt-3 text-ink-soft">Tap <b className="text-ink">Save</b> on any package and it appears here, on all your devices.</p>
          <Link to="/explore" className="mt-4 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Browse holidays</Link>
        </div>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((t) => <li key={t.slug} className="flex"><TourCard t={t} className="w-full" /></li>)}</ul>
          <Link to={`/plan?tour=${items.map((t) => t.slug).join(',')}`} className="mt-5 inline-block rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] px-5 py-3 font-bold text-white">Get one quote for all saved trips</Link>
        </>
      )}
    </section>
  );
}

function MyEnquiries() {
  const [items, setItems] = useState<MyEnquiry[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api<{ items: MyEnquiry[] }>('/users/me/enquiries').then((r) => setItems(r.items)).catch((e) => setError(msg(e)));
  }, []);
  return (
    <section aria-labelledby="enq-title">
      <h2 id="enq-title" className="mb-4 text-[20px] font-bold text-ink">My enquiries</h2>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
      {!items && !error && <div className="shimmer h-24 rounded-2xl" />}
      {items && items.length === 0 && (
        <div className={`${card} text-center`}>
          <ClipboardList className="mx-auto h-9 w-9 text-[#1A5FA8]" />
          <p className="mt-3 text-ink-soft">Requests you send while logged in appear here, with their status.</p>
          <Link to="/plan" className="mt-4 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Plan a trip</Link>
        </div>
      )}
      {items && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((e) => {
            const st = STATUS[e.status] ?? STATUS.new;
            const details = Object.entries(e.details ?? {}).slice(0, 4).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ');
            return (
              <li key={e.id} className={`${card} flex flex-wrap items-start justify-between gap-3`}>
                <div className="min-w-0">
                  <b className="block capitalize text-ink">{e.service.replace('-', ' ')} enquiry</b>
                  <span className="text-[13px] text-muted">{new Date(e.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  {details && <p className="mt-1.5 text-[14px] text-ink-soft">{details}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-[12.5px] font-bold ${st.cls}`}>{st.label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Profile({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [f, setF] = useState({ name: user.name, phone: user.phone, country: user.country });
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle');
  const [error, setError] = useState('');
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setState('busy');
    try {
      const r = await api<{ user: User }>('/users/me', { method: 'PATCH', json: f });
      setUser(r.user);
      setState('saved');
    } catch (x) {
      setError(msg(x));
      setState('idle');
    }
  };
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setF((x) => ({ ...x, [k]: e.target.value })); setState('idle'); };
  return (
    <section aria-labelledby="profile-title" className={card}>
      <h2 id="profile-title" className="text-[20px] font-bold text-ink">Profile</h2>
      <p className="mt-1 text-sm text-muted">We use these details to reply to your enquiries.</p>
      <form onSubmit={save} className="mt-5 grid max-w-xl gap-4">
        <label className="block text-sm font-semibold text-ink">Full name<input value={f.name} onChange={upd('name')} autoComplete="name" required className={input} /></label>
        <label className="block text-sm font-semibold text-ink">Email<input value={user.email} disabled className={`${input} bg-canvas text-muted`} /></label>
        <label className="block text-sm font-semibold text-ink">Mobile / WhatsApp<input value={f.phone} onChange={upd('phone')} type="tel" autoComplete="tel" className={input} /></label>
        <label className="block text-sm font-semibold text-ink">Country<input value={f.country} onChange={upd('country')} autoComplete="country-name" className={input} /></label>
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={state === 'busy'} className="rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white hover:bg-[#164f8d] disabled:opacity-70">Save changes</button>
          {state === 'saved' && <span role="status" className="inline-flex items-center gap-1 text-sm font-semibold text-forest"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
        </div>
      </form>
    </section>
  );
}

function Security() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwState, setPwState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [pwError, setPwError] = useState('');
  const [del, setDel] = useState('');
  const [delError, setDelError] = useState('');

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwState('busy');
    try {
      await api('/users/me/password', { method: 'POST', json: pw });
      setPw({ current: '', next: '' });
      setPwState('done');
    } catch (x) {
      setPwError(msg(x));
      setPwState('idle');
    }
  };
  const remove = async () => {
    setDelError('');
    if (!confirm('Delete your account permanently? Your saved trips will be removed. This cannot be undone.')) return;
    try {
      await api('/users/me', { method: 'DELETE', json: { password: del } });
      setUser(null);
      navigate('/', { replace: true });
    } catch (x) {
      setDelError(msg(x));
    }
  };

  return (
    <div className="space-y-5">
      <section aria-labelledby="pw-title" className={card}>
        <h2 id="pw-title" className="text-[20px] font-bold text-ink">Change password</h2>
        <p className="mt-1 text-sm text-muted">You’ll stay logged in here and be logged out on your other devices.</p>
        <form onSubmit={change} className="mt-5 grid max-w-xl gap-4">
          <label className="block text-sm font-semibold text-ink">Current password<input type="password" value={pw.current} onChange={(e) => setPw((x) => ({ ...x, current: e.target.value }))} autoComplete="current-password" required className={input} /></label>
          <label className="block text-sm font-semibold text-ink">New password<input type="password" value={pw.next} onChange={(e) => setPw((x) => ({ ...x, next: e.target.value }))} autoComplete="new-password" required className={input} />
            <span className="mt-1 block text-xs font-normal text-muted">At least 8 characters, with a letter and a number.</span></label>
          {pwError && <p role="alert" className="text-sm font-semibold text-red-700">{pwError}</p>}
          <div className="flex items-center gap-3">
            <button type="submit" disabled={pwState === 'busy'} className="rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white hover:bg-[#164f8d] disabled:opacity-70">Change password</button>
            {pwState === 'done' && <span role="status" className="inline-flex items-center gap-1 text-sm font-semibold text-forest"><CheckCircle2 className="h-4 w-4" /> Password changed</span>}
          </div>
        </form>
      </section>
      <section aria-labelledby="del-title" className={`${card} ring-red-100`}>
        <h2 id="del-title" className="flex items-center gap-2 text-[18px] font-bold text-red-800"><Trash2 className="h-5 w-5" /> Delete account</h2>
        <p className="mt-1 text-sm text-ink-soft">Removes your account and saved trips. Enquiries you already sent stay with our team so we can finish helping you.</p>
        <div className="mt-4 flex max-w-xl flex-wrap items-end gap-3">
          <label className="block flex-1 text-sm font-semibold text-ink">Confirm with your password<input type="password" value={del} onChange={(e) => setDel(e.target.value)} autoComplete="current-password" className={input} /></label>
          <button type="button" onClick={remove} disabled={!del} className="h-11 rounded-xl px-4 font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50">Delete my account</button>
        </div>
        {delError && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{delError}</p>}
      </section>
    </div>
  );
}
