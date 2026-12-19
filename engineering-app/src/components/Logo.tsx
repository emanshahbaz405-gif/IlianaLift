import { useLanguage } from '@/i18n/useLanguage';

const OFFICIAL_LOGO = '/images/brand/official-logo.webp';

export function Logo({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { t, lang } = useLanguage();
  const isLight = tone === 'light';
  const fa = lang === 'fa';

  return (
    <div className="flex items-center gap-3">
      <img
        src={OFFICIAL_LOGO}
        alt={fa ? 'لوگوی رسمی شرکت آسان‌سازان آذر برزین' : 'Official Asan Sazan Azar Barzin company logo'}
        className="h-16 w-16 shrink-0 rounded-full bg-white object-contain p-0.5 shadow-sm ring-1 ring-[#d6ad4d]/70"
        width={64}
        height={64}
      />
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
