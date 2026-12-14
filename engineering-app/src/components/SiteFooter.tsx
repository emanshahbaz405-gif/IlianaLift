import { useLanguage } from '@/i18n/useLanguage';
import { Logo } from '@/components/Logo';
import { PHONES } from '@/pages/InfoPages';
import type { View } from '@/lib/view';

export function SiteFooter({ onNavigate }: { onNavigate: (view: View) => void }) {
  const { t, lang } = useLanguage();
  const fa = lang === 'fa';

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <Logo />
        <nav className="flex gap-2">
          {([['services', 'خدمات', 'Services'], ['about', 'درباره ما', 'About'], ['contact', 'تماس', 'Contact']] as const).map(([name, faLabel, en]) => (
            <button key={name} type="button" className="nav-link" onClick={() => onNavigate({ name })}>{fa ? faLabel : en}</button>
          ))}
        </nav>
        <div className="flex gap-4 text-sm" dir="ltr">
          {PHONES.map((phone) => <a key={phone.tel} href={`tel:${phone.tel}`}>{phone.tel}</a>)}
        </div>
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
        </div>
      </div>
    </footer>
  );
}
