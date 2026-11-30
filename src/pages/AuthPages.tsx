import { useEffect, useState, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { MascotProvider, useMascot, Yeti } from '../components/AuthMascot';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle2, ShieldCheck, Mail, Lock, User as UserIcon, Phone } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, ApiError } from '../lib/apiClient';

/* ------------------------------------------------------------------ shared pieces */

const input = (bad?: boolean) =>
  `h-12 w-full rounded-xl border bg-[#232429] pl-11 pr-4 text-[15px] text-white outline-none transition placeholder:text-white/30 focus:bg-[#26282e] focus:ring-4 ${bad ? 'border-red-400/70 focus:ring-red-500/20' : 'border-white/10 focus:border-[#F7941D] focus:ring-[#F7941D]/20'}`;
const labelCls = 'mb-1.5 block text-[13px] font-semibold text-white/80';

/** Only allow redirects inside this website. */
const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/account');

/** Page: soft backdrop, dark card that tilts toward the pointer, form on the left, yeti on the right. */
function Shell(props: { title: string; sub: string; children: ReactNode; switchTo?: { text: string; label: string; to: string }; errorKey?: number }) {
  return <MascotProvider><ShellInner {...props} /></MascotProvider>;
}

function ShellInner({ title, sub, children, switchTo, errorKey = 0 }: { title: string; sub: string; children: ReactNode; switchTo?: { text: string; label: string; to: string }; errorKey?: number }) {
  const { shake, setMood } = useMascot();
  useEffect(() => {
    if (!errorKey) return;
    shake();
    setMood('sad');
    const t = window.setTimeout(() => setMood('idle'), 1400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorKey]);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 120, damping: 18 });
  const sy = useSpring(py, { stiffness: 120, damping: 18 });
  const rotateY = useTransform(sx, (v) => v * 4);
  const rotateX = useTransform(sy, (v) => v * -4);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onLeave = () => { px.set(0); py.set(0); };

  return (
    <div className="-mb-24 overflow-hidden bg-gradient-to-br from-[#FFF4EA] via-[#FBE8F1] to-[#E7F0FF] pb-24">
      <div className="mx-auto w-full max-w-[1060px] px-4 pb-6 pt-24 sm:px-6 md:pt-28" style={{ perspective: 1400 }} onPointerMove={onMove} onPointerLeave={onLeave}>
        <motion.div
          initial={{ opacity: 0, y: 30, rotateX: 8 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
          style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
          className="relative grid rounded-[30px] bg-[#18191D] p-3 shadow-[0_40px_80px_-30px_rgba(30,20,60,.55)] md:grid-cols-[1fr_1.02fr]"
        >
          {/* form side */}
          <section className="relative px-5 pb-8 pt-5 text-white sm:px-9">
            <div className="flex items-center justify-between gap-3">
              <Link to="/" aria-label="Mountain Planet Nepal home" className="grid h-10 w-10 place-items-center rounded-xl bg-white/95"><img src="/logo-mark.webp" alt="" className="h-6 w-auto" /></Link>
              {switchTo && <p className="text-[13px] text-white/60">{switchTo.text} <Link to={switchTo.to} className="font-semibold text-white underline-offset-4 hover:underline">{switchTo.label}</Link></p>}
            </div>
            <motion.h1 key={title} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45 }}
              className="mt-10 text-[34px] font-bold tracking-tight sm:text-[40px]">{title}</motion.h1>
            <p className="mt-1.5 text-[14.5px] text-white/60">{sub}</p>
            <div className="mt-7">{children}</div>
          </section>

          {/* mascot side */}
          <div className="relative hidden md:block">
            <div className="absolute inset-0 overflow-hidden rounded-[22px] bg-[#0F1013]">
              <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#13151C" /><stop offset="1" stopColor="#1E2433" /></linearGradient>
                </defs>
                <rect width="400" height="500" fill="url(#sky)" />
                {Array.from({ length: 34 }, (_, i) => (
                  <circle key={i} cx={(i * 97) % 400} cy={(i * 53) % 260} r={i % 5 === 0 ? 1.6 : 1} fill="#fff" opacity={0.25 + (i % 4) * 0.15}>
                    <animate attributeName="opacity" values="0.2;0.9;0.2" dur={`${2 + (i % 5)}s`} repeatCount="indefinite" begin={`${i % 7}s`} />
                  </circle>
                ))}
                <path d="M0 360 L70 250 L120 300 L190 190 L250 280 L300 230 L400 330 L400 500 L0 500 Z" fill="#232A3A" />
                <path d="M190 190 L172 218 L190 210 L206 222 Z" fill="#E8EEF7" opacity=".85" />
                <path d="M0 420 L90 330 L160 380 L240 300 L320 370 L400 340 L400 500 L0 500 Z" fill="#2C3447" />
              </svg>
            </div>
            {/* the yeti stands on the panel floor and pops out above the card */}
            <div className="pointer-events-none absolute -top-28 bottom-0 left-1/2 w-[80%] -translate-x-1/2" style={{ transform: 'translateZ(40px)' }}>
              <Yeti px={sx} py={sy} />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, error, autoComplete, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  const { setMood } = useMascot();
  // the yeti covers its eyes while you type, and peeks when the password is visible
  useEffect(() => { setMood(focused ? (show ? 'peek' : 'cover') : 'idle'); }, [focused, show, setMood]);
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} className={`${input(!!error)} !pr-12`} />
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-white/50 hover:bg-white/10 hover:text-white">
          {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {error ? <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-red-400">{error}</p> : hint && <p id={`${id}-hint`} className="mt-1 text-xs text-white/45">{hint}</p>}
    </div>
  );
}

const FIELD_ICON: Record<string, typeof Mail> = { email: Mail, tel: Phone, text: UserIcon };

function Field({ id, label, type = 'text', value, onChange, error, autoComplete, optional }: { id: string; label: string; type?: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; optional?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label} {optional && <span className="font-normal text-white/40">(optional)</span>}</label>
      <div className="relative">
        {(() => { const I = FIELD_ICON[type] ?? UserIcon; return <I className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />; })()}
        <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={!optional}
          aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} className={input(!!error)} />
      </div>
      {error && <p id={`${id}-err`} className="mt-1 text-xs font-semibold text-red-400">{error}</p>}
    </div>
  );
}

function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <motion.button type="submit" disabled={busy} whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FBB040] text-[16px] font-bold text-[#1A1206] shadow-[0_10px_24px_-10px_rgba(251,176,64,.7)] transition hover:bg-[#FDBE5A] disabled:opacity-70">
      {busy && <Loader2 className="h-5 w-5 animate-spin" />} {children}
    </motion.button>
  );
}

const firstErrors = (e: unknown) => (e instanceof ApiError ? Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k, v[0]])) : {});
const message = (e: unknown) => (e instanceof ApiError ? e.message : 'We could not reach the server. Please check your connection and try again.');

function Disabled() {
  return (
    <Shell title="Accounts are not switched on" sub="This version of the website runs without the booking backend.">
      <p className="text-white/70">You can still plan a trip with us on WhatsApp or by email.</p>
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
  const [errorKey, setErrorKey] = useState(0);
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
      setErrorKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Log in" sub="Welcome back to Mountain Planet Nepal." errorKey={errorKey}
      switchTo={{ text: 'New here?', label: 'Create account', to: `/register${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}` }}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="login-email" label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <PasswordField id="login-password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-[#FBB040] hover:underline">Forgot password?</Link></div>
        {error && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 ring-1 ring-red-500/30">{error}</p>}
        <Submit busy={busy}>Log in</Submit>
      </form>
      <p className="mt-6 text-center text-sm text-white/60">New to Mountain Planet? <Link to={`/register${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-[#FBB040] hover:underline">Create an account</Link></p>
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
  const [errorKey, setErrorKey] = useState(0);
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
    if (Object.keys(local).length) { setErrors(local); setErrorKey((k) => k + 1); return; }
    setBusy(true);
    try {
      await register({ name: f.name.trim(), email: f.email.trim(), password: f.password, phone: f.phone.trim() });
      navigate(next, { replace: true });
    } catch (x) {
      setErrors(firstErrors(x));
      setError(message(x));
      setErrorKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title="Sign up" sub="Save trips, track enquiries and plan faster." errorKey={errorKey}
      switchTo={{ text: 'Already a member?', label: 'Log in', to: `/login${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}` }}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="reg-name" label="Full name" value={f.name} onChange={upd('name')} error={errors.name} autoComplete="name" />
        <Field id="reg-email" label="Email" type="email" value={f.email} onChange={upd('email')} error={errors.email} autoComplete="email" />
        <Field id="reg-phone" label="Mobile / WhatsApp" type="tel" value={f.phone} onChange={upd('phone')} error={errors.phone} autoComplete="tel" optional />
        <PasswordField id="reg-password" label="Password" value={f.password} onChange={upd('password')} error={errors.password} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
        {error && !Object.values(errors).some(Boolean) && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 ring-1 ring-red-500/30">{error}</p>}
        <Submit busy={busy}>Create account</Submit>
        <p className="flex items-start gap-2 text-xs text-white/45"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FBB040]" /> We use your details only to plan your trips and reply to you. We never share them.</p>
      </form>
      <p className="mt-6 text-center text-sm text-white/60">Already have an account? <Link to={`/login${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-[#FBB040] hover:underline">Log in</Link></p>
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
    <Shell title="Forgot password?" sub="Enter your email and we’ll send you a link to choose a new one." switchTo={{ text: 'Remembered it?', label: 'Log in', to: '/login' }}>
      {done ? (
        <div role="status" className="flex items-start gap-3 rounded-xl bg-white/5 p-4 text-[15px] text-white/85 ring-1 ring-white/10">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#FBB040]" />
          <span>{done} The link works for one hour. Check your spam folder if you don’t see it.</span>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field id="forgot-email" label="Email" type="email" value={email} onChange={setEmail} error={error} autoComplete="email" />
          <Submit busy={busy}>Send reset link</Submit>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-[#FBB040] hover:underline">Back to log in</Link></p>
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
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 ring-1 ring-red-500/30">This link is incomplete. Please use the link from your email, or <Link to="/forgot-password" className="underline">ask for a new one</Link>.</p>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <PasswordField id="reset-password" label="New password" value={password} onChange={(v) => { setPassword(v); setErrors({}); }} error={errors.password} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
          <PasswordField id="reset-confirm" label="Confirm new password" value={confirm} onChange={(v) => { setConfirm(v); setErrors({}); }} error={errors.confirm} autoComplete="new-password" />
          {error && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 ring-1 ring-red-500/30">{error} {/expired|invalid/i.test(error) && <Link to="/forgot-password" className="underline">Get a new link</Link>}</p>}
          <Submit busy={busy}>Save new password</Submit>
        </form>
      )}
    </Shell>
  );
}
