import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { createProject, deleteProject, listProjects, type ElevatorProject } from '@/lib/projects';
import { listProfiles, updateProfileRole, type Profile } from '@/lib/profiles';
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
  const { isAdmin, user } = useAuth();
  const { lang } = useLanguage();
  const [projects, setProjects] = useState<ElevatorProject[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<ElevatorProject | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<TranslationKey | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [ownerMap, setOwnerMap] = useState<Map<string, Profile>>(new Map());
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [savingRoleUserId, setSavingRoleUserId] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listProjects()
      .then(async (rows) => {
        if (!active) return;
        setProjects(rows);
        if (isAdmin) {
          try {
            const users = await listProfiles();
            if (active) {
              setProfiles(users);
              setOwnerMap(new Map(users.map((item) => [item.user_id, item])));
            }
          } catch {
            // Project access remains available even if the admin user list cannot be loaded.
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

  const handleRoleChange = async (profile: Profile, role: Profile["role"]) => {
    if (profile.user_id === user?.id || profile.role === role) return;
    setSavingRoleUserId(profile.user_id);
    setProfileError(null);
    try {
      await updateProfileRole(profile.user_id, role);
      setProfiles((current) => current.map((item) => item.user_id === profile.user_id ? { ...item, role, is_admin: role === 'admin' } : item));
      setOwnerMap((current) => {
        const next = new Map(current);
        const existing = next.get(profile.user_id);
        if (existing) next.set(profile.user_id, { ...existing, role, is_admin: role === 'admin' });
        return next;
      });
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Role could not be updated');
    } finally {
      setSavingRoleUserId(null);
    }
  };

  const roleLabel = (role: Profile["role"]) => {
    if (lang === 'fa') return role === 'admin' ? 'مدیر' : role === 'partner' ? 'همکار' : 'مشتری';
    return role === 'admin' ? 'Administrator' : role === 'partner' ? 'Partner' : 'Customer';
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

      {isAdmin && (
        <section className="card mb-10 overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-primary-950">{lang === 'fa' ? 'مدیریت کاربران و نقش‌ها' : 'User and role management'}</h2>
              <p className="mt-1 text-sm text-slate-500">{lang === 'fa' ? 'تغییر نقش فقط از طریق سرور و با ثبت سابقه انجام می‌شود.' : 'Role changes are enforced by the Worker and recorded in the audit log.'}</p>
            </div>
            <span className="text-sm text-slate-500">{formatNumber(profiles.length)} {lang === 'fa' ? 'حساب' : 'accounts'}</span>
          </div>
          {profileError && <p role="alert" className="px-6 pt-4 text-sm text-error-700">{profileError}</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">{lang === 'fa' ? 'کاربر' : 'User'}</th>
                  <th className="px-6 py-3">{lang === 'fa' ? 'موبایل' : 'Mobile'}</th>
                  <th className="px-6 py-3">{lang === 'fa' ? 'نقش' : 'Role'}</th>
                  <th className="px-6 py-3">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profiles.map((profile) => (
                  <tr key={profile.user_id}>
                    <td className="px-6 py-4">
                      <div className="font-medium text-primary-950">{profile.full_name}</div>
                      <div className="text-xs text-slate-500">{profile.email || profile.user_id}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600" dir="ltr">{profile.phone}</td>
                    <td className="px-6 py-4">
                      <select
                        value={profile.role}
                        disabled={savingRoleUserId === profile.user_id || profile.user_id === user?.id}
                        onChange={(event) => void handleRoleChange(profile, event.target.value as Profile["role"])}
                        aria-label={lang === 'fa' ? `نقش ${profile.full_name}` : `Role for ${profile.full_name}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <option value="customer">{roleLabel('customer')}</option>
                        <option value="partner">{roleLabel('partner')}</option>
                        <option value="admin">{roleLabel('admin')}</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {profile.user_id === user?.id ? (lang === 'fa' ? 'حساب فعلی' : 'Current account') : savingRoleUserId === profile.user_id ? (lang === 'fa' ? 'در حال ذخیره…' : 'Saving…') : (lang === 'fa' ? 'فعال' : 'Active')}
                    </td>
                  </tr>
                ))}
                {profiles.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">{lang === 'fa' ? 'کاربری ثبت نشده است.' : 'No accounts found.'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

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
