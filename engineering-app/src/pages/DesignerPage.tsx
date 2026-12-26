import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Loader2, Save } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { useAuth } from '@/auth/useAuth';
import type { TranslationKey } from '@/i18n/translations';
import {
  CATEGORIES,
  buildDefaultSpecs,
  type ElevatorCategory,
  type Specs,
} from '@/engineering/elevatorCatalog';
import {
  computeEngineeringReport,
  getWarnings,
  validateSpecs,
  type SpecIssue,
} from '@/engineering/elevatorCalculations';
import { createProject, getProject, updateProject, ProjectConflictError } from '@/lib/projects';
import { clearProjectDraft, readProjectDraft, saveProjectDraft, type ProjectDraftV1 } from '@/lib/projectDrafts';
import type { DesignerTarget, View } from '@/lib/view';
import { GuidedSpecsForm } from '@/components/designer/GuidedSpecsForm';
import { ElevatorDrawing } from '@/components/designer/ElevatorDrawing';
import { Elevator3DView } from '@/components/designer/Elevator3DView';
import { ElevatorSheet } from '@/components/designer/ElevatorSheet';
import { QuoteRequestPanel } from '@/components/designer/QuoteRequestPanel';
import { ComponentTablesPanel } from '@/components/designer/ComponentTablesPanel';
import { StandardsCheckPanel } from '@/components/designer/StandardsCheckPanel';
import { EstimatesPanel } from '@/components/designer/EstimatesPanel';

interface DesignerPageProps {
  target: DesignerTarget;
  onNavigate: (view: View) => void;
}

type LoadState = 'loading' | 'ready' | 'error' | 'notFound';

/** @deprecated No longer routed by App; retained only until legacy-only panels receive a parity review. */
export function DesignerPage({ target, onNavigate }: DesignerPageProps) {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const isEdit = target.mode === 'edit';

  const [category, setCategory] = useState<ElevatorCategory>(
    target.mode === 'create' ? target.category : 'passenger',
  );

  const [specs, setSpecs] = useState<Specs>(() =>
    buildDefaultSpecs(
      target.mode === 'create' ? target.category : 'passenger',
    ),
  );

  const [name, setName] = useState('');
  const [loadState, setLoadState] = useState<LoadState>(
    isEdit ? 'loading' : 'ready',
  );

  const [projectId, setProjectId] = useState<string | null>(null);
  const [revision, setRevision] = useState<number | null>(null);
  const [draftCandidate, setDraftCandidate] = useState<ProjectDraftV1 | null>(null);
  const [hasLocalEdits, setHasLocalEdits] = useState(false);

  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error' | 'conflict'
  >('idle');

  useEffect(() => {
    if (target.mode !== 'edit') return;

    let active = true;

    setLoadState('loading');
    setDraftCandidate(null);
    setHasLocalEdits(false);

    getProject(target.projectId)
      .then((project) => {
        if (!active) return;

        if (!project) {
          setLoadState('notFound');
          return;
        }

        setCategory(project.category);

        setSpecs({
          ...buildDefaultSpecs(project.category),
          ...project.specs,
        });

        setName(project.name);
        setProjectId(project.id);
        setRevision(project.revision);
        const draft = user ? readProjectDraft(project.id, user.id) : null;
        if (draft && draft.savedAt > (Date.parse(project.updated_at) || 0)) setDraftCandidate(draft);
        else if (user) clearProjectDraft(project.id, user.id);
        setLoadState('ready');
      })
      .catch(() => {
        if (!active) return;
        setLoadState('error');
      });

    return () => {
      active = false;
    };
  }, [target, user]);

  useEffect(() => {
    if (target.mode !== 'create' || !user) return;
    setDraftCandidate(readProjectDraft(null, user.id));
    setHasLocalEdits(false);
  }, [target, user]);

  useEffect(() => {
    if (!user || loadState !== 'ready' || !hasLocalEdits || draftCandidate || saveState === 'saved') return;
    const timer = window.setTimeout(() => {
      saveProjectDraft({ schemaVersion: 1, userId: user.id, projectId, name: name.trim(), category, specs, savedAt: Date.now() });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [user, loadState, hasLocalEdits, draftCandidate, saveState, projectId, name, category, specs]);

  const handleCategoryChange = (next: ElevatorCategory) => {
    setCategory(next);
    setSpecs(buildDefaultSpecs(next));
    setHasLocalEdits(true);
    setSaveState('idle');
  };

  const handleSpecChange = (
    key: string,
    value: string | number,
  ) => {
    setSpecs((previous) => ({
      ...previous,
      [key]: value,
    }));

    setHasLocalEdits(true);
    setSaveState('idle');
  };

  const handleNameChange = (value: string) => {
    setName(value);
    setHasLocalEdits(true);
    setSaveState('idle');
  };

  const issues = useMemo(() => {
    const result = validateSpecs(category, specs);
    const map = new Map<string, SpecIssue>();

    for (const issue of result) {
      map.set(issue.key, issue);
    }

    return map;
  }, [category, specs]);

  const report = useMemo(
    () => computeEngineeringReport(category, specs, lang),
    [category, specs, lang],
  );

  const estimates = report.estimates;

  const warnings = useMemo(
    () => getWarnings(category, specs),
    [category, specs],
  );

  const hasIssues = issues.size > 0;

  const formIssues = useMemo(() => {
    const result = new Map<string, 'required' | 'range'>();

    for (const [key, issue] of issues) {
      result.set(key, issue.reason);
    }

    return result;
  }, [issues]);

  const canSave =
    name.trim().length > 0 &&
    !hasIssues &&
    saveState !== 'saving';

  const handleSave = useCallback(async () => {
    if (!name.trim() || hasIssues) return;

    setSaveState('saving');

    try {
      const projectData = {
        name: name.trim(),
        category,
        specs,
      };

      if (projectId) {
        const updated = await updateProject(projectId, projectData, revision ?? 1);
        setRevision(updated.revision);
        if (user) clearProjectDraft(projectId, user.id);
      } else {
        const created = await createProject(projectData);
        setProjectId(created.id);
        setRevision(created.revision);
        if (user) clearProjectDraft(null, user.id);
      }

      setHasLocalEdits(false);
      setDraftCandidate(null);
      setSaveState('saved');
    } catch (error) {
      if (error instanceof ProjectConflictError) {
        setSaveState('conflict');
      } else {
        console.error('Project save failed:', error);
        setSaveState('error');
      }
    }
  }, [projectId, revision, name, hasIssues, specs, category, user]);

  const restoreDraft = () => {
    if (!draftCandidate) return;
    setName(draftCandidate.name);
    setCategory(draftCandidate.category);
    setSpecs(draftCandidate.specs);
    setProjectId(draftCandidate.projectId);
    setHasLocalEdits(true);
    setSaveState('idle');
    setDraftCandidate(null);
  };

  const discardDraft = () => {
    if (!draftCandidate) return;
    clearProjectDraft(draftCandidate.projectId, draftCandidate.userId);
    setDraftCandidate(null);
  };

  if (loadState === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        <Loader2
          className="h-6 w-6 animate-spin"
          aria-label={t('common.loading')}
        />
      </div>
    );
  }

  if (loadState === 'notFound') {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="text-error-700">
          {t('designer.notFound')}
        </p>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'dashboard' })}
          className="btn-ghost mt-6"
        >
          {t('common.back')}
        </button>
      </div>
    );
  }

  if (loadState === 'error') {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="text-error-700">
          {t('designer.loadFailed')}
        </p>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'dashboard' })}
          className="btn-ghost mt-6"
        >
          {t('common.back')}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">

      <button
        type="button"
        onClick={() => onNavigate({ name: 'dashboard' })}
        className="btn-ghost mb-6"
      >
        <ArrowLeft
          className={`h-4 w-4 ${
            lang === 'fa' ? '' : 'rotate-180'
          }`}
        />

        {t('common.back')}
      </button>

      {/* Header */}

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-primary-950">
            {t('designer.title')}
          </h1>

          <p className="text-sm text-slate-600">
            {t('designer.typeLabel')}:
            {' '}
            {t(`category.${category}` as TranslationKey)}
          </p>
        </div>

        <div className="flex items-center gap-3">

          {saveState === 'saved' && (
            <span className="inline-flex items-center gap-1.5 text-sm text-success-700">
              <Check className="h-4 w-4" />
              {t('common.saved')}
            </span>
          )}

          {saveState === 'error' && (
            <span className="text-sm text-error-700">
              {t('designer.saveFailed')}
            </span>
          )}

          {saveState === 'conflict' && (
            <span role="alert" className="text-sm text-error-700">
              {lang === 'fa' ? 'نسخهٔ پروژه در سرور تغییر کرده است؛ صفحه را دوباره بارگذاری کن و تغییرات را بررسی کن.' : 'This project changed on the server. Reload it and review your changes before saving.'}
            </span>
          )}

          <button type="button" onClick={() => category === "escalator" ? onNavigate({ name: "cadWorkspace", equipmentType: "escalator", initialSpecs: specs, initialProjectName: name }) : onNavigate({ name: "cadWorkspace", equipmentType: "elevator", initialCategory: category, initialSpecs: specs, initialProjectName: name })} className="btn-primary">
            {lang === "fa" ? "انتقال به محیط مهندسی پیشرفته" : "Move to advanced engineering"}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="btn-accent"
          >
            {saveState === 'saving' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}

            {saveState === 'saving'
              ? t('common.saving')
              : t('common.save')}
          </button>

        </div>
      </div>

      {draftCandidate && (
        <section className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between" role="status">
          <p className="text-sm text-amber-900">
            {lang === 'fa' ? 'یک پیش‌نویس محلی ذخیره‌نشده پیدا شد. می‌خواهی آن را بازیابی کنی؟' : 'An unsaved local draft was found. Would you like to restore it?'}
          </p>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={restoreDraft} className="btn-primary">
              {lang === 'fa' ? 'بازیابی پیش‌نویس' : 'Restore draft'}
            </button>
            <button type="button" onClick={discardDraft} className="btn-ghost">
              {lang === 'fa' ? 'نادیده گرفتن' : 'Discard'}
            </button>
          </div>
        </section>
      )}

      {/* Project Name */}

      <div className="mb-6">
        <label className="block space-y-2">

          <span className="text-sm font-medium text-primary-900">
            {t('designer.projectName')}
          </span>

          <input
            className="input-field"
            value={name}
            onChange={(event) =>
              handleNameChange(event.target.value)
            }
            placeholder={t('designer.projectNamePlaceholder')}
          />

        </label>
      </div>

      {/* Categories */}

      <div className="mb-8 flex flex-wrap gap-2">

        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              cat === category
                ? 'bg-primary-800 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-primary-50 hover:text-primary-900'
            }`}
          >
            {t(`category.${cat}` as TranslationKey)}
          </button>
        ))}

      </div>

      {/* Validation Errors */}

      {hasIssues && (
        <div className="mb-6 rounded-xl border border-error-200 bg-error-50 p-4">

          <h3 className="mb-2 text-sm font-bold text-error-700">
            {t('designer.errorsTitle')}
          </h3>

          <ul className="space-y-1 text-sm text-error-600">

            {Array.from(issues.entries()).map(([key, issue]) => (
              <li key={key}>
                {issue.reason === 'required'
                  ? t('designer.errorRequired', {
                      field: t(`field.${key}` as TranslationKey),
                    })
                  : t('designer.errorRange', {
                      field: t(`field.${key}` as TranslationKey),
                      min: issue.min,
                      max: issue.max,
                    })}
              </li>
            ))}

          </ul>
        </div>
      )}

      <Elevator3DView category={category} specs={specs} />

      <StandardsCheckPanel category={category} specs={specs} />

      <ComponentTablesPanel category={category} specs={specs} onChange={handleSpecChange} />

      <ElevatorSheet category={category} specs={specs} name={name} />

      <QuoteRequestPanel category={category} specs={specs} name={name} />

      {/* Engineering Report - Always Visible */}

      <section className="mb-8 rounded-2xl border-2 border-sky-200 bg-white p-4 shadow-sm sm:p-6">

        <div className="mb-4">

          <h2 className="text-xl font-extrabold text-primary-950">
            {lang === 'fa'
              ? 'گزارش و برآورد مهندسی'
              : 'Engineering estimates and report'}
          </h2>

          <p className="mt-1 text-sm text-slate-600">
            {lang === 'fa'
              ? 'نتایج، فرمول‌ها، فرضیات و محدودیت‌های محاسبات در این بخش نمایش داده می‌شوند.'
              : 'Results, formulas, assumptions, and calculation limitations are shown here.'}
          </p>

        </div>

        <EstimatesPanel
          estimates={estimates}
          warnings={warnings}
          report={report}
        />

      </section>

      {/* Specifications and Drawing */}

      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">

        <div className="space-y-6">

          <div className="card p-6">

            <h3 className="mb-5 text-lg font-bold text-primary-950">
              {t('designer.specsTitle')}
            </h3>

            <GuidedSpecsForm
              key={category + (projectId ?? 'new')}
              category={category}
              specs={specs}
              onChange={handleSpecChange}
              issues={formIssues}
              startUnlocked={Boolean(projectId) || target.mode !== 'create'}
            />

          </div>

        </div>

        <div>

          <h3 className="mb-5 text-lg font-bold text-primary-950">
            {t('designer.drawingTitle')}
          </h3>

          <ElevatorDrawing
            category={category}
            specs={specs}
          />

        </div>

      </div>

    </div>
  );
}