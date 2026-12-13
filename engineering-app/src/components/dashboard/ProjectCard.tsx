import { Copy, Loader2, Pencil, Trash2 } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { TranslationKey } from '@/i18n/translations';
import type { ElevatorProject } from '@/lib/projects';
import { computeEstimates, getEstimate } from '@/lib/elevatorCalculations';

interface ProjectCardProps {
  project: ElevatorProject;
  index: number;
  busy: boolean;
  ownerName?: string;
  /** Assigned by an administrator: viewable and editable, but not copyable or deletable. */
  shared?: boolean;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function ProjectCard({ project, index, busy, ownerName, shared, onOpen, onDuplicate, onDelete }: ProjectCardProps) {
  const { t, formatNumber, formatDate } = useLanguage();
  const estimates = computeEstimates(project.category, project.specs);
  const headline = project.category === 'escalator'
    ? getEstimate(estimates, 'escalatorLength')
    : getEstimate(estimates, 'travelHeight');
  const headlineLabel = project.category === 'escalator' ? 'designer.escalatorLength' : 'designer.travelHeight';

  return (
    <article
      className="card animate-fade-up flex flex-col gap-5 p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <span className="inline-block rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800">
            {t(`category.${project.category}` as TranslationKey)}
          </span>
          <h3 className="truncate text-lg font-bold text-primary-950">{project.name}</h3>
          {ownerName && (
            <p className="text-xs text-slate-500">{t('dashboard.owner')}: {ownerName}</p>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm">
        <div>
          <dt className="text-xs text-slate-500">{t(headlineLabel as TranslationKey)}</dt>
          <dd className="font-semibold text-primary-950">{formatNumber(headline)} mm</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">{t('dashboard.updated', { date: formatDate(project.updated_at) })}</dt>
          <dd className="font-semibold text-primary-950">{formatNumber(project.specs.stops ? Number(project.specs.stops) : 0)} {t('field.stops')}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <button type="button" onClick={onOpen} disabled={busy} className="btn-primary flex-1">
          <Pencil className="h-4 w-4" />
          {t('common.open')}
        </button>
        {!shared && (<>
        <button type="button" onClick={onDuplicate} disabled={busy} className="btn-ghost px-3" aria-label={t('common.duplicate')} title={t('common.duplicate')}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
        </button>
        <button type="button" onClick={onDelete} disabled={busy} className="btn-ghost px-3 text-error-700 hover:border-error-200 hover:bg-error-50" aria-label={t('common.delete')} title={t('common.delete')}>
          <Trash2 className="h-4 w-4" />
        </button>
        </>)}
      </div>
    </article>
  );
}
