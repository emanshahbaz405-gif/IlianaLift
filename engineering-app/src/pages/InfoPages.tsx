import type { ReactNode } from 'react';
import { Building2, ClipboardCheck, DraftingCompass, Hammer, Phone, RefreshCw, Truck, Wrench } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { View } from '@/lib/view';

type Props = { onNavigate: (view: View) => void };

export const PHONES = [
  { tel: '09126030734', fa: '۰۹۱۲۶۰۳۰۷۳۴' },
  { tel: '09193080834', fa: '۰۹۱۹۳۰۸۰۸۳۴' },
];

function Shell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="bg-[#f4f3ef]">
      <header className="bg-[#071b29] px-4 py-16 text-white sm:px-6">
        <div className="mx-auto max-w-5xl space-y-4">
          <h1 className="text-3xl font-black sm:text-4xl">{title}</h1>
          <p className="max-w-2xl leading-8 text-slate-300">{intro}</p>
        </div>
      </header>
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6">{children}</div>
    </div>
  );
}

function Cards({ items }: { items: Array<[typeof Wrench, string, string]> }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([Icon, title, body]) => (
        <article key={title} className="card space-y-3 p-6">
          <Icon className="h-7 w-7 text-[#b58a4b]" />
          <h2 className="font-bold text-primary-950">{title}</h2>
          <p className="text-sm leading-7 text-slate-600">{body}</p>
        </article>
      ))}
    </div>
  );
}

export function ServicesPage({ onNavigate }: Props) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  return (
    <Shell title={fa ? 'خدمات ما' : 'Our services'} intro={fa ? 'از مشاوره و طراحی تا نصب، سرویس و نوسازی آسانسور و پله‌برقی.' : 'From consulting and design to installation, service and modernization.'}>
      <Cards items={[
        [DraftingCompass, fa ? 'طراحی و مشاوره' : 'Design & consulting', fa ? 'بررسی نیاز ساختمان، انتخاب نوع سیستم و طراحی فنی.' : 'Requirements review, system selection and technical design.'],
        [Truck, fa ? 'تأمین تجهیزات' : 'Equipment supply', fa ? 'انتخاب و تأمین تجهیزات متناسب با مشخصات پروژه.' : 'Equipment matched to your project specification.'],
        [Building2, fa ? 'نصب و راه‌اندازی' : 'Installation', fa ? 'اجرا، مونتاژ، راه‌اندازی و تحویل.' : 'Assembly, commissioning and handover.'],
        [ClipboardCheck, fa ? 'سرویس و نگهداری' : 'Maintenance', fa ? 'سرویس دوره‌ای برای کارکرد مطمئن.' : 'Periodic service for dependable operation.'],
        [Hammer, fa ? 'تعمیر و رفع خرابی' : 'Repair', fa ? 'عیب‌یابی و تعمیر تجهیزات.' : 'Troubleshooting and repair.'],
        [RefreshCw, fa ? 'نوسازی' : 'Modernization', fa ? 'به‌روزرسانی آسانسورهای قدیمی.' : 'Upgrades for older lifts.'],
      ]} />
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary" onClick={() => onNavigate({ name: 'dashboard' })}>{fa ? 'استعلام قیمت آنلاین' : 'Request a price online'}</button>
        <button type="button" className="btn-ghost" onClick={() => onNavigate({ name: 'contact' })}>{fa ? 'تماس با ما' : 'Contact us'}</button>
      </div>
    </Shell>
  );
}

export function AboutPage({ onNavigate }: Props) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  return (
    <Shell title={fa ? 'درباره ایلیانا لیفت' : 'About Iliana Lift'} intro={fa ? 'ایلیانا لیفت نام تجاری شرکت آسان‌سازان آذر برزین است.' : 'Iliana Lift is the trade name of Asansazan Azar Barzin.'}>
      <div className="card space-y-4 p-6 leading-8 text-slate-700">
        <p>{fa ? 'ما در زمینه طراحی و مشاوره، تأمین تجهیزات، نصب و راه‌اندازی، سرویس، تعمیر و نوسازی آسانسور فعالیت می‌کنیم.' : 'We work in design and consulting, equipment supply, installation, service, repair and modernization of lifts.'}</p>
        <p>{fa ? 'آسانسور حرفه‌ای، برای ساختمان‌های حرفه‌ای.' : 'Professional lifts for professional buildings.'}</p>
      </div>
      <button type="button" className="btn-primary" onClick={() => onNavigate({ name: 'services' })}>{fa ? 'مشاهده خدمات' : 'See services'}</button>
    </Shell>
  );
}

export function ContactPage({ onNavigate }: Props) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  return (
    <Shell title={fa ? 'تماس و مشاوره' : 'Contact'} intro={fa ? 'برای مشاوره، استعلام و خدمات با ما تماس بگیرید.' : 'Call us for consulting, pricing and service.'}>
      <div className="grid gap-5 sm:grid-cols-2">
        {PHONES.map((phone) => (
          <a key={phone.tel} href={`tel:${phone.tel}`} className="card flex items-center gap-4 p-6 transition hover:-translate-y-1 hover:shadow-lg">
            <Phone className="h-7 w-7 text-[#b58a4b]" />
            <span dir="ltr" className="text-xl font-bold text-primary-950">{fa ? phone.fa : phone.tel}</span>
          </a>
        ))}
      </div>
      <button type="button" className="btn-primary" onClick={() => onNavigate({ name: 'dashboard' })}>{fa ? 'ثبت استعلام یا درخواست خدمات' : 'Submit an inquiry or service request'}</button>
    </Shell>
  );
}
