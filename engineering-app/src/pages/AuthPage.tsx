import { useState, type FormEvent, type ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import { Loader2, ShieldCheck, Lock, Sparkles, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { TranslationKey } from '@/i18n/translations';
import { normalizeIranianMobile } from '@/lib/phone';
import { signInWithIdentifier, signUpWithEmail } from '@/lib/authService';
import type { View } from '@/lib/view';
import { Logo } from '@/components/Logo';
import { TurnstileWidget } from '@/components/TurnstileWidget';
import { apiUrl } from '@/lib/api';

type AuthMode = 'login' | 'signup';

interface AuthPageProps {
  next: View;
  onDone: (view: View) => void;
}

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage({ next, onDone }: AuthPageProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<AuthMode>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  const switchMode = (nextMode: AuthMode) => {
    setError(null);
    setMode(nextMode);
  };

  const fail = (key: TranslationKey) => {
    setError(t(key));
    setBusy(false);
  };

  const handleSignUp = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) return fail('auth.nameRequired');
    if (!EMAIL_PATTERN.test(email.trim())) return fail('auth.invalidEmail');
    const phone = normalizeIranianMobile(phoneInput);
    if (!phone) return fail('auth.invalidPhone');
    if (password.length < MIN_PASSWORD_LENGTH) return fail('auth.weakPassword');
    if (!turnstileToken) { setError(t('common.genericError')); return; }

    setBusy(true);
    const errorKey = await signUpWithEmail({
      fullName: fullName.trim(),
      email: email.trim(),
      phone,
      password,
      turnstileToken,
    });
    setBusy(false);
    if (errorKey) return fail(errorKey);

    onDone(next);
  };

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const identifier = loginIdentifier.trim();
    const isEmail = EMAIL_PATTERN.test(identifier);
    const phone = isEmail ? null : normalizeIranianMobile(identifier);
    if (!isEmail && !phone) return fail('auth.invalidEmail');
    if (!password) return fail('auth.weakPassword');

    setBusy(true);
    const errorKey = await signInWithIdentifier(isEmail ? identifier : phone!, password);
    setBusy(false);
    if (errorKey) return fail(errorKey);

    onDone(next);
  };

  const heading =
    mode === 'login'
      ? { title: t('auth.loginTitle'), subtitle: t('auth.loginSubtitle') }
      : { title: t('auth.signUpTitle'), subtitle: t('auth.signUpSubtitle') };

  return (
    <div className="grid min-h-[calc(100vh-8rem)] lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-primary-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-20" aria-hidden="true">
          <div className="absolute -start-24 top-24 h-72 w-72 rounded-full bg-accent-500 blur-3xl" />
          <div className="absolute bottom-0 end-0 h-80 w-80 rounded-full bg-primary-400 blur-3xl" />
        </div>
        <div className="relative">
          <Logo tone="light" />
        </div>
        <div className="relative space-y-8 animate-fade-up">
          <h2 className="text-3xl font-bold leading-snug">{t('auth.gateTitle')}</h2>
          <p className="max-w-md text-primary-100 leading-relaxed">{t('auth.gateSubtitle')}</p>
          <ul className="space-y-4 text-sm text-primary-100">
            <li className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-accent-300" />
              {t('auth.perkVerified')}
            </li>
            <li className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-accent-300" />
              {t('auth.perkPrivate')}
            </li>
            <li className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-accent-300" />
              {t('auth.perkSave')}
            </li>
          </ul>
        </div>
        <p className="relative text-sm text-primary-200">{t('brand.website')}</p>
      </aside>

      <section className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="card w-full max-w-md animate-fade-up p-6 sm:p-8">
          <div className="mb-8 space-y-2">
            <h1 className="text-2xl font-bold text-primary-950">{heading.title}</h1>
            <p className="text-sm leading-relaxed text-slate-600">{heading.subtitle}</p>
          </div>

          <a href={apiUrl(`/api/auth/google/start?next=%2Faccount${Capacitor.isNativePlatform() ? '&native=1' : ''}`)} className="mb-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50">
            <span aria-hidden="true" className="text-lg font-black text-[#4285F4]">G</span>
            {t('auth.googleContinue')}
          </a>
          <div className="mb-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" /><span>{t('auth.orContinue')}</span><span className="h-px flex-1 bg-slate-200" /></div>

          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-5" noValidate>
              <Field label={t('auth.fullName')}>
                <input
                  className="input-field"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </Field>
              <Field label={t('auth.email')}>
                <input
                  className="input-field"
                  type="email"
                  inputMode="email"
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label={t('auth.phone')} hint={t('auth.phoneHint')}>
                <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-primary-500 focus-within:ring-4 focus-within:ring-primary-100">
                  <span className="flex items-center border-e border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-600" dir="ltr">
                    +98
                  </span>
                  <input
                    className="w-full bg-transparent px-4 py-3 text-sm text-primary-950 placeholder:text-slate-400 focus:outline-none"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    autoComplete="tel-national"
                    placeholder="9123456789"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                  />
                </div>
              </Field>
              <Field label={t('auth.password')} hint={t('auth.passwordHint')}>
                <div className="relative" dir="ltr">
                  <input
                    className="input-field pr-12"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    dir="ltr"
                  />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 inset-y-0 flex items-center justify-center text-slate-500 hover:text-primary-800" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </Field>
              <TurnstileWidget action="signup" onVerify={setTurnstileToken} />
              {error && <Feedback error={error} />}
              <SubmitButton busy={busy} label={t('auth.submitSignUp')} />
              <SwitchLink
                text={t('auth.haveAccount')}
                action={t('common.signIn')}
                onClick={() => switchMode('login')}
              />
            </form>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-5" noValidate>
              <Field label={t('auth.emailOrPhone')}>
                <input
                  className="input-field"
                  type="text"
                  inputMode="email"
                  dir="ltr"
                  autoComplete="username"
                  placeholder="name@example.com / 09123456789"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                />
              </Field>
              <Field label={t('auth.password')}>
                <div className="relative" dir="ltr">
                  <input
                    className="input-field pr-12"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    dir="ltr"
                  />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 inset-y-0 flex items-center justify-center text-slate-500 hover:text-primary-800" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </Field>
              {error && <Feedback error={error} />}
              <SubmitButton busy={busy} label={t('auth.submitLogin')} />
              <SwitchLink
                text={t('auth.noAccount')}
                action={t('common.signUp')}
                onClick={() => switchMode('signup')}
              />
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-primary-900">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

function Feedback({ error }: { error: string }) {
  return <p role="alert" className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{error}</p>;
}

function SubmitButton({ busy, label }: { busy: boolean; label: string }) {
  return (
    <button type="submit" disabled={busy} className="btn-primary w-full">
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
      {label}
    </button>
  );
}

function SwitchLink({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  return (
    <p className="text-center text-sm text-slate-600">
      {text}{' '}
      <button type="button" onClick={onClick} className="font-semibold text-primary-800 hover:text-accent-600">
        {action}
      </button>
    </p>
  );
}
