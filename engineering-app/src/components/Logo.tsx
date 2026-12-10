import { ArrowUpDown } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';

export function Logo({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { t } = useLanguage();
  const isLight = tone === 'light';

  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500 text-primary-950 shadow-sm">
        <ArrowUpDown className="h-5 w-5" strokeWidth={2.4} />
      </span>
      <div className="leading-tight">
        <p className={`text-base font-bold ${isLight ? 'text-white' : 'text-primary-950'}`}>
          {t('brand.name')}
        </p>
        <p className={`text-[11px] ${isLight ? 'text-primary-200' : 'text-slate-500'}`}>
          {t('brand.company')}
        </p>
      </div>
    </div>
  );
}
