import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Field, PasswordStrength } from '../components/Field';
import { CheckDraw } from '../components/fx';

function Shell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-4 py-12">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

type Errs = Record<string, string[]>;
const first = (e: Errs, k: string) => e[k]?.[0];

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const toast = useToast();
  const from = (loc.state as { from?: string } | null)?.from ?? '/my-list';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errs, setErrs] = useState<Errs>({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErrs({}); setFormErr('');
    try {
      await login({ email, password, remember });
      toast('success', 'Welcome back!');
      nav(from, { replace: true });
    } catch (err) {
      const a = err as ApiError;
      setErrs(a.fields ?? {}); setFormErr(a.fields ? '' : a.message);
      setPassword(''); // email is preserved; only the secret is cleared
    } finally { setBusy(false); }
  };

  return (
    <Shell title="Log in" subtitle="Pick up your list where you left off.">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        {formErr && <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">{formErr}</p>}
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={first(errs, 'email')} required />
        <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={first(errs, 'password')} required />
        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in on this device</label>
          <Link to="/forgot-password" className="text-link underline">Forgot password?</Link>
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="text-center text-sm text-muted">New here? <Link to="/register" className="text-link underline">Create an account</Link></p>
      </form>
    </Shell>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ username: '', email: '', password: '', confirmPassword: '', acceptTerms: false });
  const [errs, setErrs] = useState<Errs>({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErrs({}); setFormErr('');
    try {
      await register(f);
      toast('success', 'Account created. Check your email to verify it.');
      nav('/discover', { replace: true });
    } catch (err) {
      const a = err as ApiError;
      setErrs(a.fields ?? {}); setFormErr(a.fields ? '' : a.message);
      setF((s) => ({ ...s, password: '', confirmPassword: '' })); // keep everything except secrets
    } finally { setBusy(false); }
  };

  return (
    <Shell title="Create your account" subtitle="Track anime, rate it, and explore franchises.">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        {formErr && <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">{formErr}</p>}
        <Field label="Username" autoComplete="username" value={f.username} onChange={set('username')} error={first(errs, 'username')} hint="3–24 characters: letters, numbers, underscores." required />
        <Field label="Email" type="email" autoComplete="email" value={f.email} onChange={set('email')} error={first(errs, 'email')} required />
        <div>
          <Field label="Password" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} error={first(errs, 'password')} required />
          <PasswordStrength value={f.password} />
        </div>
        <Field label="Confirm password" type="password" autoComplete="new-password" value={f.confirmPassword} onChange={set('confirmPassword')} error={first(errs, 'confirmPassword')} required />
        <div className="field">
          <label className="flex min-h-11 items-center gap-2 font-normal"><input type="checkbox" className="!size-5 !min-h-0" checked={f.acceptTerms} onChange={set('acceptTerms')} aria-invalid={!!first(errs, 'acceptTerms')} /> I accept the terms of use and privacy policy</label>
          {first(errs, 'acceptTerms') && <p className="err" role="alert">{first(errs, 'acceptTerms')}</p>}
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm text-muted">Already registered? <Link to="/login" className="text-link underline">Log in</Link></p>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api('/auth/forgot-password', { method: 'POST', body: { email } }); setDone(true); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <Shell title="Reset your password" subtitle="We'll email you a link that works for one hour.">
      {done ? (
        <p role="status" className="rounded-lg border border-success/50 bg-success/10 p-4 text-sm">If an account exists for <strong>{email}</strong>, a reset link is on its way. In local development without SMTP, the link is printed in the server console.</p>
      ) : (
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
          <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button className="btn btn-primary w-full" disabled={busy || !email}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <Link to="/login" className="text-center text-sm text-link underline">Back to log in</Link>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<Errs>({});
  const [formErr, setFormErr] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErrs({}); setFormErr('');
    try { await api('/auth/reset-password', { method: 'POST', body: { token, password } }); setDone(true); }
    catch (x) { const a = x as ApiError; setErrs(a.fields ?? {}); setFormErr(a.fields ? '' : a.message); } finally { setBusy(false); }
  };
  if (!token) return <Shell title="Reset link missing"><p className="text-sm">Open the link from your email, or <Link className="text-link underline" to="/forgot-password">request a new one</Link>.</p></Shell>;
  return (
    <Shell title="Choose a new password">
      {done ? (
        <div className="grid justify-items-center gap-3 text-center"><CheckDraw /><p>Password updated. You've been signed out everywhere.</p><Link to="/login" className="btn btn-primary">Log in</Link></div>
      ) : (
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {formErr && <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">{formErr} <Link className="underline" to="/forgot-password">Request a new link</Link></p>}
          <div><Field label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={first(errs, 'password')} required /><PasswordStrength value={password} /></div>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        </form>
      )}
    </Shell>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const { refresh } = useAuth();
  const [state, setState] = useState<'working' | 'ok' | 'bad'>('working');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const token = params.get('token');
    if (!token) { setState('bad'); setMsg('This link is missing its token.'); return; }
    api('/auth/verify-email', { method: 'POST', body: { token } })
      .then(() => { setState('ok'); refresh(); })
      .catch((e: Error) => { setState('bad'); setMsg(e.message); });
  }, [params, refresh]);
  return (
    <Shell title="Email verification">
      {state === 'working' && <p role="status" className="text-muted">Verifying…</p>}
      {state === 'ok' && <div className="grid justify-items-center gap-3 text-center"><CheckDraw /><p>Your email is verified.</p><Link to="/" className="btn btn-primary">Continue to AniVerse</Link></div>}
      {state === 'bad' && <p role="alert" className="text-danger">{msg}</p>}
    </Shell>
  );
}
