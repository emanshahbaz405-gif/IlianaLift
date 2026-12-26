import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { CATEGORIES } from '@/engineering/elevatorCatalog';
import type { View } from '@/lib/view';
import { CategoryCard } from '@/components/CategoryCard';

interface NewProjectPageProps {
  onNavigate: (view: View) => void;
}

export function NewProjectPage({ onNavigate }: NewProjectPageProps) {
  const { t, lang } = useLanguage();
  const BackArrow = lang === 'fa' ? ArrowLeft : ArrowLeft;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'dashboard' })}
        className="btn-ghost mb-8"
      >
        <BackArrow className="h-4 w-4" />
        {t('common.back')}
      </button>

      <div className="mb-10 max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold text-primary-950">{t('newProject.title')}</h1>
        <p className="text-slate-600 leading-relaxed">{t('newProject.subtitle')}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category, index) => (
          <CategoryCard
            key={category}
            category={category}
            index={index}
            onSelect={(cat) => cat === 'escalator' ? onNavigate({ name: 'cadWorkspace', equipmentType: 'escalator' }) : onNavigate({ name: 'cadWorkspace', equipmentType: 'elevator', initialCategory: cat })}
          />
        ))}
      </div>
    </div>
  );
}
