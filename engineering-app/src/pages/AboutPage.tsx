import {
  ArrowLeft, ArrowUpRight, Building2, CheckCircle2, DraftingCompass,
  Handshake, Mail, MapPin, Phone, ShieldCheck, Wrench, Instagram, Youtube,
} from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { View } from '@/lib/view';

export function AboutPage({ onNavigate }: { onNavigate: (view: View) => void }) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const Arrow = fa ? ArrowLeft : ArrowUpRight;

  const capabilities = [
    {
      icon: DraftingCompass,
      number: '01',
      title: fa ? 'طراحی و مهندسی' : 'Engineering & design',
      body: fa
        ? 'بررسی شرایط ساختمان، نیاز بهره‌برداری و مشخصات فنی؛ انتخاب و طراحی راهکار متناسب با پروژه.'
        : 'Assessing building conditions, operational needs and technical requirements to shape the right solution.',
      points: fa ? ['بررسی و امکان‌سنجی پروژه', 'انتخاب سیستم و ظرفیت', 'تهیه مشخصات فنی'] : ['Project assessment', 'System and capacity selection', 'Technical specifications'],
    },
    {
      icon: Building2,
      number: '02',
      title: fa ? 'تأمین، نصب و راه‌اندازی' : 'Supply, installation & commissioning',
      body: fa
        ? 'هماهنگی تأمین تجهیزات و اجرای مراحل نصب و مونتاژ تا راه‌اندازی و تحویل سامانه.'
        : 'Coordinated equipment supply and installation, from assembly through commissioning and handover.',
      points: fa ? ['تأمین تجهیزات', 'نصب و مونتاژ', 'راه‌اندازی و تحویل'] : ['Equipment supply', 'Installation and assembly', 'Commissioning and handover'],
    },
    {
      icon: Wrench,
      number: '03',
      title: fa ? 'نگهداری و نوسازی' : 'Maintenance & modernization',
      body: fa
        ? 'خدمات دوره‌ای، عیب‌یابی و تعمیر با هدف حفظ ایمنی، قابلیت اطمینان و کیفیت عملکرد تجهیزات.'
        : 'Planned maintenance, troubleshooting and repairs to support safety, reliability and equipment performance.',
      points: fa ? ['سرویس و بازدید دوره‌ای', 'عیب‌یابی و تعمیر', 'بهسازی و نوسازی'] : ['Preventive maintenance', 'Troubleshooting and repair', 'Upgrades and modernization'],
    },
  ];

  const principles = [
    { icon: ShieldCheck, title: fa ? 'ایمنی در اولویت' : 'Safety first', body: fa ? 'توجه به الزامات فنی و ایمنی در تصمیم‌های طراحی و اجرا.' : 'Technical and safety requirements guide design and delivery decisions.' },
    { icon: DraftingCompass, title: fa ? 'تصمیم‌گیری مهندسی' : 'Engineering-led', body: fa ? 'راهکارها بر پایه شرایط واقعی ساختمان و نیاز بهره‌برداری انتخاب می‌شوند.' : 'Solutions are shaped around actual building conditions and operational needs.' },
    { icon: Handshake, title: fa ? 'همراهی در چرخه عمر' : 'Lifecycle partnership', body: fa ? 'ارتباط با کارفرما از مشاوره و اجرا تا نگهداری و پشتیبانی ادامه دارد.' : 'Supporting customers from consultation and delivery through maintenance.' },
  ];

  const contacts = [
    { label: fa ? 'تماس مستقیم' : 'Call us', value: '09126030734', href: 'tel:09126030734', icon: Phone },
    { label: fa ? 'تماس مستقیم' : 'Call us', value: '09193080834', href: 'tel:09193080834', icon: Phone },
    { label: 'Instagram', value: '@iliana_lift', href: 'https://www.instagram.com/iliana_lift', icon: Instagram },
    { label: 'YouTube', value: '@iliana.lift', href: 'https://www.youtube.com/@iliana.lift', icon: Youtube },
    { label: 'X', value: 'x.com/IlianaLift', href: 'https://x.com/IlianaLift', icon: null },
    { label: fa ? 'ایمیل' : 'Email', value: 'info@ilianalift.ir', href: 'mailto:info@ilianalift.ir', icon: Mail },
  ];

  const identity = [
    [fa ? 'نام تجاری' : 'Trade name', 'Iliana Lift / ایلیانا لیفت'],
    [fa ? 'نام حقوقی' : 'Legal entity', 'شرکت آسان‌سازان آذر برزین'],
    [fa ? 'حوزه فعالیت' : 'Industry', fa ? 'آسانسور و پله‌برقی' : 'Elevators & escalators'],
    [fa ? 'وب‌سایت' : 'Website', 'ilianalift.ir'],
  ];

  return (
    <div className="overflow-hidden bg-[#f5f6f6] text-[#142b39]">
      <section className="relative isolate overflow-hidden bg-[#071b29] text-white">
        <div className="pointer-events-none absolute inset-0 opacity-[.12]" aria-hidden="true" style={{ backgroundImage: 'linear-gradient(rgba(185,205,216,.45) 1px, transparent 1px), linear-gradient(90deg, rgba(185,205,216,.45) 1px, transparent 1px)', backgroundSize: '44px 44px' }} />
        <div className="pointer-events-none absolute -top-40 end-[-8rem] h-[34rem] w-[34rem] rounded-full bg-[#b58b51]/20 blur-[110px]" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.05fr_.95fr]">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#d7b77e]/30 bg-white/[.04] px-4 py-2 text-[11px] font-bold tracking-[.16em] text-[#e2c48e]">
              <span className="h-2 w-2 rounded-full bg-[#d7b77e]" />
              {fa ? 'معرفی شرکت · پروفایل سازمانی' : 'COMPANY PROFILE · ILIANA LIFT'}
            </p>
            <h1 className="mt-7 text-4xl font-black leading-[1.45] tracking-tight sm:text-5xl">
              {fa ? <>مهندسی حرکت،<br /><span className="text-[#d9bd8c]">از ایده تا بهره‌برداری</span></> : <>Engineering movement,<br /><span className="text-[#d9bd8c]">from concept to operation.</span></>}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              {fa
                ? 'ایلیانا لیفت نام تجاری شرکت آسان‌سازان آذر برزین است؛ همراه پروژه‌های ساختمانی در طراحی، تأمین، نصب و نگهداری آسانسور و پله‌برقی، با تمرکز بر راهکار مهندسی و کیفیت اجرا.'
                : 'Iliana Lift is the trade name of Asan-Sazan Azar Barzin, supporting building projects through elevator and escalator design, supply, installation and maintenance—with an engineering-led approach to delivery.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => onNavigate({ name: 'contact' })} className="inline-flex min-h-12 items-center gap-3 rounded-xl bg-[#d7b77e] px-5 py-3 text-sm font-extrabold text-[#142a37] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#e8cca0]">
                {fa ? 'درخواست مشاوره و استعلام' : 'Request consultation'}
                <Arrow className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => onNavigate({ name: 'services' })} className="inline-flex min-h-12 items-center gap-3 rounded-xl border border-white/20 bg-white/[.04] px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">
                {fa ? 'مشاهده خدمات' : 'Explore services'}
                <Arrow className="h-4 w-4 text-[#d7b77e]" />
              </button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -inset-4 rounded-[2rem] border border-[#d7b77e]/20" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[1.5rem] border border-white/15 bg-[#102c3d] p-5 shadow-[0_35px_90px_rgba(0,0,0,.35)] sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[10px] font-bold tracking-[.2em] text-[#d7b77e]">ILIANA / ENGINEERING</p>
                  <p className="mt-1 text-sm font-bold text-white">{fa ? 'رویکرد یکپارچه پروژه' : 'Integrated project approach'}</p>
                </div>
                <DraftingCompass className="h-6 w-6 text-[#d7b77e]" />
              </div>
              <div className="relative mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#0a2231] p-4">
                <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(rgba(163,190,202,.22) 1px, transparent 1px), linear-gradient(90deg, rgba(163,190,202,.22) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
                <svg viewBox="0 0 520 310" className="relative w-full" role="img" aria-label={fa ? 'نمای شماتیک سامانه آسانسور' : 'Elevator system schematic'}>
                  <defs>
                    <linearGradient id="aboutShaft" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#80a4b4" stopOpacity=".25"/><stop offset="1" stopColor="#183b4e" stopOpacity=".06"/></linearGradient>
                    <linearGradient id="aboutCar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e4c998" stopOpacity=".5"/><stop offset="1" stopColor="#a77c43" stopOpacity=".15"/></linearGradient>
                  </defs>
                  <g stroke="#86a8b8" strokeOpacity=".16" strokeWidth="1">{Array.from({length:8},(_,i)=><line key={'h'+i} x1="12" y1={24+i*38} x2="508" y2={24+i*38}/>)}{Array.from({length:12},(_,i)=><line key={'v'+i} x1={20+i*43} y1="10" x2={20+i*43} y2="300"/>)}</g>
                  <g fill="url(#aboutShaft)" stroke="#9bb7c4" strokeWidth="2"><path d="M142 48 L304 18 L430 88 L430 254 L304 290 L142 220 Z"/><path d="M142 48 L142 220 L304 290 L304 116 Z" fillOpacity=".22"/><path d="M304 18 L304 116 L430 88 M304 116 L304 290" fill="none"/></g>
                  <g fill="none" stroke="#d7b77e" strokeWidth="3"><path d="M178 56 L178 230 M291 28 L291 276"/><path d="M191 62 L191 235 M278 31 L278 270" strokeOpacity=".35" strokeWidth="1.5"/></g>
                  <g fill="url(#aboutCar)" stroke="#e4c998" strokeWidth="2"><path d="M220 137 L300 122 L364 157 L364 226 L300 250 L220 212 Z"/><path d="M220 137 L300 122 L300 194 L220 212 Z" fillOpacity=".75"/><path d="M300 122 L364 157 L364 226 L300 194 Z" fillOpacity=".45"/><path d="M237 150 L285 141 L285 194 L237 204 Z" fill="#0b2635" fillOpacity=".8" strokeOpacity=".65"/></g>
                  <g fill="none" stroke="#83c2d0" strokeWidth="1.5" strokeDasharray="5 6"><path d="M258 24 L258 110"/><path d="M64 178 L204 178"/><path d="M374 190 L478 190"/></g>
                  <g fill="#c6d6dd" fontSize="10" fontFamily="Arial,sans-serif"><text x="258" y="16" textAnchor="middle">{fa?'سیستم تعلیق':'SUSPENSION'}</text><text x="18" y="170">{fa?'ریل راهنما':'GUIDE RAIL'}</text><text x="390" y="182">{fa?'کابین':'CAR'}</text><text x="260" y="302" textAnchor="middle" fill="#d7b77e" letterSpacing="2">VERTICAL TRANSPORT SYSTEM</text></g>
                </svg>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[fa ? 'طراحی' : 'DESIGN', fa ? 'اجرا' : 'DELIVERY', fa ? 'نگهداری' : 'CARE'].map((label, index) => (
                  <div key={label} className="rounded-lg border border-white/10 bg-white/[.04] px-2 py-3 text-center">
                    <p className="text-[9px] font-bold tracking-wider text-[#d7b77e]">0{index + 1}</p>
                    <p className="mt-1 text-xs font-bold text-slate-200">{label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[10px] leading-5 text-slate-400">{fa ? 'تصویر شماتیک مفهومی؛ نه تصویر یک پروژه اجراشده' : 'Illustrative schematic — not a photograph of a completed project.'}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-0 px-4 py-6 sm:px-6 sm:grid-cols-3">
          {principles.map(({ icon: Icon, title, body }, index) => (
            <div key={title} className={'flex items-start gap-4 px-3 py-4 sm:px-6 ' + (index ? 'sm:border-s sm:border-slate-200' : '')}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f3eee5] text-[#9b7541]"><Icon className="h-5 w-5" /></span>
              <div><h2 className="font-extrabold text-[#17384a]">{title}</h2><p className="mt-1.5 text-sm leading-6 text-slate-600">{body}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-[10px] font-extrabold tracking-[.2em] text-[#a17a43]">{fa ? 'حوزه‌های تخصصی' : 'WHAT WE DO'}</p>
            <h2 className="mt-2 text-2xl font-black text-[#142b39] sm:text-3xl">{fa ? 'از طراحی تا پشتیبانی' : 'From engineering to long-term care'}</h2>
          </div>
          <p className="max-w-xl text-sm leading-7 text-slate-600">{fa ? 'خدمات ایلیانا لیفت در سه محور مکمل ارائه می‌شود تا مسیر پروژه برای کارفرما روشن و هماهنگ باشد.' : 'Our services are organized around three connected stages, giving customers a clear and coordinated project path.'}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {capabilities.map(({ icon: Icon, number, title, body, points }) => (
            <article key={number} className="group rounded-2xl border border-[#e1e6e8] bg-white p-6 shadow-[0_8px_24px_rgba(18,43,58,.035)] transition duration-300 hover:-translate-y-1 hover:border-[#c7a46b] hover:shadow-[0_18px_40px_rgba(18,43,58,.09)] sm:p-7">
              <div className="flex items-center justify-between"><span className="text-xs font-black tracking-[.18em] text-[#b18a51]">{number} / ILIANA</span><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f4f0e8] text-[#98713d]"><Icon className="h-5 w-5" /></span></div>
              <h3 className="mt-6 text-lg font-black text-[#17384a]">{title}</h3>
              <p className="mt-3 min-h-[84px] text-sm leading-7 text-slate-600">{body}</p>
              <ul className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                {points.map(point => <li key={point} className="flex items-center gap-2 text-sm font-semibold text-slate-700"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#a17a43]" />{point}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#eaeef0] py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
          <div>
            <p className="text-[10px] font-extrabold tracking-[.2em] text-[#9a7542]">{fa ? 'مشخصات سازمانی' : 'CORPORATE DETAILS'}</p>
            <h2 className="mt-2 text-2xl font-black text-[#142b39]">{fa ? 'هویت حقوقی و حوزه فعالیت' : 'Company identity & scope'}</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">{fa ? 'اطلاعات رسمی شرکت و حوزه فعالیت آن برای آشنایی کارفرمایان، مشاوران و همکاران پروژه.' : 'Company information for customers, consultants and project partners.'}</p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {identity.map(([label, value]) => <div key={label} className="rounded-xl border border-white bg-white p-5 shadow-sm"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-2 font-extrabold text-[#17384a]" dir={value === 'ilianalift.ir' ? 'ltr' : undefined}>{value}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[.9fr_1.1fr]">
        <div className="rounded-2xl bg-[#0b2332] p-7 text-white sm:p-9">
          <p className="text-[10px] font-extrabold tracking-[.2em] text-[#d7b77e]">{fa ? 'موقعیت دفتر' : 'OFFICE LOCATION'}</p>
          <h2 className="mt-3 text-2xl font-black">{fa ? 'در ارتباط با ایلیانا لیفت' : 'Connect with Iliana Lift'}</h2>
          <p className="mt-4 flex items-start gap-3 text-sm leading-7 text-slate-300"><MapPin className="mt-1 h-5 w-5 shrink-0 text-[#d7b77e]" />{fa ? 'تهران، شهرک اکباتان، میدان هگمتانه، خیابان هگمتانه، بلوک A2' : 'Block A2, Hegmataneh Street, Hegmataneh Square, Ekbatan Town, Tehran, Iran'}</p>
          <a href="https://www.google.com/maps/search/?api=1&query=Hegmataneh+Square+Ekbatan+Tehran+Iran" target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#e2c48e] hover:text-white">{fa ? 'مشاهده موقعیت روی نقشه' : 'View on map'}<Arrow className="h-4 w-4" /></a>
          <button type="button" onClick={() => onNavigate({ name: 'contact' })} className="mt-8 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#d7b77e] px-5 py-3 text-sm font-extrabold text-[#142a37] transition hover:bg-[#e8cca0]">{fa ? 'ثبت درخواست مشاوره' : 'Request a consultation'}<Arrow className="h-4 w-4" /></button>
        </div>
        <div>
          <p className="text-[10px] font-extrabold tracking-[.2em] text-[#a17a43]">{fa ? 'راه‌های ارتباطی' : 'CONTACT CHANNELS'}</p>
          <h2 className="mt-2 text-2xl font-black text-[#142b39]">{fa ? 'با ما در تماس باشید' : 'Get in touch'}</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {contacts.map(({ label, value, href, icon: Icon }) => (
              <a key={label + value} href={href} target={href.startsWith('mailto:') || href.startsWith('tel:') ? undefined : '_blank'} rel={href.startsWith('mailto:') || href.startsWith('tel:') ? undefined : 'noopener noreferrer'} className="flex min-h-[76px] items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#c7a46b] hover:shadow-md">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f4f0e8] text-[#98713d]">{Icon ? <Icon className="h-4 w-4" /> : <span className="font-black">X</span>}</span>
                <span className="min-w-0"><span className="block text-[11px] font-semibold text-slate-500">{label}</span><span className="mt-1 block break-all text-sm font-extrabold text-[#17384a]" dir="ltr">{value}</span></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#102d3e] px-4 py-12 text-white sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div><p className="text-[10px] font-extrabold tracking-[.2em] text-[#d7b77e]">{fa ? 'شبکه همکاری' : 'PARTNER NETWORK'}</p><h2 className="mt-2 text-2xl font-black">{fa ? 'در پروژه‌ها همراه ما باشید' : 'Build with Iliana Lift'}</h2><p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">{fa ? 'متخصصان و پیمانکاران حوزه آسانسور می‌توانند درخواست همکاری ثبت کنند. دسترسی به پنل همکاران پس از بررسی و تأیید مدیر فعال می‌شود.' : 'Elevator specialists and contractors can apply to collaborate. Partner workspace access is enabled after administrator review.'}</p></div>
          <button type="button" onClick={() => onNavigate({ name: 'partnerRegister' })} className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-[#d7b77e] px-5 py-3 text-sm font-extrabold text-[#142a37] transition hover:bg-[#e8cca0]">{fa ? 'ثبت‌نام همکاران' : 'Partner registration'}<Arrow className="h-4 w-4" /></button>
        </div>
      </section>
    </div>
  );
}
