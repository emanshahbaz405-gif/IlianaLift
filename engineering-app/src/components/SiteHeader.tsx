import { useState } from 'react';
import { Languages, LogIn, LogOut, Menu, MessageSquareText, X } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import { useLanguage } from '@/i18n/useLanguage';
import { signOutUser } from '@/lib/authService';
import type { View } from '@/lib/view';
import { Logo } from '@/components/Logo';

interface SiteHeaderProps { current?: View['name']; onNavigate: (view: View) => void; }

export function SiteHeader({ current, onNavigate }: SiteHeaderProps) {
  const { user, profile } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const isFa = lang === 'fa';
  const displayName = profile?.full_name || user?.full_name || user?.email?.split('@')[0] || (isFa ? 'کاربر' : 'Account');
  const initial = [...displayName.trim()][0]?.toLocaleUpperCase() || 'U';
  const isOwner = Boolean(profile?.is_owner);

  const go = (view: View) => {
    setMenuOpen(false);
    onNavigate(view);
  };
  const navClass = 'rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-600 transition hover:bg-[#f4f1ea] hover:text-[#17384a] aria-[current=page]:bg-[#f4f1ea] aria-[current=page]:text-[#17384a]';
  const navLinks = (
    <>
      <button type="button" onClick={() => go({ name: 'home' })} aria-current={current === 'home' ? 'page' : undefined} className={navClass}>{t('common.home')}</button>
      <button type="button" onClick={() => go({ name: 'services' })} aria-current={current === 'services' ? 'page' : undefined} className={navClass}>{isFa ? 'خدمات' : 'Services'}</button>
      <button type="button" onClick={() => go({ name: 'products' })} aria-current={current === 'products' ? 'page' : undefined} className={navClass}>{isFa ? 'قطعات آسانسور' : 'Equipment'}</button>
      <button type="button" onClick={() => go({ name: 'about' })} aria-current={current === 'about' ? 'page' : undefined} className={navClass}>{isFa ? 'درباره ما' : 'About'}</button>
      <button type="button" onClick={() => go({ name: 'contact' })} aria-current={current === 'contact' ? 'page' : undefined} className={navClass}>{isFa ? 'تماس' : 'Contact'}</button>
      {user && <button type="button" onClick={() => go({ name: 'account' })} aria-current={current === 'account' ? 'page' : undefined} className={navClass}>{isFa ? 'حساب من' : 'My account'}</button>}
      {user && <button type="button" onClick={() => go({ name: 'account' })} className={navClass}>{isFa ? 'صندوق پیام‌ها' : 'Messages'}</button>}
      {user && <button type="button" onClick={() => go({ name: 'dashboard' })} aria-current={current === 'dashboard' ? 'page' : undefined} className={navClass}>{isOwner ? (isFa ? 'مدیریت' : 'Management') : t('common.dashboard')}</button>}
    </>
  );
  const authButton = user
    ? <button type="button" onClick={async () => { setMenuOpen(false); await signOutUser(); onNavigate({ name: 'home' }); }} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"><LogOut className="h-4 w-4"/>{t('common.signOut')}</button>
    : <button type="button" onClick={() => go({ name: 'auth', next: { name: 'dashboard' } })} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#122f40] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#1b4358]"><LogIn className="h-4 w-4"/>{t('common.signIn')}</button>;

  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e9eb] bg-white/95 shadow-[0_3px_18px_rgba(16,43,59,.035)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button type="button" onClick={() => go({ name: 'home' })} className="shrink-0 rounded-xl text-start"><Logo/></button>
        <nav aria-label={isFa ? 'ناوبری اصلی' : 'Main navigation'} className="hidden items-center gap-0.5 xl:flex">{navLinks}</nav>
        <div className="hidden items-center gap-3 md:flex">
          <button type="button" onClick={() => go({ name: 'contact' })} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#d9c7a8] bg-[#fbf8f2] px-3.5 py-2 text-xs font-bold text-[#76572d] transition hover:bg-[#f5eddf]"><MessageSquareText className="h-4 w-4"/>{isFa ? 'درخواست مشاوره' : 'Consultation'}</button>
          <button type="button" onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100" aria-label={t('common.language')}><Languages className="h-4 w-4"/>{t('common.language')}</button>
          {authButton}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {user && <button type="button" onClick={() => go({ name: 'account' })} className="inline-flex min-h-11 max-w-[150px] items-center gap-2 rounded-full border border-slate-200 bg-white py-1 ps-1 pe-2 shadow-sm transition hover:border-[#d9c7a8] hover:bg-[#fbf8f2]" aria-label={isFa ? 'حساب من' : 'My account'}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-950 text-sm font-black text-white">{initial}</span>
            <span className="hidden truncate text-xs font-bold text-primary-950 sm:block">{displayName}</span>
          </button>}
          <button type="button" onClick={() => setMenuOpen(o => !o)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 xl:hidden" aria-label={t('common.menu')} aria-expanded={menuOpen}>{menuOpen ? <X className="h-5 w-5"/> : <Menu className="h-5 w-5"/>}</button>
        </div>
      </div>
      {menuOpen && <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:px-6 xl:hidden"><div className="mx-auto flex max-w-7xl flex-col gap-1">{navLinks}<div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"><Languages className="h-4 w-4"/>{t('common.language')}</button><button type="button" onClick={() => go({ name: 'contact' })} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#f5eddf] px-3 py-2 text-xs font-bold text-[#76572d]"><MessageSquareText className="h-4 w-4"/>{isFa?'درخواست مشاوره':'Consultation'}</button>{authButton}</div></div></div>}
    </header>
  );
}
