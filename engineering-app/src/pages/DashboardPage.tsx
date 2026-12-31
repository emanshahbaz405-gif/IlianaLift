import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { createProject, deleteProject, listProjects, type ElevatorProject } from '@/lib/projects';
import { listProfiles, updateProfileRole, type Profile } from '@/lib/profiles';
import { useAuth } from '@/auth/useAuth';
import type { TranslationKey } from '@/i18n/translations';
import type { View } from '@/lib/view';
import { ProjectCard } from '@/components/dashboard/ProjectCard';
import { listConsultations, updateConsultationStatus, type ConsultationRequest, type ConsultationStatus } from '@/lib/consultations';
import { CommercialDashboard } from '@/components/dashboard/CommercialDashboard';
import { PartnerWorkflowPanel } from '@/components/dashboard/PartnerWorkflowPanel';
import { EquipmentPricingAdmin } from '@/components/dashboard/EquipmentPricingAdmin';
import { SmartPricingAdmin } from '@/components/dashboard/SmartPricingAdmin';
import { AdminEngineeringProjects } from '@/components/dashboard/AdminEngineeringProjects';
import { AdminEmailPanel } from '@/components/dashboard/AdminEmailPanel';
import { SupportInbox } from '@/components/SupportInbox';
import { AdminPublicMessages } from '@/components/dashboard/AdminPublicMessages';
import { apiUrl } from '@/lib/api';

interface DashboardPageProps {
  onNavigate: (view: View) => void;
}

type LoadState = 'loading' | 'ready' | 'error';

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { t, formatNumber } = useLanguage();
  const { isAdmin, user, profile } = useAuth();
  const isOwner = Boolean(profile?.is_owner);
  const { lang, formatDate } = useLanguage();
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
  const [consultations, setConsultations] = useState<ConsultationRequest[]>([]);
  const [savingConsultationId, setSavingConsultationId] = useState<string | null>(null);
  const [pendingPriceCount, setPendingPriceCount] = useState(0);

  useEffect(() => {
    let active = true;
    listProjects()
      .then(async (rows) => {
        if (!active) return;
        setProjects(rows);
        if (isOwner) {
          try {
            const [users, requests] = await Promise.all([listProfiles(), listConsultations()]);
            if (active) {
              setProfiles(users);
              setOwnerMap(new Map(users.map((item) => [item.user_id, item])));
              setConsultations(requests);
            }
          } catch (error) {
            if (active) {
              setProfileError(error instanceof Error ? error.message : (lang === 'fa' ? 'دریافت اطلاعات مدیریت کاربران و درخواست‌های مشاوره ناموفق بود.' : 'Could not load admin users and consultation requests.'));
            }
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
  }, [reloadKey, isOwner, lang]);

  useEffect(() => {
    if (!isOwner) { setPendingPriceCount(0); return; }
    let active = true;
    const refreshPendingPrices = () => {
      fetch(apiUrl('/api/admin/pricing'), { credentials: 'include', headers: { Accept: 'application/json' } })
        .then(async (response) => {
          if (!response.ok) return null;
          return await response.json() as { pending?: number };
        })
        .then((data) => { if (active && data) setPendingPriceCount(Number(data.pending || 0)); })
        .catch(() => { if (active) setPendingPriceCount(0); });
    };
    refreshPendingPrices();
    window.addEventListener('iliana:pricing-updated', refreshPendingPrices);
    return () => { active = false; window.removeEventListener('iliana:pricing-updated', refreshPendingPrices); };
  }, [isOwner]);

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

  const handleConsultationStatusChange = async (request: ConsultationRequest, status: ConsultationStatus) => {
    if (request.status === status) return;
    setSavingConsultationId(request.id);
    setProfileError(null);
    try {
      await updateConsultationStatus(request.id, status);
      setConsultations((current) => current.map((item) => item.id === request.id ? { ...item, status } : item));
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Request status could not be updated');
    } finally {
      setSavingConsultationId(null);
    }
  };

  const consultationStatusLabel = (status: ConsultationStatus) => {
    const fa: Record<ConsultationStatus, string> = { new: 'جدید', contacted: 'تماس گرفته شد', quoted: 'پیش‌فاکتور صادر شد', closed: 'بسته‌شده', spam: 'نامعتبر' };
    const en: Record<ConsultationStatus, string> = { new: 'New', contacted: 'Contacted', quoted: 'Quoted', closed: 'Closed', spam: 'Spam' };
    return (lang === 'fa' ? fa : en)[status];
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
    <div id="admin-dashboard-top" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-primary-950">{t('dashboard.title')}</h1>
          <p className="max-w-2xl text-slate-600 leading-relaxed">{isAdmin ? t('dashboard.adminSubtitle') : user?.role === 'partner' ? (lang==='fa'?'پروژه‌هایی که مدیر به شما تخصیص داده است.':'Projects assigned to you by an administrator.') : t('dashboard.subtitle')}</p>
        </div>
        {user?.role !== 'partner' && <button type="button" onClick={() => onNavigate({ name: 'newProject' })} className="btn-accent self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          {t('common.newProject')}
        </button>}
      </div>

      {isOwner && (
        <nav aria-label={lang === 'fa' ? 'دسته‌بندی بخش‌های مدیریت' : 'Admin workspace groups'} className="sticky top-2 z-30 mb-8 grid gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur md:grid-cols-3">
          {[
            { title: lang === 'fa' ? 'مشتری و ارتباطات' : 'Customer relations', items: [
              ['admin-consultations', lang === 'fa' ? 'درخواست‌های مشاوره' : 'Consultations'],
              ['admin-messages', lang === 'fa' ? 'پیام‌ها و گفت‌وگوها' : 'Messages & conversations'],
            ] },
            { title: lang === 'fa' ? 'فروش و امور مالی' : 'Sales & finance', items: [
              ['admin-commercial', lang === 'fa' ? 'استعلام، پیش‌فاکتور، سفارش و فاکتور' : 'Inquiries, quotations & orders'],
            ] },
            { title: lang === 'fa' ? 'مدیریت سامانه و عملیات' : 'Platform & operations', items: [
              ['admin-users', lang === 'fa' ? 'کاربران و نقش‌ها' : 'Users & roles'],
              ['admin-equipment', lang === 'fa' ? 'کاتالوگ و قیمت‌ها' : 'Catalogue & pricing'],
              ['admin-partners', lang === 'fa' ? 'همکاران و پروژه‌ها' : 'Partners & projects'],
              ['admin-engineering', lang === 'fa' ? 'پروژه‌های مهندسی' : 'Engineering'],
            ] },
          ].map(group => (
            <section key={group.title} className="min-w-0">
              <h2 className="mb-2 text-xs font-black text-slate-500">{group.title}</h2>
              <div className="flex flex-wrap gap-2">
                {group.items.map(([targetId, label]) => (
                  <button key={targetId} type="button" aria-controls={targetId} onClick={() => {
                    const target = document.getElementById(targetId);
                    if (target instanceof HTMLDetailsElement) target.open = true;
                    window.requestAnimationFrame(() => {
                      target?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
                    });
                  }} className="min-h-11 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-primary-800 transition hover:bg-primary-50">{label}</button>
                ))}
              </div>
            </section>
          ))}
        </nav>
      )}
      {isOwner && (
        <details id="admin-users" className="mb-6">
          <summary className="cursor-pointer list-none rounded-xl border border-slate-200 bg-white px-6 py-4 font-bold text-primary-950 shadow-sm">
            {lang === 'fa' ? 'مدیریت کاربران و نقش‌ها' : 'User and role management'} <span className="ms-2 text-xs font-normal text-slate-500">{formatNumber(profiles.length)} {lang === 'fa' ? 'حساب · برای مشاهده باز کنید' : 'accounts · Expand to view'}</span>
          </summary>
        <section className="card mt-3 overflow-hidden">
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
        </details>
      )}

      {isOwner && (
        <details id="admin-consultations" className="mb-6">
          <summary className="cursor-pointer list-none rounded-xl border border-slate-200 bg-white px-6 py-4 font-bold text-primary-950 shadow-sm">
            {lang === 'fa' ? 'درخواست‌های مشاوره' : 'Consultation requests'} <span className="ms-2 text-xs font-normal text-slate-500">{formatNumber(consultations.length)} {lang === 'fa' ? 'درخواست · برای مشاهده باز کنید' : 'requests · Expand to view'}</span>
          </summary>
        <section className="card mt-3 overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-primary-950">{lang === 'fa' ? 'درخواست‌های مشاوره' : 'Consultation requests'}</h2>
              <p className="mt-1 text-sm text-slate-500">{lang === 'fa' ? 'درخواست‌های ثبت‌شده پس از تأیید پیامکی شماره موبایل.' : 'Requests saved after SMS phone verification.'}</p>
            </div>
            <span className="text-sm text-slate-500">{formatNumber(consultations.length)} {lang === 'fa' ? 'درخواست' : 'requests'}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">{lang === 'fa' ? 'مشتری و تماس' : 'Customer'}</th>
                  <th className="px-5 py-3">{lang === 'fa' ? 'خدمت' : 'Service'}</th>
                  <th className="px-5 py-3">{lang === 'fa' ? 'شرح درخواست' : 'Request details'}</th>
                  <th className="px-5 py-3">{lang === 'fa' ? 'تاریخ' : 'Created'}</th>
                  <th className="px-5 py-3">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consultations.map((request) => (
                  <tr key={request.id} className="align-top">
                    <td className="px-5 py-4">
                      <div className="font-medium text-primary-950">{request.name}</div>
                      <div dir="ltr" className="mt-1 text-xs text-slate-500">{request.phone}</div>
                      {request.email && <div className="mt-1 text-xs text-slate-500">{request.email}</div>}
                    </td>
                    <td className="px-5 py-4 text-slate-700">{request.service_type}</td>
                    <td className="max-w-sm whitespace-pre-wrap px-5 py-4 text-slate-600">{request.message}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{formatDate(request.created_at)}</td>
                    <td className="px-5 py-4">
                      <select
                        value={request.status}
                        disabled={savingConsultationId === request.id}
                        onChange={(event) => void handleConsultationStatusChange(request, event.target.value as ConsultationStatus)}
                        aria-label={lang === 'fa' ? `وضعیت درخواست ${request.name}` : `Status for request by ${request.name}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-60"
                      >
                        {(['new', 'contacted', 'quoted', 'closed', 'spam'] as ConsultationStatus[]).map((status) => <option key={status} value={status}>{consultationStatusLabel(status)}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
                {consultations.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-500">{lang === 'fa' ? 'هنوز درخواستی ثبت نشده است.' : 'No consultation requests yet.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        </details>
      )}



      {isAdmin && <details id="admin-messages" className="card mb-6 p-4">
        <summary className="cursor-pointer list-none font-bold text-primary-950">{lang === 'fa' ? 'ایمیل‌ها و صندوق پیام‌های مشتریان' : 'Email and customer message inbox'} <span className="ms-2 text-xs font-normal text-slate-500">{lang === 'fa' ? 'برای مشاهده باز کنید' : 'Expand to view'}</span></summary>
        <div className="mt-5 space-y-6">{isOwner && <><AdminEmailPanel /><AdminPublicMessages /></>}<SupportInbox admin canCompose={isOwner} /></div>
      </details>}
      {isOwner && <details id="admin-engineering" className="card mb-6 p-4">
        <summary className="cursor-pointer list-none font-bold text-primary-950">{lang === 'fa' ? 'پروژه‌های مهندسی و نمایش مدل سه‌بعدی' : 'Engineering projects and 3D model viewer'} <span className="ms-2 text-xs font-normal text-slate-500">{lang === 'fa' ? 'برای مشاهده باز کنید' : 'Expand to view'}</span></summary>
        <div className="mt-5"><AdminEngineeringProjects /></div>
      </details>}
      {isOwner && <details id="admin-equipment" className="card mb-6 p-4">
        <summary className="cursor-pointer list-none font-bold text-primary-950">{lang === 'fa' ? 'مدیریت کاتالوگ قطعات، تصاویر و قیمت‌ها' : 'Equipment catalogue, images and pricing'} {pendingPriceCount > 0 && <span className="ms-2 inline-flex rounded-full bg-amber-100 px-2 py-1 text-xs font-black text-amber-900">{formatNumber(pendingPriceCount)} {lang === 'fa' ? 'قیمت در انتظار تأیید' : 'pending prices'}</span>} <span className="ms-2 text-xs font-normal text-slate-500">{lang === 'fa' ? 'برای مشاهده باز کنید' : 'Expand to view'}</span></summary>
        <div className="mt-5 space-y-6"><SmartPricingAdmin /><EquipmentPricingAdmin /></div>
      </details>}
      {isOwner && <details id="admin-partners" className="card mb-6 p-4">
        <summary className="cursor-pointer list-none font-bold text-primary-950">{lang === 'fa' ? 'مدیریت همکاران و تخصیص پروژه' : 'Partner approvals and project assignments'} <span className="ms-2 text-xs font-normal text-slate-500">{lang === 'fa' ? 'برای مشاهده باز کنید' : 'Expand to view'}</span></summary>
        <div className="mt-5"><PartnerWorkflowPanel projects={projects} /></div>
      </details>}
      {user?.role === 'customer' ? <CommercialDashboard isAdmin={false} isCustomer projects={projects} /> : isOwner ? (
        <details id="admin-commercial" className="card mb-6 p-4">
          <summary className="cursor-pointer list-none font-bold text-primary-950">{lang === 'fa' ? 'امور تجاری، استعلام‌ها، پیش‌فاکتورها و سفارش‌ها' : 'Commercial operations, inquiries, quotes and orders'} <span className="ms-2 text-xs font-normal text-slate-500">{lang === 'fa' ? 'برای مشاهده باز کنید' : 'Expand to view'}</span></summary>
          <div className="mt-5"><CommercialDashboard isAdmin isCustomer={false} projects={projects} /></div>
        </details>
      ) : null}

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

      {loadState === 'ready' && projects.length === 0 && user?.role === 'partner' && <div className="card mx-auto max-w-lg p-8 text-center text-sm text-slate-600">{lang==='fa'?'هنوز پروژه‌ای به حساب همکار شما تخصیص داده نشده است.':'No projects have been assigned to your partner account yet.'}</div>}
      {loadState === 'ready' && projects.length === 0 && user?.role !== 'partner' && (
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
                ownerName={isOwner ? ownerMap.get(project.user_id)?.full_name : undefined}
                onOpen={() => onNavigate({ name: 'cadWorkspace', equipmentType: project.category === 'escalator' ? 'escalator' : 'elevator', legacyProjectId: project.id })}
                onDuplicate={() => handleDuplicate(project)}
                onDelete={() => setPendingDelete(project)}
                canManage={user?.role !== 'partner'}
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
