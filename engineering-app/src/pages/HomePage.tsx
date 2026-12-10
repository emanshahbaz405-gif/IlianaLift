import { ArrowLeft, ArrowUpRight, Ruler, Settings2, Save } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { useAuth } from '@/auth/useAuth';
import { CATEGORIES, type ElevatorCategory } from '@/lib/elevatorCatalog';
import type { View } from '@/lib/view';
import { CategoryCard } from '@/components/CategoryCard';

interface HomePageProps {
  onNavigate: (view: View) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const BackArrow = lang === 'fa' ? ArrowLeft : ArrowUpRight;

  const startDesign = (category: ElevatorCategory) => {
    onNavigate({ name: 'designer', target: { mode: 'create', category } });
  };

  const steps = [
    { icon: Settings2, title: t('home.step1Title'), body: t('home.step1Body') },
    { icon: Ruler, title: t('home.step2Title'), body: t('home.step2Body') },
    { icon: Save, title: t('home.step3Title'), body: t('home.step3Body') },
  ];

  return (
    <div>
      <section className="relative overflow-hidden bg-primary-950 text-white">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -top-32 end-0 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />
          <div className="absolute bottom-0 start-10 h-72 w-72 rounded-full bg-primary-500/30 blur-3xl" />
          <svg className="absolute inset-y-0 end-8 hidden h-full opacity-20 md:block" viewBox="0 0 120 600" fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="20" y="20" width="80" height="560" rx="4" />
            <rect x="40" y="260" width="40" height="70" rx="2" className="text-accent-300" stroke="currentColor" />
            <line x1="40" y1="20" x2="40" y2="260" />
            <line x1="80" y1="20" x2="80" y2="260" />
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="animate-fade-up space-y-6">
            <p className="inline-flex items-center rounded-full border border-accent-400/40 bg-accent-500/10 px-4 py-1.5 text-xs font-medium text-accent-200">
              {t('home.heroEyebrow')}
            </p>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{t('home.heroTitle')}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-primary-100">{t('home.heroSubtitle')}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button type="button" onClick={() => startDesign('passenger')} className="btn-accent">
                {t('home.ctaStart')}
              </button>
              {user && (
                <button type="button" onClick={() => onNavigate({ name: 'dashboard' })} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10">
                  {t('home.ctaProjects')}
                  <BackArrow className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="animate-fade-up grid grid-cols-2 gap-4" style={{ animationDelay: '150ms' }}>
            {(['passenger', 'hospital', 'escalator', 'car_lift'] as ElevatorCategory[]).map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => startDesign(category)}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 text-start backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-accent-400/60 hover:bg-white/10"
              >
                <p className="text-sm font-semibold text-accent-200">{t(`category.${category}`)}</p>
                <p className="mt-2 text-xs leading-relaxed text-primary-200">{t(`category.${category}.desc`)}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 max-w-2xl space-y-3">
          <h2 className="text-3xl font-bold text-primary-950">{t('home.typesTitle')}</h2>
          <p className="text-slate-600 leading-relaxed">{t('home.typesSubtitle')}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((category, index) => (
            <CategoryCard key={category} category={category} index={index} onSelect={startDesign} />
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <h2 className="mb-12 text-3xl font-bold text-primary-950">{t('home.stepsTitle')}</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step.title} className="relative space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-8 transition duration-300 hover:border-accent-300 hover:shadow-md">
                <span className="text-sm font-bold text-accent-600">{String(index + 1).padStart(2, '0')}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-800 text-white">
                  <step.icon className="h-6 w-6" />
                </span>
                <h3 className="text-xl font-bold text-primary-950">{step.title}</h3>
                <p className="leading-relaxed text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
