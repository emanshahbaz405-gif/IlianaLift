import { Building2, DraftingCompass, Wrench } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { View } from '@/lib/view';

export function AboutPage({ onNavigate }: { onNavigate: (view: View) => void }) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const items = [
    { icon: DraftingCompass, title: fa ? 'طراحی و مشاوره' : 'Design & consulting', body: fa ? 'بررسی نیاز پروژه و طراحی فنی آسانسور و پله‌برقی.' : 'Requirements review and technical design for lifts and escalators.' },
    { icon: Building2, title: fa ? 'تأمین و نصب' : 'Supply & installation', body: fa ? 'تأمین تجهیزات، نصب و راه‌اندازی.' : 'Equipment supply, installation and commissioning.' },
    { icon: Wrench, title: fa ? 'سرویس و نوسازی' : 'Service & modernization', body: fa ? 'سرویس دوره‌ای، تعمیر و نوسازی.' : 'Periodic service, repair and modernization.' },
  ];
  return (
    <div className="bg-[#f4f3ef] text-[#122330]">
      <section className="bg-[#071b29] px-4 py-14 text-white sm:px-6">
        <div className="mx-auto max-w-5xl space-y-4">
          <h1 className="text-3xl font-black sm:text-4xl">{fa ? 'درباره ایلیانا لیفت' : 'About Iliana Lift'}</h1>
          <p className="max-w-2xl leading-8 text-slate-300">{fa ? 'ایلیانا لیفت نام تجاری شرکت آسان‌سازان آذر برزین است و در حوزه آسانسور و پله‌برقی فعالیت می‌کند.' : 'Iliana Lift is the trade name of Asansazan Azar Barzin, working with lifts and escalators.'}</p>
        </div>
      </section>
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {items.map(({ icon: Icon, title, body }) => (
            <article key={title} className="card space-y-3 p-6">
              <Icon className="h-7 w-7 text-[#a17a43]" />
              <h2 className="font-bold">{title}</h2>
              <p className="text-sm leading-7 text-slate-600">{body}</p>
            </article>
          ))}
        </div>
        <button type="button" className="btn-primary" onClick={() => onNavigate({ name: 'contact' })}>{fa ? 'تماس با ما' : 'Contact us'}</button>
      </div>
    </div>
  );
}
