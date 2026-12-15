import { useLanguage } from '@/i18n/useLanguage';

export function Logo({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { t, lang } = useLanguage();
  const isLight = tone === 'light';
  const fa = lang === 'fa';

  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-[#d6ad4d] bg-gradient-to-br from-[#fff1b8] via-[#d6a832] to-[#9b6b12] px-1 text-[17px] font-black tracking-[-.08em] text-[#3d2a08] shadow-sm">
        ASB
      </span>
      <div className="min-w-0 leading-tight">
        <p className={`text-base font-bold ${isLight ? 'text-white' : 'text-primary-950'}`}>
          {t('brand.name')}
        </p>
        <p className={`text-[11px] ${isLight ? 'text-primary-200' : 'text-slate-500'}`}>
          {t('brand.company')}
        </p>
        <p className={`mt-1 text-[9px] leading-4 ${isLight ? 'text-[#e7ca8a]' : 'text-[#98732d]'}`}>
          {fa ? 'طراحی | تولید | نصب | سرویس و نگهداری' : 'Design | Production | Installation | Service & Maintenance'}
        </p>
      </div>
    </div>
  );
}
