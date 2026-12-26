import { ArrowLeft, ArrowUpRight, Ruler, Settings2, Save, Wrench, Building2, DraftingCompass } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { useAuth } from '@/auth/useAuth';
import { CATEGORIES, type ElevatorCategory } from '@/lib/elevatorCatalog';
import type { View } from '@/lib/view';

export function ServicesPage({ onNavigate }: { onNavigate: (view: View) => void }) {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const isFa = lang === 'fa';
  const BackArrow = isFa ? ArrowLeft : ArrowUpRight;

  const startDesign = (category: ElevatorCategory) => {
    onNavigate(category === 'escalator'
      ? { name: 'cadWorkspace', equipmentType: 'escalator' }
      : { name: 'cadWorkspace', equipmentType: 'elevator', initialCategory: category });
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
    </div>
  );
}
