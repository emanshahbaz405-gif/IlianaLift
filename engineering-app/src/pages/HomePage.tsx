import { ArrowLeft, ArrowUpRight, Ruler, Settings2, Save, ShieldCheck, Wrench, Building2, DraftingCompass } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { useAuth } from '@/auth/useAuth';
import { CATEGORIES, type ElevatorCategory } from '@/lib/elevatorCatalog';
import type { View } from '@/lib/view';
import { ConsultationForm } from '@/components/ConsultationForm';

interface HomePageProps {
  onNavigate: (view: View) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const isFa = lang === 'fa';
  const BackArrow = isFa ? ArrowLeft : ArrowUpRight;

  const startDesign = (category: ElevatorCategory) => {
    onNavigate({ name: 'designer', target: { mode: 'create', category } });
  };
  const openWorkspace = () => {
    onNavigate(user ? { name: 'cadWorkspace' } : { name: 'auth', next: { name: 'cadWorkspace' } });
  };

  const services = [
    {
      icon: DraftingCompass,
      number: '01',
      title: isFa ? 'طراحی و مهندسی' : 'Design & engineering',
      body: isFa ? 'طراحی فنی آسانسور و پله‌برقی، بررسی مشخصات پروژه و آماده‌سازی مستندات مهندسی.' : 'Technical elevator and escalator design, project specification review and engineering documentation.',
    },
    {
      icon: Building2,
      number: '02',
      title: isFa ? 'تأمین، نصب و راه‌اندازی' : 'Supply, installation & commissioning',
      body: isFa ? 'همراهی پروژه از انتخاب تجهیزات تا نصب، مونتاژ و تحویل سیستم.' : 'Project support from equipment selection through installation, assembly and handover.',
    },
    {
      icon: Wrench,
      number: '03',
      title: isFa ? 'سرویس و نگهداری' : 'Service & maintenance',
      body: isFa ? 'رسیدگی دوره‌ای، عیب‌یابی و خدمات نگهداری برای عملکرد مطمئن تجهیزات.' : 'Periodic service, troubleshooting and maintenance for dependable equipment operation.',
    },
  ];

  const steps = [
    { icon: Settings2, title: isFa ? 'تعریف مشخصات' : 'Define requirements', body: isFa ? 'نوع سیستم، ظرفیت، سرعت و شرایط پروژه را مشخص کنید.' : 'Set the system type, capacity, speed and project conditions.' },
    { icon: Ruler, title: isFa ? 'طراحی و بررسی' : 'Design & review', body: isFa ? 'پارامترها را تنظیم کنید و نتیجه طراحی را مرحله‌به‌مرحله بررسی کنید.' : 'Configure parameters and review the design step by step.' },
    { icon: Save, title: isFa ? 'ذخیره پروژه' : 'Save your project', body: isFa ? 'پروژه را ذخیره کنید و برای ادامه کار به آن بازگردید.' : 'Save the project and return to it whenever you need.' },
  ];

  return (
    <div className="overflow-hidden bg-[#f4f3ef] text-[#122330]">
      <section className="relative isolate overflow-hidden bg-[#071b29] text-white">
        <div className="pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px)', backgroundSize: '56px 56px' }} />
        <div className="pointer-events-none absolute -top-40 end-0 h-[34rem] w-[34rem] rounded-full bg-[#c99a4a]/20 blur-[100px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-48 start-0 h-[30rem] w-[30rem] rounded-full bg-cyan-700/20 blur-[100px]" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 md:pb-28 md:pt-24 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
          <div className="animate-fade-up space-y-7">
            <div className="inline-flex items-center gap-3 rounded-full border border-[#d7b16d]/40 bg-[#d7b16d]/10 px-4 py-2 text-xs font-semibold tracking-wide text-[#f0d7a6]">
              <span className="h-2 w-2 rounded-full bg-[#d7b16d]" />
              {isFa ? 'راهکارهای مهندسی و جابه‌جایی عمودی' : 'Engineering vertical transportation'}
            </div>
            <div className="space-y-5">
              <h1 className="max-w-3xl text-4xl font-black leading-[1.35] tracking-tight sm:text-5xl lg:text-[3.55rem]">
                {isFa ? <>مهندسی دقیق،<br /><span className="text-[#d7b16d]">حرکت مطمئن</span> در هر طبقه</> : <>Precision engineering.<br /><span className="text-[#d7b16d]">Reliable movement</span> on every floor.</>}
              </h1>
              <p className="max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                {isFa
                  ? 'ایلیانا لیفت؛ همراه پروژه‌های آسانسور و پله‌برقی از طراحی و انتخاب تجهیزات تا نصب، راه‌اندازی و نگهداری.'
                  : 'Iliana Lift supports elevator and escalator projects from engineering and equipment selection to installation, commissioning and maintenance.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button type="button" onClick={() => startDesign('passenger')} className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#d7b16d] px-6 py-3 text-sm font-bold text-[#13232e] shadow-[0_12px_35px_rgba(215,177,109,.18)] transition hover:-translate-y-0.5 hover:bg-[#e6c58c]">
                {isFa ? 'شروع طراحی آسانسور' : 'Start elevator design'}
                <BackArrow className="h-4 w-4" />
              </button>
              <button type="button" onClick={openWorkspace} className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-[#d7b16d]/70 hover:bg-white/10">
                <DraftingCompass className="h-4 w-4 text-[#e2c48e]" />
                {isFa ? 'ورود به محیط مهندسی' : 'Open engineering workspace'}
              </button>
            </div>
            <div className="flex flex-wrap gap-x-7 gap-y-3 border-t border-white/10 pt-6 text-sm text-slate-300">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#d7b16d]" />{isFa ? 'طراحی مهندسی' : 'Engineering design'}</span>
              <span className="inline-flex items-center gap-2"><Building2 className="h-4 w-4 text-[#d7b16d]" />{isFa ? 'نصب و اجرا' : 'Installation'}</span>
              <span className="inline-flex items-center gap-2"><Wrench className="h-4 w-4 text-[#d7b16d]" />{isFa ? 'خدمات پس از فروش' : 'After-sales service'}</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[570px] animate-fade-up" style={{ animationDelay: '120ms' }}>
            <div className="absolute -inset-5 rounded-[2.5rem] border border-[#d7b16d]/15" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-[#163448] via-[#0d2636] to-[#081722] p-4 shadow-[0_35px_90px_rgba(0,0,0,.35)] sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[10px] font-bold tracking-[.24em] text-[#d7b16d]">ILIANA LIFT / ENGINEERING</p>
                  <p className="mt-1 text-sm font-semibold text-white">{isFa ? 'نمای مهندسی سیستم آسانسور' : 'Elevator system overview'}</p>
                </div>
                <span className="rounded-lg border border-[#d7b16d]/30 bg-[#d7b16d]/10 px-3 py-1.5 text-[10px] font-semibold text-[#e8c98f]">CAD / 3D</span>
              </div>
              <svg viewBox="0 0 560 430" className="mt-3 w-full" role="img" aria-label={isFa ? 'نمای شماتیک چاه و کابین آسانسور' : 'Schematic elevator shaft and car'}>
                <defs>
                  <linearGradient id="shaftFill" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#31566a" stopOpacity=".45" />
                    <stop offset="1" stopColor="#0b1c28" stopOpacity=".12" />
                  </linearGradient>
                  <linearGradient id="carFill" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#e0c18a" stopOpacity=".42" />
                    <stop offset="1" stopColor="#b58a4b" stopOpacity=".12" />
                  </linearGradient>
                </defs>
                <g stroke="#8aa7b5" strokeOpacity=".24" strokeWidth="1">
                  {Array.from({ length: 8 }, (_, i) => <line key={'h'+i} x1="32" y1={54+i*43} x2="528" y2={54+i*43} />)}
                  {Array.from({ length: 10 }, (_, i) => <line key={'v'+i} x1={42+i*52} y1="28" x2={42+i*52} y2="388" />)}
                </g>
                <g fill="none" stroke="#9bb6c3" strokeWidth="2">
                  <path d="M142 50 L362 18 L478 82 L478 354 L362 402 L142 370 Z" strokeOpacity=".75" />
                  <path d="M142 50 L142 370 M362 18 L362 402 M478 82 L478 354" strokeOpacity=".65" />
                  <path d="M142 50 L258 112 L478 82 M142 370 L258 308 L478 354" strokeOpacity=".45" />
                  <path d="M258 112 L258 308 M258 112 L478 82 M258 308 L478 354" strokeOpacity=".35" />
                </g>
                <g stroke="#d7b16d" strokeWidth="3" fill="none">
                  <path d="M185 60 L185 358 M345 36 L345 390" />
                  <path d="M198 65 L198 354 M332 40 L332 385" strokeOpacity=".42" strokeWidth="1.5" />
                </g>
                <g>
                  <path d="M222 182 L328 167 L393 204 L393 292 L328 315 L222 292 Z" fill="url(#carFill)" stroke="#e3c58f" strokeWidth="2.5" />
                  <path d="M222 182 L328 167 L328 274 L222 292 Z" fill="#d7b16d" fillOpacity=".10" stroke="#e3c58f" strokeOpacity=".7" />
                  <path d="M328 167 L393 204 L393 292 L328 274 Z" fill="#e7ca96" fillOpacity=".16" stroke="#e3c58f" strokeOpacity=".7" />
                  <path d="M242 198 L311 188 L311 267 L242 278 Z" fill="#0c2534" fillOpacity=".75" stroke="#e3c58f" strokeOpacity=".7" />
                  <path d="M318 188 L373 218 L373 277 L318 263 Z" fill="#0c2534" fillOpacity=".65" stroke="#e3c58f" strokeOpacity=".7" />
                  <path d="M222 182 L288 220 L393 204" fill="none" stroke="#f1d8a8" strokeWidth="1.5" />
                  <circle cx="288" cy="220" r="4" fill="#f1d8a8" />
                </g>
                <g fill="none" stroke="#7fc2d3" strokeWidth="1.5" strokeDasharray="5 6" opacity=".8">
                  <path d="M288 40 L288 158" />
                  <path d="M112 235 L210 235" />
                  <path d="M404 240 L492 240" />
                </g>
                <g fill="#c5d6dd" fontSize="11" fontFamily="Arial, sans-serif">
                  <text x="34" y="229">{isFa ? 'ریل راهنما' : 'GUIDE RAIL'}</text>
                  <text x="414" y="230">{isFa ? 'کابین' : 'CAR'}</text>
                  <text x="288" y="30" textAnchor="middle">{isFa ? 'سیستم تعلیق' : 'SUSPENSION'}</text>
                  <text x="280" y="414" textAnchor="middle" fill="#d7b16d" letterSpacing="3">VERTICAL TRANSPORT SYSTEM</text>
                </g>
              </svg>
              <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-4">
                <div className="rounded-xl bg-white/[.04] p-3"><p className="text-[10px] text-slate-400">{isFa ? 'طراحی' : 'DESIGN'}</p><p className="mt-1 text-xs font-semibold text-white">{isFa ? 'پارامتریک' : 'Parametric'}</p></div>
                <div className="rounded-xl bg-white/[.04] p-3"><p className="text-[10px] text-slate-400">{isFa ? 'محاسبات' : 'ANALYSIS'}</p><p className="mt-1 text-xs font-semibold text-white">{isFa ? 'مهندسی' : 'Engineering'}</p></div>
                <div className="rounded-xl bg-white/[.04] p-3"><p className="text-[10px] text-slate-400">{isFa ? 'مستندات' : 'OUTPUT'}</p><p className="mt-1 text-xs font-semibold text-white">{isFa ? 'پروژه‌محور' : 'Project-based'}</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#e4e0d7] bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-7 sm:px-6 md:grid-cols-3">
          {services.map((service) => (
            <div key={service.number} className="flex items-start gap-4 px-2 py-2">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f4efe5] text-[#9b7138]"><service.icon className="h-5 w-5" /></span>
              <div>
                <p className="text-[10px] font-bold tracking-[.18em] text-[#a17a43]">{service.number}</p>
                <h2 className="mt-1 text-base font-bold text-[#142b39]">{service.title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">{service.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[.2em] text-[#a17a43]">{isFa ? 'راهکارهای ایلیانا لیفت' : 'ILIANA LIFT SOLUTIONS'}</p>
            <h2 className="mt-3 text-3xl font-black leading-tight text-[#122b3a] sm:text-4xl">{isFa ? 'برای هر پروژه، راهکار متناسب' : 'A considered solution for every project'}</h2>
            <p className="mt-4 leading-8 text-slate-600">{isFa ? 'نوع کاربری و نیاز پروژه را انتخاب کنید تا مسیر طراحی و بررسی مشخصات را آغاز کنید.' : 'Choose the application and project requirements to begin configuring and reviewing your system.'}</p>
          </div>
          <button type="button" onClick={() => startDesign('passenger')} className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-[#c7a46b] px-5 py-3 text-sm font-bold text-[#76572d] transition hover:bg-[#f5eddf] md:self-auto">
            {isFa ? 'ورود به طراحی' : 'Go to design'}
            <BackArrow className="h-4 w-4" />
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CATEGORIES.map((category, index) => (
            <button key={category} type="button" onClick={() => startDesign(category)} className="group relative min-h-48 overflow-hidden rounded-2xl border border-[#e1ddd4] bg-white p-6 text-start shadow-[0_8px_24px_rgba(18,43,58,.04)] transition duration-300 hover:-translate-y-1 hover:border-[#c7a46b] hover:shadow-[0_18px_40px_rgba(18,43,58,.09)]">
              <span className="absolute -end-8 -top-10 h-32 w-32 rounded-full bg-[#f5efe4] transition duration-300 group-hover:scale-125" />
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#122b3a] text-[#e1c18b]"><Ruler className="h-5 w-5" /></span>
              <p className="relative mt-6 text-base font-bold text-[#142b39]">{t(`category.${category}`)}</p>
              <p className="relative mt-2 text-sm leading-6 text-slate-500">{t(`category.${category}.desc`)}</p>
              <span className="absolute bottom-5 end-5 text-xs font-bold text-[#a17a43]">{String(index + 1).padStart(2, '0')}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-bold tracking-[.2em] text-[#a17a43]">{isFa ? 'فرآیند همکاری' : 'HOW WE WORK'}</p>
            <h2 className="mt-3 text-3xl font-black text-[#122b3a] sm:text-4xl">{isFa ? 'از نیاز پروژه تا راه‌اندازی' : 'From project brief to commissioning'}</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step.title} className="relative rounded-2xl border border-[#e6e2d9] bg-[#faf9f6] p-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black tracking-[.18em] text-[#a17a43]">STEP / 0{index + 1}</span>
                  <step.icon className="h-6 w-6 text-[#a17a43]" />
                </div>
                <h3 className="mt-8 text-xl font-bold text-[#142b39]">{step.title}</h3>
                <p className="mt-3 leading-7 text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#0b2332] py-16 text-white sm:py-20">
        <div className="pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-20" aria-hidden="true" style={{ backgroundImage: 'linear-gradient(rgba(215,177,109,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(215,177,109,.4) 1px, transparent 1px)', backgroundSize: '42px 42px', maskImage: 'linear-gradient(to left, black, transparent)' }} />
        <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[.2em] text-[#d7b16d]">{isFa ? 'محیط مهندسی ایلیانا' : 'ILIANA ENGINEERING WORKSPACE'}</p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">{isFa ? 'طراحی را از مشخصات تا مدل دنبال کنید' : 'Take your design from specifications to model'}</h2>
            <p className="mt-4 leading-8 text-slate-300">{isFa ? 'در محیط مهندسی، پروژه‌های خود را ایجاد و مدیریت کنید و مسیر توسعه ابزارهای طراحی و محاسبات را دنبال کنید.' : 'Create and manage projects in the engineering workspace as the design and calculation tools continue to evolve.'}</p>
          </div>
          <button type="button" onClick={openWorkspace} className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-[#d7b16d] px-6 py-3 text-sm font-bold text-[#13232e] transition hover:-translate-y-0.5 hover:bg-[#e6c58c]">
            {isFa ? 'ورود به محیط مهندسی' : 'Enter engineering workspace'}
            <BackArrow className="h-4 w-4" />
          </button>
        </div>
      </section>
      <section id="commercial" className="scroll-mt-24 bg-[#f4f3ef] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-9 max-w-3xl">
            <p className="text-xs font-bold tracking-[.2em] text-[#a17a43]">{isFa ? 'خدمات تجاری ایلیانا لیفت' : 'ILIANA LIFT COMMERCIAL SERVICES'}</p>
            <h2 className="mt-3 text-3xl font-black text-[#122b3a] sm:text-4xl">{isFa ? 'از استعلام قیمت تا پشتیبانی پروژه' : 'From quotation to project support'}</h2>
            <p className="mt-4 leading-8 text-slate-600">{isFa ? 'برای دریافت پیشنهاد فنی و مالی، سفارش خدمات یا پیگیری پروژه، مسیر مناسب را انتخاب کنید. درخواست مشاوره بدون ساخت حساب قابل ثبت است.' : 'Request a technical and commercial quotation, arrange a service, or follow up on a project. Consultation requests do not require an account.'}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {title: isFa ? 'استعلام قیمت و پیش‌فاکتور' : 'Price inquiry & quotation', body: isFa ? 'مشخصات پروژه را ارسال کنید تا برای بررسی و تهیه پیشنهاد با شما تماس بگیریم.' : 'Send your project requirements for review and a tailored quotation.', action: isFa ? 'ثبت درخواست مشاوره' : 'Request consultation', target: 'consultation'},
              {title: isFa ? 'سفارش نصب و اجرا' : 'Installation & commissioning', body: isFa ? 'برای تأمین تجهیزات، نصب، مونتاژ و راه‌اندازی آسانسور یا پله‌برقی درخواست ثبت کنید.' : 'Enquire about equipment supply, installation, assembly and commissioning.', action: isFa ? 'دریافت مشاوره' : 'Get advice', target: 'consultation'},
              {title: isFa ? 'سرویس و خدمات پس از فروش' : 'Maintenance & after-sales', body: isFa ? 'برای سرویس دوره‌ای، تعمیرات و پشتیبانی تجهیزات با واحد خدمات در ارتباط باشید.' : 'Contact our team for periodic maintenance, repairs and equipment support.', action: isFa ? 'ثبت درخواست خدمات' : 'Request service', target: 'consultation'},
            ].map((item) => <article key={item.title} className="flex h-full flex-col rounded-2xl border border-[#e3ded3] bg-white p-6 shadow-[0_8px_24px_rgba(18,43,58,.04)]">
              <h3 className="text-lg font-bold text-[#142b39]">{item.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">{item.body}</p>
              <a href="#consultation" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#122b3a] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1b4054]">{item.action}</a>
            </article>)}
          </div>
        </div>
      </section>
      <ConsultationForm />
      <section className="bg-white py-12"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6"><div><h2 className="text-xl font-bold text-[#122b3a]">{isFa?'به شبکه همکاران ایلیانا لیفت بپیوندید':'Join the Iliana Lift partner network'}</h2><p className="mt-1 text-sm text-slate-600">{isFa?'درخواست همکاری ثبت کنید و پس از تأیید به پروژه‌های تخصیص‌یافته دسترسی داشته باشید.':'Apply for partner access to projects assigned by our team.'}</p></div><button type="button" onClick={()=>onNavigate({name:'partnerRegister'})} className="btn-primary">{isFa?'ثبت‌نام همکاران':'Partner registration'}</button></div></section>
    </div>
  );
}
