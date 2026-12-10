import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { createProject, deleteProject, listProjects, type ElevatorProject } from '@/lib/projects';
import { listProfilesForUsers, type Profile } from '@/lib/profiles';
import { useAuth } from '@/auth/useAuth';
import type { TranslationKey } from '@/i18n/translations';
import type { View } from '@/lib/view';
import { ProjectCard } from '@/components/dashboard/ProjectCard';

interface DashboardPageProps {
  onNavigate: (view: View) => void;
}

type LoadState = 'loading' | 'ready' | 'error';

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { t, formatNumber } = useLanguage();
  const { isAdmin } = useAuth();
  const [projects, setProjects] = useState<ElevatorProject[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<ElevatorProject | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<TranslationKey | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [ownerMap, setOwnerMap] = useState<Map<string, Profile>>(new Map());

  useEffect(() => {
    let active = true;
    listProjects()
      .then(async (rows) => {
        if (!active) return;
        setProjects(rows);
        if (isAdmin) {
          const userIds = [...new Set(rows.map((r) => r.user_id))];
          try {
            const owners = await listProfilesForUsers(userIds);
            if (active) setOwnerMap(owners);
          } catch {
            // non-critical: owner names just won't show
          }
        }
        setLoadState('ready');
      })
      .catch(() => {
        if (!active) return;
        setLoadState('error');
      });
    return () => {
      active = false;
    };
  }, [reloadKey, isAdmin]);

  const reload = useCallback(() => {
    setLoadState('loading');
    setReloadKey((key) => key + 1);
  }, []);

  const handleDuplicate = async (project: ElevatorProject) => {
    setBusyId(project.id);
    setActionError(null);
    try {
      await createProject({
        name: `${project.name} ${t('dashboard.copySuffix')}`,
        category: project.category,
        specs: project.specs,
      });
      reload();
    } catch {
      setActionError('common.genericError');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteProject(pendingDelete.id);
      setPendingDelete(null);
      reload();
    } catch {
      setActionError('common.genericError');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-primary-950">{t('dashboard.title')}</h1>
          <p className="max-w-2xl text-slate-600 leading-relaxed">{isAdmin ? t('dashboard.adminSubtitle') : t('dashboard.subtitle')}</p>
        </div>
        <button type="button" onClick={() => onNavigate({ name: 'newProject' })} className="btn-accent self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          {t('common.newProject')}
        </button>
      </div>

      {actionError && (
        <p role="alert" className="mb-6 rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">
          {t(actionError)}
        </p>
      )}

      {loadState === 'loading' && (
        <div className="flex justify-center py-24 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} />
        </div>
      )}

      {loadState === 'error' && (
        <div className="card mx-auto max-w-md p-8 text-center">
          <p className="text-error-700">{t('common.loadError')}</p>
          <button type="button" onClick={reload} className="btn-ghost mt-6">
            {t('common.retry')}
          </button>
        </div>
      )}

      {loadState === 'ready' && projects.length === 0 && (
        <div className="card mx-auto flex max-w-lg animate-fade-up flex-col items-center gap-4 p-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-100 text-accent-700">
            <Plus className="h-7 w-7" />
          </span>
          <h2 className="text-xl font-bold text-primary-950">{t('dashboard.empty')}</h2>
          <p className="text-slate-600 leading-relaxed">{t('dashboard.emptyBody')}</p>
          <button type="button" onClick={() => onNavigate({ name: 'newProject' })} className="btn-primary mt-2">
            {t('common.newProject')}
          </button>
        </div>
      )}

      {loadState === 'ready' && projects.length > 0 && (
        <>
          <p className="mb-6 text-sm text-slate-500">
            {t('dashboard.count', { count: formatNumber(projects.length) })}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={index}
                busy={busyId === project.id}
                ownerName={isAdmin ? ownerMap.get(project.user_id)?.full_name : undefined}
                onOpen={() => onNavigate({ name: 'designer', target: { mode: 'edit', projectId: project.id } })}
                onDuplicate={() => handleDuplicate(project)}
                onDelete={() => setPendingDelete(project)}
              />
            ))}
          </div>
        </>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary-950/50 p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" className="card w-full max-w-md animate-fade-up p-6">
            <h2 className="text-lg font-bold text-primary-950">{t('dashboard.deleteTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{t('dashboard.deleteBody')}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setPendingDelete(null)} disabled={isDeleting} className="btn-ghost">
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 rounded-xl bg-error-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-error-700 disabled:opacity-60"
              >
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {isDeleting ? t('common.deleting') : t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
