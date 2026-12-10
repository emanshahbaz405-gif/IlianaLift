import { ArrowUpDown, Car, Factory, Home, Package, Stethoscope, TrendingUp } from 'lucide-react';
import type { ElevatorCategory } from '@/lib/elevatorCatalog';
import type { TranslationKey } from '@/i18n/translations';
import { useLanguage } from '@/i18n/useLanguage';

const CATEGORY_ICONS: Record<ElevatorCategory, typeof Home> = {
  passenger: ArrowUpDown,
  freight: Package,
  hospital: Stethoscope,
  home: Home,
  car_lift: Car,
  industrial: Factory,
  escalator: TrendingUp,
};

interface CategoryCardProps {
  category: ElevatorCategory;
  onSelect: (category: ElevatorCategory) => void;
  index?: number;
}

export function CategoryCard({ category, onSelect, index = 0 }: CategoryCardProps) {
  const { t } = useLanguage();
  const Icon = CATEGORY_ICONS[category];

  return (
    <button
      type="button"
      onClick={() => onSelect(category)}
      className="card group animate-fade-up flex flex-col items-start gap-4 p-6 text-start transition duration-300 hover:-translate-y-1 hover:border-accent-400 hover:shadow-lg"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-800 transition duration-300 group-hover:bg-accent-100 group-hover:text-accent-700">
        <Icon className="h-6 w-6" />
      </span>
      <div className="space-y-1">
        <h3 className="text-lg font-bold text-primary-950">{t(`category.${category}` as TranslationKey)}</h3>
        <p className="text-sm leading-relaxed text-slate-600">{t(`category.${category}.desc` as TranslationKey)}</p>
      </div>
    </button>
  );
}
