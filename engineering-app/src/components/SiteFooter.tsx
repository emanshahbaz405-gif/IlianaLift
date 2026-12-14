import { useLanguage } from '@/i18n/useLanguage';
import { Logo } from '@/components/Logo';
import type { View } from '@/lib/view';

export function SiteFooter({ onNavigate }: { onNavigate: (view: View) => void }) {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <Logo />
        <div className="flex flex-col items-center gap-1 text-sm text-slate-500 sm:items-end">
          <a
            href="https://IlianaLift.ir"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary-800 transition hover:text-accent-600"
            dir="ltr"
          >
            {t('brand.website')}
          </a>
          <p>{t('home.footer')}</p>
          <button type="button" onClick={() => onNavigate({ name: 'home' })} className="text-xs text-slate-500 hover:text-primary-800">{t('common.home')}</button>
        </div>
      </div>
    </footer>
  );
}
