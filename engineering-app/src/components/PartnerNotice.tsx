import { Users } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';

export function PartnerNotice() {
  const { lang } = useLanguage();
  return (
    <p className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm font-medium text-amber-900">
      <Users className="h-4 w-4 shrink-0" />
      {lang === 'fa' ? 'ابزار طراحی ایلیانا لیفت برای همکاران ایجاد شده است.' : 'The Iliana Lift design tools are built for our partners and colleagues.'}
    </p>
  );
}
