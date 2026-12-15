import {
  ArrowLeft, ArrowUpRight, Box, Building2, CheckCircle2,
  ChevronLeft, DraftingCompass, Layers3, Ruler, ShieldCheck,
  Sparkles, Wrench, Workflow, FileText, Cuboid, Settings2,
} from 'lucide-react';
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
  const DirectionArrow = isFa ? ArrowLeft : ArrowUpRight;

  const startDesign = (category: ElevatorCategory) => {
    onNavigate({ name: 'designer', target: { mode: 'create', category } });
  };
  const openWorkspace = () => {
    onNavigate(user ? { name: 'cadWorkspace' } : { name: 'auth', next: { name: 'cadWorkspace' } });
  };
  const goTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const services = [
    { icon: DraftingCompass, no: '01', title: isFa ? 'طراحی و مهندسی' : 'Engineering & design', body: isFa ? 'بررسی نیاز پروژه، انتخاب سیستم و تدوین مشخصات فنی آسانسور و پله‌برقی.' : 'Project assessment, system selection and technical specification for elevators and escalators.' },
    { icon: Building2, no: '02', title: isFa ? 'تأمین و اجرای پروژه' : 'Supply & installation', body: isFa ? 'تأمین تجهیزات، نصب، مونتاژ، راه‌اندازی و تحویل پروژه با رویکرد یکپارچه.' : 'Equipment supply, installation, assembly, commissioning and project handover.' },
    { icon: Wrench, no: '03', title: isFa ? 'سرویس و پشتیبانی' : 'Service & support', body: isFa ? 'نگهداری دوره‌ای، عیب‌یابی و پشتیبانی برای حفظ ایمنی و پایداری عملکرد.' : 'Preventive maintenance, troubleshooting and support for safe, reliable operation.' },
  ];

  const platformPillars = [
    { icon: Settings2, title: isFa ? 'تعریف پارامتریک پروژه' : 'Parametric project setup', body: isFa ? 'ثبت ظرفیت، سرعت، توقف‌ها، ابعاد چاه و مشخصات اصلی در یک مدل پروژه‌محور.' : 'Capture capacity, speed, stops, shaft dimensions and core project parameters.' },
    { icon: Cuboid, title: isFa ? 'مدل و اجزای سه‌بعدی' : '3D model & components', body: isFa ? 'حرکت به‌سمت مدل یکپارچه‌ای که اجزای مکانیکی و روابط مونتاژ را به هم متصل می‌کند.' : 'A roadmap toward a unified model connecting mechanical components and assembly relationships.' },
    { icon: FileText, title: isFa ? 'نقشه‌ها و مستندات' : 'Drawings & documentation', body: isFa ? 'توسعه نقشه‌های دوبعدی، گزارش‌های مهندسی و خروجی‌های قابل ارائه برای پروژه.' : 'A planned workflow for 2D drawings, engineering reports and project-ready deliverables.' },
    { icon: Layers3, title: isFa ? 'کتابخانه قطعات و BIM' : 'Component library & BIM', body: isFa ? 'ایجاد کتابخانه استاندارد قطعات و آماده‌سازی مسیر تبادل داده با ابزارهای مهندسی.' : 'Building a structured component library and a path toward engineering-data exchange.' },
  ];

  const steps = [
    { no: '01', title: isFa ? 'نیاز پروژه را تعریف کنید' : 'Define the project brief', body: isFa ? 'نوع کاربری، ظرفیت، تعداد توقف و محدودیت‌های ساختمان را مشخص کنید.' : 'Set the application, rated load, stops and building constraints.' },
    { no: '02', title: isFa ? 'طرح را بررسی کنید' : 'Review the design', body: isFa ? 'پارامترها و چیدمان اولیه را بررسی و اصلاحات لازم را ثبت کنید.' : 'Review the initial arrangement and refine the project parameters.' },
    { no: '03', title: isFa ? 'با تیم اجرا هماهنگ شوید' : 'Coordinate delivery', body: isFa ? 'اطلاعات پروژه را برای بررسی فنی، پیشنهاد قیمت و ادامه اجرا در اختیار تیم قرار دهید.' : 'Share project information for engineering review, quotation and delivery planning.' },
  ];

  return (
    <div className="overflow-hidden bg-[#f6f7f8] text-[#152b3a]">
      <section className="relative isolate overflow-hidden bg-[#081d2a] text-white">
        <div className="pointer-events-none absolute inset-0 opacity-[.14]" aria-hidden="true" style={{ backgroundImage: 'linear-gradient(rgba(185,205,216,.45) 1px, transparent 1px), linear-gradient(90deg, rgba(185,205,216,.45) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="pointer-events-none absolute -top-56 end-[-8rem] h-[42rem] w-[42rem] rounded-full bg-[#b58b51]/20 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-64 start-[-10rem] h-[38rem] w-[38rem] rounded-full bg-[#23627a]/25 blur-[120px]" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 md:pb-28 md:pt-24 lg:grid-cols-[.94fr_1.06fr] lg:gap-16">
          <div className="animate-fade-up space-y-8">
            <div className="inline-flex items-center gap-3 rounded-full border border-[#d6b77e]/30 bg-white/[.04] px-4 py-2 text-[11px] font-bold tracking-[.12em] text-[#e4c995]">
              <span className="h-2 w-2 rounded-full bg-[#d6b77e] shadow-[0_0_14px_rgba(214,183,126,.8)]" />
              {isFa ? 'مهندسی حمل‌ونقل عمودی؛ از طراحی تا اجرا' : 'VERTICAL TRANSPORTATION · DESIGN TO DELIVERY'}
            </div>
            <div className="space-y-6">
              <h1 className="max-w-2xl text-[2.55rem] font-black leading-[1.42] tracking-tight sm:text-5xl lg:text-[3.7rem]">
                {isFa ? <>راهکار مهندسی برای<br /><span className="text-[#d9bd8c]">حرکتی مطمئن</span> در ساختمان</> : <>Engineering the<br /><span className="text-[#d9bd8c]">next level</span> of movement.</>}
              </h1>
              <p className="max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                {isFa
                  ? 'ایلیانا لیفت در طراحی، تأمین، نصب و نگهداری آسانسور و پله‌برقی همراه پروژه شماست؛ با نگاهی دقیق به مشخصات فنی، کیفیت اجرا و تجربه بهره‌برداری.'
                  : 'Iliana Lift supports elevator and escalator projects through engineering, equipment supply, installation and maintenance—with attention to technical detail, delivery quality and long-term operation.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => startDesign('passenger')} className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#d7b77e] px-6 py-3.5 text-sm font-extrabold text-[#142a37] shadow-[0_14px_40px_rgba(215,183,126,.16)] transition hover:-translate-y-0.5 hover:bg-[#e8cca0]">
                {isFa ? 'شروع طراحی آسانسور' : 'Start a lift design'}
                <DirectionArrow className="h-4 w-4" />
              </button>
              <button type="button" onClick={openWorkspace} className="inline-flex min-h-13 items-center justify-center gap-3 rounded-xl border border-white/20 bg-white/[.05] px-6 py-3.5 text-sm font-bold text-white transition hover:border-[#d7b77e]/60 hover:bg-white/[.1]">
                <DraftingCompass className="h-4 w-4 text-[#d7b77e]" />
                {isFa ? 'ورود به محیط مهندسی' : 'Engineering workspace'}
              </button>
            </div>
            <div className="flex flex-wrap gap-x-7 gap-y-3 border-t border-white/10 pt-6 text-xs font-medium text-slate-300 sm:text-sm">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#d7b77e]" />{isFa ? 'نگاه مهندسی' : 'Engineering-led'}</span>
              <span className="inline-flex items-center gap-2"><Workflow className="h-4 w-4 text-[#d7b77e]" />{isFa ? 'مدیریت پروژه' : 'Project-focused'}</span>
              <span className="inline-flex items-center gap-2"><Wrench className="h-4 w-4 text-[#d7b77e]" />{isFa ? 'پشتیبانی مستمر' : 'Ongoing support'}</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[650px] animate-fade-up" style={{ animationDelay: '100ms' }}>
            <div className="absolute -inset-5 rounded-[2rem] border border-[#d7b77e]/15" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[1.6rem] border border-white/15 bg-[#102c3d] shadow-[0_35px_100px_rgba(0,0,0,.4)]">
              <div className="flex items-center justify-between border-b border-white/10 bg-[#0c2534] px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#d7b77e]/25 bg-[#d7b77e]/10 text-[#d7b77e]"><DraftingCompass className="h-4 w-4" /></span>
                  <div><p className="text-[10px] font-bold tracking-[.18em] text-[#d7b77e]">ILIANA / DESIGN DESK</p><p className="mt-1 text-xs font-semibold text-white">{isFa ? 'نمای مفهومی پروژه' : 'Project concept view'}</p></div>
                </div>
                <span className="rounded-md border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[9px] font-bold tracking-wider text-emerald-200">PROJECT VIEW</span>
              </div>
              <div className="grid lg:grid-cols-[1fr_150px]">
                <div className="relative min-h-[310px] overflow-hidden bg-[#0b2231] p-4 sm:min-h-[380px] sm:p-6">
                  <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(rgba(163,190,202,.22) 1px, transparent 1px), linear-gradient(90deg, rgba(163,190,202,.22) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
                  <div className="relative flex items-center justify-between text-[9px] font-bold tracking-[.15em] text-slate-400"><span>3D / SHAFT ASSEMBLY</span><span>MM · ISO</span></div>
                  <svg viewBox="0 0 560 390" className="relative mt-2 w-full" role="img" aria-label={isFa ? 'نمای شماتیک سه‌بعدی چاه آسانسور و کابین' : 'Schematic 3D elevator shaft and car'}>
                    <defs>
                      <linearGradient id="liftShaft" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#80a4b4" stopOpacity=".22"/><stop offset="1" stopColor="#183b4e" stopOpacity=".05"/></linearGradient>
                      <linearGradient id="liftCar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e4c998" stopOpacity=".42"/><stop offset="1" stopColor="#a77c43" stopOpacity=".14"/></linearGradient>
                    </defs>
                    <g stroke="#86a8b8" strokeOpacity=".16" strokeWidth="1">{Array.from({length:9},(_,i)=><line key={'gh'+i} x1="18" y1={28+i*40} x2="540" y2={28+i*40}/>)}{Array.from({length:13},(_,i)=><line key={'gv'+i} x1={22+i*43} y1="15" x2={22+i*43} y2="370"/>)}</g>
                    <g fill="url(#liftShaft)" stroke="#9bb7c4" strokeOpacity=".8" strokeWidth="2"><path d="M142 62 L324 26 L470 106 L470 322 L324 366 L142 284 Z"/><path d="M142 62 L142 284 L324 366 L324 145 Z" fillOpacity=".22"/><path d="M324 26 L324 145 L470 106 M324 145 L324 366" fill="none"/></g>
                    <g fill="none" stroke="#d7b77e" strokeWidth="3"><path d="M181 72 L181 301 M310 43 L310 351"/><path d="M194 78 L194 306 M297 47 L297 345" strokeOpacity=".35" strokeWidth="1.5"/></g>
                    <g fill="url(#liftCar)" stroke="#e4c998" strokeWidth="2"><path d="M221 171 L314 153 L385 192 L385 273 L314 299 L221 258 Z"/><path d="M221 171 L314 153 L314 242 L221 258 Z" fillOpacity=".75"/><path d="M314 153 L385 192 L385 273 L314 242 Z" fillOpacity=".45"/><path d="M239 185 L298 174 L298 239 L239 250 Z" fill="#0b2635" fillOpacity=".8" strokeOpacity=".65"/><path d="M325 174 L367 198 L367 256 L325 239 Z" fill="#0b2635" fillOpacity=".75" strokeOpacity=".65"/></g>
                    <g fill="none" stroke="#83c2d0" strokeWidth="1.4" strokeDasharray="5 6" opacity=".8"><path d="M268 34 L268 143"/><path d="M92 218 L207 218"/><path d="M397 222 L506 222"/></g>
                    <g fill="#c6d6dd" fontSize="11" fontFamily="Arial,sans-serif"><text x="268" y="24" textAnchor="middle">{isFa?'سیستم تعلیق':'SUSPENSION'}</text><text x="28" y="211">{isFa?'ریل راهنما':'GUIDE RAIL'}</text><text x="412" y="214">{isFa?'کابین':'CAR'}</text><text x="282" y="382" textAnchor="middle" fill="#d7b77e" letterSpacing="3">VERTICAL TRANSPORT SYSTEM</text></g>
                  </svg>
                  <div className="absolute bottom-4 start-4 flex gap-2"><span className="rounded-md border border-white/10 bg-[#081d2a]/80 px-2.5 py-1.5 text-[9px] text-slate-300">SHAFT</span><span className="rounded-md border border-white/10 bg-[#081d2a]/80 px-2.5 py-1.5 text-[9px] text-slate-300">CAR</span><span className="rounded-md border border-white/10 bg-[#081d2a]/80 px-2.5 py-1.5 text-[9px] text-slate-300">RAILS</span></div>
                </div>
                <aside className="grid grid-cols-2 gap-2 border-t border-white/10 bg-[#102c3d] p-3 lg:grid-cols-1 lg:border-s-0 lg:border-t-0 lg:border-s lg:p-4">
                  <div className="col-span-2 mb-1 flex items-center gap-2 text-[10px] font-bold tracking-[.14em] text-slate-300 lg:col-span-1"><Settings2 className="h-3.5 w-3.5 text-[#d7b77e]"/>{isFa?'مشخصات پروژه':'PROJECT DATA'}</div>
                  {[{k:isFa?'نوع سیستم':'SYSTEM',v:isFa?'مسافری':'PASSENGER'},{k:isFa?'ظرفیت':'CAPACITY',v:'630 kg'},{k:isFa?'سرعت':'SPEED',v:'1.0 m/s'},{k:isFa?'توقف':'STOPS',v:'10'},{k:isFa?'ساختار':'MODEL',v:'PARAMETRIC'}].map((item)=><div key={item.k} className="rounded-lg border border-white/[.07] bg-white/[.035] p-2.5"><p className="text-[8px] font-bold tracking-wider text-slate-500">{item.k}</p><p className="mt-1 text-[10px] font-bold text-slate-100">{item.v}</p></div>)}
                  <div className="col-span-2 mt-1 flex items-center gap-2 rounded-lg border border-[#d7b77e]/20 bg-[#d7b77e]/[.07] p-2.5 text-[9px] leading-5 text-[#e4c995] lg:col-span-1"><Sparkles className="h-3.5 w-3.5 shrink-0"/>{isFa?'نمای مفهومی محیط طراحی ایلیانا لیفت':'Illustrative engineering workspace concept'}</div>
                </aside>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0c2534] px-5 py-3 text-[9px] font-semibold tracking-wider text-slate-400"><span>MODEL / PARAMETERS / DOCUMENTS</span><span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#d7b77e]"/>{isFa?'نمایش مفهومی':'CONCEPT PREVIEW'}</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#e4e8eb] bg-white">
        <div className="mx-auto grid max-w-7xl gap-0 px-4 py-6 sm:px-6 md:grid-cols-3">
          {services.map((service, index) => (
            <div key={service.no} className={'flex items-start gap-4 px-3 py-4 md:px-6 '+(index ? 'md:border-s md:border-slate-200' : '')}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f3eee5] text-[#9b7541]"><service.icon className="h-5 w-5"/></span>
              <div><p className="text-[10px] font-extrabold tracking-[.18em] text-[#a17a43]">{service.no} / ILIANA</p><h2 className="mt-1.5 text-base font-extrabold text-[#152e3d]">{service.title}</h2><p className="mt-1.5 text-sm leading-6 text-slate-600">{service.body}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section id="solutions" className="scroll-mt-24 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl"><p className="text-[11px] font-extrabold tracking-[.2em] text-[#a17a43]">{isFa?'راهکارها و سیستم‌ها':'SOLUTIONS & SYSTEMS'}</p><h2 className="mt-3 text-3xl font-black leading-tight text-[#122b3a] sm:text-4xl">{isFa?'برای هر ساختمان، انتخابی مهندسی‌شده':'The right system for every building'}</h2><p className="mt-4 leading-8 text-slate-600">{isFa?'نوع سیستم موردنیاز را انتخاب کنید و طراحی اولیه را با مشخصات پروژه آغاز کنید.':'Choose the system type and begin a preliminary design around your project requirements.'}</p></div>
          <button type="button" onClick={()=>startDesign('passenger')} className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-[#c7a46b] px-5 py-3 text-sm font-bold text-[#76572d] transition hover:bg-[#f5eddf] md:self-auto">{isFa?'شروع طراحی':'Start designing'}<DirectionArrow className="h-4 w-4"/></button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CATEGORIES.map((category,index)=>(
            <button key={category} type="button" onClick={()=>startDesign(category)} className="group relative min-h-[190px] overflow-hidden rounded-2xl border border-[#e1e6e9] bg-white p-6 text-start shadow-[0_8px_24px_rgba(18,43,58,.035)] transition duration-300 hover:-translate-y-1 hover:border-[#c5a16b] hover:shadow-[0_18px_42px_rgba(18,43,58,.09)]">
              <span className="absolute -end-10 -top-12 h-36 w-36 rounded-full bg-[#f5f1e9] transition duration-500 group-hover:scale-125"/><span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#102c3d] text-[#e2c48f]"><Ruler className="h-5 w-5"/></span><span className="relative mt-6 block text-base font-extrabold text-[#142b39]">{t(`category.${category}`)}</span><span className="relative mt-2 block text-sm leading-6 text-slate-500">{t(`category.${category}.desc`)}</span><span className="absolute bottom-5 end-5 text-[10px] font-black tracking-[.15em] text-[#b18a51]">{String(index+1).padStart(2,'0')}</span><ChevronLeft className="absolute bottom-5 start-6 h-4 w-4 text-slate-300 transition group-hover:-translate-x-1 group-hover:text-[#9b7541]"/>
            </button>
          ))}
        </div>
      </section>

      <section id="engineering" className="scroll-mt-24 overflow-hidden bg-[#0b2332] py-20 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
            <div><p className="text-[11px] font-extrabold tracking-[.2em] text-[#d7b77e]">{isFa?'پلتفرم مهندسی ایلیانا':'ILIANA ENGINEERING PLATFORM'}</p><h2 className="mt-4 text-3xl font-black leading-[1.45] sm:text-4xl">{isFa?'از پارامترهای پروژه تا یک مدل مهندسی یکپارچه':'From project parameters to one connected engineering model'}</h2><p className="mt-5 max-w-xl text-sm leading-8 text-slate-300">{isFa?'جهت‌گیری پلتفرم، پیوند دادن اطلاعات پروژه، اجزای مکانیکی، مدل سه‌بعدی، نقشه‌ها و مستندات در یک جریان کاری واحد است. قابلیت‌ها به‌صورت مرحله‌ای توسعه می‌یابند؛ وضعیت هر ابزار در محیط مهندسی مشخص خواهد بود.':'The platform direction is to connect project data, mechanical components, 3D models, drawings and documentation in one workflow. Capabilities are being developed in stages, with availability clearly identified inside the workspace.'}</p><button type="button" onClick={openWorkspace} className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-xl bg-[#d7b77e] px-5 py-3 text-sm font-extrabold text-[#142a37] transition hover:bg-[#e8cca0]">{isFa?'مشاهده محیط مهندسی':'Explore the workspace'}<DirectionArrow className="h-4 w-4"/></button></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {platformPillars.map((item,index)=><article key={item.title} className="rounded-2xl border border-white/10 bg-white/[.045] p-5 transition hover:border-[#d7b77e]/40 hover:bg-white/[.07]"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d7b77e]/10 text-[#d7b77e]"><item.icon className="h-5 w-5"/></span><span className="text-[10px] font-black tracking-[.18em] text-slate-500">0{index+1}</span></div><h3 className="mt-5 text-base font-extrabold text-white">{item.title}</h3><p className="mt-2 text-sm leading-7 text-slate-300">{item.body}</p></article>)}
            </div>
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/10 pt-6 text-xs font-semibold text-slate-400"><span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#d7b77e]"/>{isFa?'مدیریت پروژه':'Project management'}</span><span className="inline-flex items-center gap-2"><Box className="h-4 w-4 text-[#d7b77e]"/>{isFa?'مدل‌سازی سه‌بعدی':'3D modelling'}</span><span className="inline-flex items-center gap-2"><FileText className="h-4 w-4 text-[#d7b77e]"/>{isFa?'مستندات فنی':'Technical documentation'}</span></div>
        </div>
      </section>

      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-11 max-w-2xl"><p className="text-[11px] font-extrabold tracking-[.2em] text-[#a17a43]">{isFa?'فرآیند همکاری':'OUR PROCESS'}</p><h2 className="mt-3 text-3xl font-black text-[#122b3a] sm:text-4xl">{isFa?'مسیر روشن از درخواست تا اجرا':'A clear path from brief to delivery'}</h2></div>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((step)=><article key={step.no} className="relative rounded-2xl border border-[#e5e9eb] bg-[#fafbfb] p-7"><div className="flex items-center justify-between"><span className="text-xs font-black tracking-[.2em] text-[#a17a43]">STEP / {step.no}</span><span className="h-px w-16 bg-[#d8c29e]"/></div><h3 className="mt-8 text-xl font-extrabold text-[#142b39]">{step.title}</h3><p className="mt-3 text-sm leading-7 text-slate-600">{step.body}</p></article>)}
          </div>
        </div>
      </section>

      <section id="commercial" className="scroll-mt-24 bg-[#f3f5f6] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div className="max-w-2xl"><p className="text-[11px] font-extrabold tracking-[.2em] text-[#a17a43]">{isFa?'خدمات و امور تجاری':'COMMERCIAL SERVICES'}</p><h2 className="mt-3 text-3xl font-black text-[#122b3a] sm:text-4xl">{isFa?'همراهی در تمام مراحل پروژه':'Support throughout the project lifecycle'}</h2><p className="mt-4 leading-8 text-slate-600">{isFa?'برای دریافت مشاوره، بررسی مشخصات یا درخواست خدمات با ما در ارتباط باشید. ثبت درخواست مشاوره به ساخت حساب کاربری نیاز ندارد.':'Contact our team for consultation, specification review or service requests. You do not need an account to submit a consultation request.'}</p></div><span className="inline-flex items-center gap-2 self-start rounded-full border border-[#d8e0e4] bg-white px-4 py-2 text-xs font-bold text-slate-600"><ShieldCheck className="h-4 w-4 text-[#9b7541]"/>{isFa?'پاسخ‌گویی به درخواست پروژه':'Project enquiries welcome'}</span></div>
          <div className="grid gap-4 md:grid-cols-3">
            {[{icon:FileText,title:isFa?'استعلام قیمت و پیشنهاد فنی':'Quotation & technical proposal',body:isFa?'مشخصات پروژه را ارسال کنید تا برای بررسی فنی و تهیه پیشنهاد با شما تماس بگیریم.':'Share your project brief for engineering review and a tailored commercial proposal.',action:isFa?'درخواست استعلام':'Request a quotation'},{icon:Building2,title:isFa?'تأمین، نصب و راه‌اندازی':'Supply & commissioning',body:isFa?'برای تأمین تجهیزات، نصب و راه‌اندازی آسانسور یا پله‌برقی درخواست خود را ثبت کنید.':'Enquire about equipment supply, installation and commissioning for your lift or escalator.',action:isFa?'درخواست همکاری پروژه':'Discuss a project'},{icon:Wrench,title:isFa?'سرویس و خدمات پس از فروش':'Maintenance & after-sales',body:isFa?'برای سرویس دوره‌ای، تعمیرات و پشتیبانی تجهیزات با واحد خدمات در ارتباط باشید.':'Contact the service team for maintenance, repairs and ongoing equipment support.',action:isFa?'درخواست خدمات':'Request service'}].map(item=><article key={item.title} className="flex h-full flex-col rounded-2xl border border-[#e0e6e9] bg-white p-6 shadow-[0_8px_24px_rgba(18,43,58,.035)]"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f3eee5] text-[#987342]"><item.icon className="h-5 w-5"/></span><h3 className="mt-5 text-lg font-extrabold text-[#142b39]">{item.title}</h3><p className="mt-3 flex-1 text-sm leading-7 text-slate-600">{item.body}</p><button type="button" onClick={()=>goTo('consultation')} className="mt-6 inline-flex min-h-11 items-center justify-between rounded-xl bg-[#102c3d] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1b4054]">{item.action}<DirectionArrow className="h-4 w-4"/></button></article>)}
          </div>
        </div>
      </section>


      <section className="bg-white py-12">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:px-6 md:grid-cols-3">
          {([
            ['services', isFa ? 'خدمات و محصولات' : 'Services & products', isFa ? 'صفحه مستقل خدمات، انواع آسانسور و مسیر اجرای پروژه.' : 'Explore services, lift systems and project delivery.'],
            ['about', isFa ? 'درباره ایلیانا لیفت' : 'About Iliana Lift', isFa ? 'با شرکت و حوزه فعالیت ما بیشتر آشنا شوید.' : 'Learn about our company and capabilities.'],
            ['contact', isFa ? 'تماس و امور تجاری' : 'Contact & commercial', isFa ? 'استعلام قیمت، درخواست خدمات و مشاوره.' : 'Price enquiries, service requests and consultation.'],
          ] as const).map(([name, title, body]) => (
            <button key={name} type="button" onClick={() => onNavigate({ name })} className="rounded-2xl border border-[#e1ddd4] bg-[#faf9f6] p-6 text-start transition hover:-translate-y-1 hover:border-[#c7a46b] hover:shadow-lg">
              <span className="flex items-center justify-between gap-3 text-lg font-bold text-[#142b39]">{title}<DirectionArrow className="h-4 w-4 text-[#a17a43]"/></span>
              <span className="mt-2 block text-sm leading-7 text-slate-600">{body}</span>
            </button>
          ))}
        </div>
      </section>

      <div id="consultation" className="scroll-mt-24 bg-white"><ConsultationForm/></div>

      <section id="partners" className="scroll-mt-24 bg-[#0b2332] py-14 text-white sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center"><div><p className="text-[10px] font-extrabold tracking-[.2em] text-[#d7b77e]">{isFa?'شبکه همکاران':'PARTNER NETWORK'}</p><h2 className="mt-2 text-2xl font-black">{isFa?'به شبکه همکاران ایلیانا لیفت بپیوندید':'Work with the Iliana Lift team'}</h2><p className="mt-2 text-sm leading-7 text-slate-300">{isFa?'درخواست همکاری ثبت کنید و پس از تأیید مدیر به پروژه‌های تخصیص‌یافته دسترسی داشته باشید.':'Apply for partner access and, once approved, collaborate on assigned projects.'}</p></div><button type="button" onClick={()=>onNavigate({name:'partnerRegister'})} className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-[#d7b77e] px-5 py-3 text-sm font-extrabold text-[#142a37] transition hover:bg-[#e8cca0]">{isFa?'ثبت‌نام همکاران':'Partner registration'}<DirectionArrow className="h-4 w-4"/></button></div>
      </section>
    </div>
  );
}
