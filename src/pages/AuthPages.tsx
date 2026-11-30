import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle2, Heart, ClipboardList, BellRing, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, ApiError } from '../lib/apiClient';

/* ------------------------------------------------------------------ shared pieces */

const input = (bad?: boolean) =>
  `mt-1.5 h-12 w-full rounded-xl border bg-white px-4 text-[15px] text-ink outline-none transition focus:ring-4 ${bad ? 'border-red-400 focus:ring-red-100' : 'border-line focus:border-[#2A86D6] focus:ring-[#2A86D6]/15'}`;

/** Only allow redirects inside this website. */
const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/account');

function Shell({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="-mb-24 bg-[#F5F8FB] pb-24">
      <div className="mx-auto grid w-full max-w-[1000px] gap-0 px-4 pt-8 sm:px-6 md:grid-cols-[1fr_1.05fr] md:pt-12">
        <aside className="relative hidden overflow-hidden rounded-l-2xl md:block">
          <img src="/img/hero/poonhill-panorama.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E3350]/90 via-[#0E3350]/40 to-[#1A5FA8]/20" />
          <div className="absolute inset-x-0 bottom-0 p-7 text-white">
            <p className="text-[22px] font-bold leading-tight">Your Nepal trip, in one place</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-white/90">
              <li className="flex items-center gap-2"><Heart className="h-4 w-4" /> Saved trips on every device</li>
              <li className="flex items-center gap-2"><ClipboardList className="h-4 w-4" /> All your enquiries and their status</li>
              <li className="flex items-center gap-2"><BellRing className="h-4 w-4" /> Faster requests: we already know who you are</li>
            </ul>
          </div>
        </aside>
        <section className="rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:p-8 md:rounded-l-none">
          <h1 className="text-[26px] font-bold tracking-tight text-ink">{title}</h1>
          <p className="mt-1 text-[14.5px] text-muted">{sub}</p>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, error, autoComplete, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">{label}</label>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} className={`${input(!!error)} pr-12`} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 mt-[3px] grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink">
          {show ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
        </button>
      </div>
      {error ? <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-red-700">{error}</p> : hint && <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Field({ id, label, type = 'text', value, onChange, error, autoComplete, optional }: { id: string; label: string; type?: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; optional?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">{label} {optional && <span className="font-normal text-muted">(optional)</span>}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={!optional}
        aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={input(!!error)} />
      {error && <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}

function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F7941D] to-[#EE6A12] text-[16px] font-bold text-white transition hover:brightness-105 disabled:opacity-70">
      {busy && <Loader2 className="h-5 w-5 animate-spin" />} {children}
    </button>
  );
}

const firstErrors = (e: unknown) => (e instanceof ApiError ? Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k, v[0]])) : {});
const message = (e: unknown) => (e instanceof ApiError ? e.message : 'We could not reach the server. Please check your connection and try again.');

function Disabled() {
  return (
    <Shell title="Accounts are not switched on" sub="This version of the website runs without the booking backend.">
      <p className="text-ink-soft">You can still plan a trip with us on WhatsApp or by email.</p>
      <Link to="/plan" className="mt-5 inline-block rounded-xl bg-[#1A5FA8] px-5 py-3 font-semibold text-white">Plan your trip</Link>
    </Shell>
  );
}

/* ------------------------------------------------------------------ login */

export function LoginPage() {
  const { enabled, user, loading, login } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Log in · Mountain Planet Nepal'; }, []);

  if (!enabled) return <Disabled />;
  if (!loading && user) return <Navigate to={next} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate(next, { replace: true });
    } catch (x) {
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Log in" sub="Welcome back to Mountain Planet Nepal.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="login-email" label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <PasswordField id="login-password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-[#1A5FA8] hover:underline">Forgot password?</Link></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
        <Submit busy={busy}>Log in</Submit>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">New to Mountain Planet? <Link to={`/register${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-[#1A5FA8] hover:underline">Create an account</Link></p>
    </Shell>
  );
}

/* ------------------------------------------------------------------ register */

export function RegisterPage() {
  const { enabled, user, loading, register } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get('next'));
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Create an account · Mountain Planet Nepal'; }, []);
  const upd = (k: keyof typeof f) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })); };

  if (!enabled) return <Disabled />;
  if (!loading && user) return <Navigate to={next} replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const local: Record<string, string> = {};
    if (!f.name.trim()) local.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) local.email = 'Please enter a valid email address.';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) local.password = 'Use at least 8 characters, with a letter and a number.';
    if (Object.keys(local).length) { setErrors(local); return; }
    setBusy(true);
    try {
      await register({ name: f.name.trim(), email: f.email.trim(), password: f.password, phone: f.phone.trim() });
      navigate(next, { replace: true });
    } catch (x) {
      setErrors(firstErrors(x));
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Create your account" sub="Save trips, track enquiries and plan faster.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="reg-name" label="Full name" value={f.name} onChange={upd('name')} error={errors.name} autoComplete="name" />
        <Field id="reg-email" label="Email" type="email" value={f.email} onChange={upd('email')} error={errors.email} autoComplete="email" />
        <Field id="reg-phone" label="Mobile / WhatsApp" type="tel" value={f.phone} onChange={upd('phone')} error={errors.phone} autoComplete="tel" optional />
        <PasswordField id="reg-password" label="Password" value={f.password} onChange={upd('password')} error={errors.password} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
        {error && !Object.values(errors).some(Boolean) && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}
        <Submit busy={busy}>Create account</Submit>
        <p className="flex items-start gap-2 text-xs text-muted"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> We use your details only to plan your trips and reply to you. We never share them.</p>
      </form>
      <p className="mt-6 text-center text-sm text-ink-soft">Already have an account? <Link to={`/login${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-[#1A5FA8] hover:underline">Log in</Link></p>
    </Shell>
  );
}

/* ------------------------------------------------------------------ forgot / reset */

export function ForgotPasswordPage() {
  const { enabled } = useAuth();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Forgot password · Mountain Planet Nepal'; }, []);
  if (!enabled) return <Disabled />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Please enter a valid email address.'); return; }
    setBusy(true);
    try {
      const r = await api<{ message: string }>('/users/forgot', { method: 'POST', json: { email: email.trim() } });
      setDone(r.message);
    } catch (x) {
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Forgot your password?" sub="Enter your email and we’ll send you a link to choose a new one.">
      {done ? (
        <div role="status" className="flex items-start gap-3 rounded-xl bg-sage p-4 text-[15px] text-ink">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
          <span>{done} The link works for one hour. Check your spam folder if you don’t see it.</span>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field id="forgot-email" label="Email" type="email" value={email} onChange={setEmail} error={error} autoComplete="email" />
          <Submit busy={busy}>Send reset link</Submit>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-[#1A5FA8] hover:underline">Back to log in</Link></p>
    </Shell>
  );
}

export function ResetPasswordPage() {
  const { enabled, setUser } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = 'Choose a new password · Mountain Planet Nepal'; }, []);
  if (!enabled) return <Disabled />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const local: Record<string, string> = {};
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) local.password = 'Use at least 8 characters, with a letter and a number.';
    if (password !== confirm) local.confirm = 'The passwords don’t match.';
    if (Object.keys(local).length) { setErrors(local); return; }
    setBusy(true);
    try {
      const r = await api<{ user: Parameters<typeof setUser>[0] }>('/users/reset', { method: 'POST', json: { token, password } });
      setUser(r.user);
      navigate('/account', { replace: true });
    } catch (x) {
      setErrors(firstErrors(x));
      setError(message(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Choose a new password" sub="After this you’ll be logged in, and logged out on other devices.">
      {!token ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">This link is incomplete. Please use the link from your email, or <Link to="/forgot-password" className="underline">ask for a new one</Link>.</p>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <PasswordField id="reset-password" label="New password" value={password} onChange={(v) => { setPassword(v); setErrors({}); }} error={errors.password} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
          <PasswordField id="reset-confirm" label="Confirm new password" value={confirm} onChange={(v) => { setConfirm(v); setErrors({}); }} error={errors.confirm} autoComplete="new-password" />
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error} {/expired|invalid/i.test(error) && <Link to="/forgot-password" className="underline">Get a new link</Link>}</p>}
          <Submit busy={busy}>Save new password</Submit>
        </form>
      )}
    </Shell>
  );
}
