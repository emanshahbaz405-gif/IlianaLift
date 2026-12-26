import {
  ArrowLeft, ArrowUpRight, Building2, DraftingCompass, ShieldCheck, Sparkles, Wrench, Workflow, Settings2,
} from 'lucide-react';
import { Car, ChevronDown, Factory, Home, RefreshCw, Stethoscope, Truck } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { useAuth } from '@/auth/useAuth';
import type { ElevatorCategory } from '@/lib/elevatorCatalog';
import type { View } from '@/lib/view';

interface HomePageProps {
  onNavigate: (view: View) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const isFa = lang === 'fa';
  const DirectionArrow = isFa ? ArrowLeft : ArrowUpRight;

  const startDesign = (category: ElevatorCategory) => {
    onNavigate(category === 'escalator'
      ? { name: 'cadWorkspace', equipmentType: 'escalator' }
      : { name: 'cadWorkspace', equipmentType: 'elevator', initialCategory: category });
  };
  const openWorkspace = () => {
    onNavigate(user ? { name: 'cadWorkspace' } : { name: 'auth', next: { name: 'cadWorkspace' } });
  };

  const services = [
    { icon: DraftingCompass, no: '01', title: isFa ? 'طراحی و مهندسی' : 'Engineering & design', body: isFa ? 'بررسی نیاز پروژه، انتخاب سیستم و تدوین مشخصات فنی آسانسور و پله‌برقی.' : 'Project assessment, system selection and technical specification for elevators and escalators.' },
    { icon: Building2, no: '02', title: isFa ? 'تأمین و اجرای پروژه' : 'Supply & installation', body: isFa ? 'تأمین تجهیزات، نصب، مونتاژ، راه‌اندازی و تحویل پروژه با رویکرد یکپارچه.' : 'Equipment supply, installation, assembly, commissioning and project handover.' },
    { icon: Wrench, no: '03', title: isFa ? 'سرویس و پشتیبانی' : 'Service & support', body: isFa ? 'نگهداری دوره‌ای، عیب‌یابی و پشتیبانی برای حفظ ایمنی و پایداری عملکرد.' : 'Preventive maintenance, troubleshooting and support for safe, reliable operation.' },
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

      <section className="bg-[#f6f7f8] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-extrabold tracking-[.2em] text-[#a17a43]">{isFa ? 'راهکار برای هر ساختمان' : 'SOLUTIONS BY BUILDING TYPE'}</p>
            <h2 className="mt-3 text-2xl font-black leading-snug text-[#142b39] sm:text-3xl">{isFa ? 'آسانسور مناسب کاربری ساختمان شما' : 'The right lift for your building'}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">{isFa ? 'نوع کاربری را انتخاب کنید و طراحی را با مشخصات پیشنهادی همان گروه شروع کنید.' : 'Pick your building type and start a design from its recommended specification.'}</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {([
              [Building2, 'passenger', isFa ? 'ساختمان مسکونی و اداری' : 'Residential & offices', isFa ? 'آسانسور مسافری برای آپارتمان، مجتمع و ساختمان اداری.' : 'Passenger lifts for apartments, complexes and offices.'],
              [Home, 'home', isFa ? 'خانه و ویلا' : 'Homes & villas', isFa ? 'آسانسور خانگی جمع‌وجود با نصب سریع.' : 'Compact home lifts with fast installation.'],
              [Stethoscope, 'hospital', isFa ? 'بیمارستان و مراکز درمانی' : 'Hospitals & clinics', isFa ? 'کابین بزرگ برای تخت و برانکارد با تردد روان.' : 'Large cars for beds and stretchers.'],
              [Truck, 'freight', isFa ? 'بار و انبار' : 'Freight & warehouses', isFa ? 'بالابر بار با ظرفیت و ابعاد سفارشی.' : 'Goods lifts with custom capacity and size.'],
              [Factory, 'industrial', isFa ? 'صنعتی و کارخانه' : 'Industrial sites', isFa ? 'راهکار مقاوم برای محیط‌های سنگین و پرکار.' : 'Robust solutions for demanding environments.'],
              [Car, 'car_lift', isFa ? 'پارکینگ و خودروبر' : 'Car lifts & parking', isFa ? 'بالابر خودرو برای پارکینگ و نمایشگاه.' : 'Vehicle lifts for parking and showrooms.'],
            ] as const).map(([Icon, category, title, body]) => (
              <button key={category} type="button" onClick={() => startDesign(category)} className="group flex items-start gap-4 rounded-2xl border border-[#e1ddd4] bg-white p-6 text-start transition hover:-translate-y-1 hover:border-[#c7a46b] hover:shadow-lg">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f3eee5] text-[#9b7541]"><Icon className="h-5 w-5" /></span>
                <span><span className="flex items-center gap-2 text-base font-extrabold text-[#142b39]">{title}<DirectionArrow className="h-4 w-4 text-[#a17a43] opacity-0 transition group-hover:opacity-100" /></span><span className="mt-1.5 block text-sm leading-7 text-slate-600">{body}</span></span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          {([
            [ShieldCheck, isFa ? 'ایمنی در اولویت' : 'Safety first', isFa ? 'انتخاب تجهیزات و اجرا با رعایت الزامات ایمنی و استانداردهای مرتبط.' : 'Equipment and installation chosen with safety requirements in mind.'],
            [DraftingCompass, isFa ? 'مهندسی شفاف' : 'Transparent engineering', isFa ? 'مشخصات فنی پروژه از ابتدا مستند و قابل بررسی است.' : 'Project specifications are documented and reviewable from day one.'],
            [Building2, isFa ? 'تأمین تا تحویل' : 'Supply to handover', isFa ? 'یک تیم از طراحی و تأمین تا نصب و راه‌اندازی پاسخگوست.' : 'One team from design and supply to installation and commissioning.'],
            [Wrench, isFa ? 'سرویس پس از فروش' : 'After-sales service', isFa ? 'نگهداری دوره‌ای و پشتیبانی برای عملکرد پایدار.' : 'Periodic maintenance and support for dependable operation.'],
          ] as const).map(([Icon, title, body]) => (
            <div key={title} className="border-t-2 border-[#c7a46b] pt-5">
              <Icon className="h-6 w-6 text-[#9b7541]" />
              <h3 className="mt-4 text-base font-extrabold text-[#142b39]">{title}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#102d3e] py-14 text-white sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#d7b77e]/30 text-[#d7b77e]"><RefreshCw className="h-5 w-5" /></span>
            <div className="max-w-2xl">
              <h2 className="text-xl font-black sm:text-2xl">{isFa ? 'مدرن‌سازی و سرویس آسانسور موجود' : 'Modernisation & service for existing lifts'}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-300">{isFa ? 'آسانسور فعلی شما خرابی دارد یا قدیمی شده؟ مشخصات را بفرستید تا کارشناسان ما بررسی و پیشنهاد دهند.' : 'Is your current lift unreliable or ageing? Send the details and our team will review and advise.'}</p>
            </div>
          </div>
          <button type="button" onClick={() => onNavigate({ name: 'contact' })} className="inline-flex min-h-12 items-center gap-3 rounded-xl bg-[#d7b77e] px-6 py-3 text-sm font-extrabold text-[#142a37] transition hover:bg-[#e4c995]">{isFa ? 'درخواست بررسی' : 'Request an assessment'}<DirectionArrow className="h-4 w-4" /></button>
        </div>
      </section>

      <section className="bg-[#f6f7f8] py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-2xl font-black text-[#142b39] sm:text-3xl">{isFa ? 'سوالات متداول' : 'Frequently asked questions'}</h2>
          <div className="mt-8 divide-y divide-[#e1ddd4] rounded-2xl border border-[#e1ddd4] bg-white">
            {[
              [isFa ? 'برای شروع پروژه چه اطلاعاتی لازم است؟' : 'What do you need to start a project?', isFa ? 'کاربری ساختمان، تعداد توقف، ظرفیت یا تعداد نفرات و ابعاد چاه (در صورت وجود). اگر همه را ندارید، تیم ما راهنمایی می‌کند.' : 'Building use, number of stops, capacity or passengers and shaft size if it exists. Our team can help with the rest.'],
              [isFa ? 'آیا می‌توانم قبل از تماس، طرح اولیه بسازم؟' : 'Can I draft a design before contacting you?', isFa ? 'بله. با ورود به محیط طراحی، مشخصات را وارد و پروژه را ذخیره کنید تا تیم فنی بررسی کند.' : 'Yes. Sign in to the design workspace, enter the specification and save the project for technical review.'],
              [isFa ? 'استعلام قیمت چگونه انجام می‌شود؟' : 'How do I get a quotation?', isFa ? 'از صفحه تماس، فرم مشاوره یا استعلام را ثبت کنید. پس از بررسی فنی، پیشنهاد قیمت ارسال می‌شود.' : 'Submit the consultation form on the contact page. A quotation follows after technical review.'],
              [isFa ? 'آیا خدمات سرویس دوره‌ای دارید؟' : 'Do you offer periodic maintenance?', isFa ? 'بله، نگهداری دوره‌ای و عیب‌یابی از خدمات ایلیانا لیفت است؛ جزئیات را از صفحه تماس درخواست کنید.' : 'Yes. Maintenance and fault-finding are part of our services; request details from the contact page.'],
            ].map(([q, a]) => (
              <details key={q} className="group px-6 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#142b39]">{q}<ChevronDown className="h-4 w-4 shrink-0 text-[#a17a43] transition group-open:rotate-180" /></summary>
                <p className="mt-3 text-sm leading-7 text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="partners" className="scroll-mt-24 bg-[#0b2332] py-14 text-white sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center"><div><p className="text-[10px] font-extrabold tracking-[.2em] text-[#d7b77e]">{isFa?'شبکه همکاران':'PARTNER NETWORK'}</p><h2 className="mt-2 text-2xl font-black">{isFa?'به شبکه همکاران ایلیانا لیفت بپیوندید':'Work with the Iliana Lift team'}</h2><p className="mt-2 text-sm leading-7 text-slate-300">{isFa?'درخواست همکاری ثبت کنید و پس از تأیید مدیر به پروژه‌های تخصیص‌یافته دسترسی داشته باشید.':'Apply for partner access and, once approved, collaborate on assigned projects.'}</p></div><button type="button" onClick={()=>onNavigate({name:'partnerRegister'})} className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-[#d7b77e] px-5 py-3 text-sm font-extrabold text-[#142a37] transition hover:bg-[#e8cca0]">{isFa?'ثبت‌نام همکاران':'Partner registration'}<DirectionArrow className="h-4 w-4"/></button></div>
      </section>
    </div>
  );
}
