import { Building2, DraftingCompass, Handshake, Phone, Wrench, Mail, Instagram, Youtube } from 'lucide-react';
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
  const identity = [
    [fa ? 'نام تجاری' : 'Trade name', 'Iliana Lift / ایلیانا لیفت'],
    [fa ? 'نام حقوقی' : 'Legal name', 'شرکت آسان‌سازان آذر برزین'],
    [fa ? 'وب‌سایت' : 'Website', 'IlianaLift.ir'],
    [fa ? 'حوزه فعالیت' : 'Industry', fa ? 'آسانسور و پله‌برقی' : 'Elevators & escalators'],
  ];
  const contacts = [
    { label: fa ? 'ایمیل' : 'Email', value: 'info@ilianalift.ir', href: 'mailto:info@ilianalift.ir', icon: Mail },
    { label: 'Instagram', value: '@iliana_lift', href: 'https://www.instagram.com/iliana_lift', icon: Instagram },
    { label: 'X (Twitter)', value: 'x.com/IlianaLift', href: 'https://x.com/IlianaLift', icon: null },
    { label: 'YouTube', value: '@iliana.lift', href: 'https://www.youtube.com/@iliana.lift', icon: Youtube },
  ];
  return (
    <div className="bg-[#f4f3ef] text-[#122330]">
      <section className="bg-[#071b29] px-4 py-14 text-white sm:px-6">
        <div className="mx-auto max-w-5xl space-y-4">
          <p className="text-xs font-bold tracking-[.18em] text-[#d9bd8c]">{fa ? 'معرفی شرکت' : 'COMPANY PROFILE'}</p>
          <h1 className="text-3xl font-black sm:text-4xl">{fa ? 'درباره ایلیانا لیفت' : 'About Iliana Lift'}</h1>
          <p className="max-w-2xl leading-8 text-slate-300">{fa ? 'ایلیانا لیفت نام تجاری شرکت آسان‌سازان آذر برزین است و در حوزه طراحی، تأمین، نصب و نگهداری آسانسور و پله‌برقی فعالیت می‌کند.' : 'Iliana Lift is the trade name of Asan-Sazan Azar Barzin, working in elevator and escalator design, supply, installation and maintenance.'}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#d7b77e] px-5 py-3 text-sm font-bold text-[#142a37]" onClick={() => onNavigate({ name: 'contact' })}><Phone className="h-4 w-4"/>{fa ? 'تماس و درخواست مشاوره' : 'Contact & consultation'}</button>
            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-bold text-white hover:bg-white/10" onClick={() => onNavigate({ name: 'partnerRegister' })}><Handshake className="h-4 w-4"/>{fa ? 'ثبت‌نام همکاران و پیمانکاران' : 'Partner & contractor registration'}</button>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6">
        <section aria-labelledby="company-identity" className="rounded-2xl border border-[#e3ded3] bg-white p-6 shadow-[0_8px_24px_rgba(18,43,58,.04)] sm:p-8">
          <h2 id="company-identity" className="text-xl font-black text-[#142b39]">{fa ? 'اطلاعات هویتی شرکت' : 'Company identity'}</h2>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            {identity.map(([label, value]) => <div key={label} className="rounded-xl bg-[#f7f6f2] p-4">
              <dt className="text-xs font-semibold text-slate-500">{label}</dt>
              <dd className="mt-2 font-bold text-[#17384a]" dir={value === 'IlianaLift.ir' ? 'ltr' : undefined}>{value}</dd>
            </div>)}
          </dl>
        </section>
        <section aria-labelledby="company-contact-links" className="rounded-2xl border border-[#e3ded3] bg-white p-6 shadow-[0_8px_24px_rgba(18,43,58,.04)] sm:p-8">
          <h2 id="company-contact-links" className="text-xl font-black text-[#142b39]">{fa ? 'راه‌های ارتباطی و شبکه‌های اجتماعی' : 'Contact & social media'}</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {contacts.map(({ label, value, href, icon: Icon }) => (
              <a key={label} href={href} target={href.startsWith('mailto:') ? undefined : '_blank'} rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'} className="flex min-h-16 items-center gap-3 rounded-xl bg-[#f7f6f2] p-4 transition hover:bg-[#eee9df]">
                {Icon ? <Icon className="h-5 w-5 shrink-0 text-[#9a7542]"/> : <span aria-hidden="true" className="w-5 shrink-0 text-center font-black text-[#9a7542]">X</span>}
                <span className="min-w-0"><span className="block text-xs font-semibold text-slate-500">{label}</span><span className="mt-1 block break-all font-bold text-[#17384a]" dir="ltr">{value}</span></span>
              </a>
            ))}
          </div>
        </section>
        <section className="grid gap-4 md:grid-cols-3">
          {items.map(({ icon: Icon, title, body }) => (
            <article key={title} className="card space-y-3 p-6">
              <Icon className="h-7 w-7 text-[#a17a43]" />
              <h2 className="font-bold">{title}</h2>
              <p className="text-sm leading-7 text-slate-600">{body}</p>
            </article>
          ))}
        </section>
        <section className="rounded-2xl bg-[#eae6dc] p-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8">
          <div>
            <h2 className="text-xl font-black text-[#142b39]">{fa ? 'همکاری در پروژه‌های آسانسور و پله‌برقی' : 'Work with Iliana Lift'}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">{fa ? 'همکاران فنی و پیمانکاران می‌توانند درخواست همکاری خود را ثبت کنند. دسترسی به فضای اختصاصی پس از بررسی و تأیید مدیر فعال می‌شود.' : 'Technical partners and contractors can submit an application. Workspace access is enabled after administrator review and approval.'}</p>
          </div>
          <button type="button" className="mt-5 inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#122b3a] px-5 py-3 text-sm font-bold text-white sm:mt-0" onClick={() => onNavigate({ name: 'partnerRegister' })}><Handshake className="h-4 w-4"/>{fa ? 'ثبت‌نام همکاری' : 'Apply to partner'}</button>
        </section>
      </div>
    </div>
  );
}
