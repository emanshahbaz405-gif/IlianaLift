import { useState } from 'react';
import { LogIn, LogOut, Menu, X, Languages } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import { useLanguage } from '@/i18n/useLanguage';
import { signOutUser } from '@/lib/authService';
import type { View } from '@/lib/view';
import { Logo } from '@/components/Logo';

interface SiteHeaderProps {
  onNavigate: (view: View) => void;
}

export function SiteHeader({ onNavigate }: SiteHeaderProps) {
  const { user, profile } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const go = (view: View) => {
    setMenuOpen(false);
    onNavigate(view);
  };

  const navLinks = (
    <>
      <button type="button" onClick={() => go({ name: 'home' })} className="nav-link">
        {t('common.home')}
      </button>
      {user && (
        <button type="button" onClick={() => go({ name: 'dashboard' })} className="nav-link">
          {t('common.dashboard')}
        </button>
      )}
    </>
  );

  const authButton = user ? (
    <button
      type="button"
      onClick={async () => {
        setMenuOpen(false);
        await signOutUser();
        onNavigate({ name: 'home' });
      }}
      className="btn-ghost"
    >
      <LogOut className="h-4 w-4" />
      {t('common.signOut')}
    </button>
  ) : (
    <button type="button" onClick={() => go({ name: 'auth', next: { name: 'dashboard' } })} className="btn-primary">
      <LogIn className="h-4 w-4" />
      {t('common.signIn')}
    </button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <button type="button" onClick={() => go({ name: 'home' })} className="rounded-xl text-start">
          <Logo />
        </button>

        <nav className="hidden items-center gap-1 md:flex">{navLinks}</nav>

        <div className="hidden items-center gap-3 md:flex">
          {user && profile && (
            <span className="text-sm text-slate-600">{t('nav.welcome', { name: profile.full_name })}</span>
          )}
          <button
            type="button"
            onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
            className="btn-ghost px-3"
            aria-label={t('common.language')}
          >
            <Languages className="h-4 w-4" />
            {t('common.language')}
          </button>
          {authButton}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="btn-ghost px-3 md:hidden"
          aria-label={t('common.menu')}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks}
            <button
              type="button"
              onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
              className="btn-ghost justify-start"
            >
              <Languages className="h-4 w-4" />
              {t('common.language')}
            </button>
            {authButton}
          </div>
        </div>
      )}
    </header>
  );
}
