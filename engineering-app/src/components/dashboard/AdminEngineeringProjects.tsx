import { lazy, Suspense, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, FolderKanban, Loader2, RefreshCw, UserRound } from 'lucide-react';
import { getEngineeringProjectForAdmin, listAllEngineeringProjects, type AdminEngineeringProject, type AdminEngineeringProjectDetail } from '@/lib/adminEngineeringProjects';
import { assignEngineeringProjectPartner, listEngineeringProjectAssignments, listPartnerApplications, removeEngineeringProjectPartner, type EngineeringProjectAssignment, type PartnerApplication } from '@/lib/partners';
const AdminProjectModelViewer = lazy(() => import('@/components/dashboard/AdminProjectModelViewer').then(module => ({ default: module.AdminProjectModelViewer })));

const dateLabel = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('fa-IR');
};
const valueLabel = (value: unknown) => typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value ?? '—');

export function AdminEngineeringProjects() {
  const [projects, setProjects] = useState<AdminEngineeringProject[]>([]);
  const [selected, setSelected] = useState<AdminEngineeringProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [partners, setPartners] = useState<PartnerApplication[]>([]);
  const [assignments, setAssignments] = useState<EngineeringProjectAssignment[]>([]);
  const [assignmentTarget, setAssignmentTarget] = useState<Record<string, string>>({});
  const [assignmentAccess, setAssignmentAccess] = useState<Record<string, 'view' | 'edit'>>({});
  const [assignmentBusy, setAssignmentBusy] = useState('');

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      const [nextProjects, nextPartners, nextAssignments] = await Promise.all([
        listAllEngineeringProjects(), listPartnerApplications(), listEngineeringProjectAssignments(),
      ]);
      setProjects(nextProjects);
      setPartners(nextPartners);
      setAssignments(nextAssignments);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خطا در دریافت پروژه‌ها');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void reload(); }, []);

  const assignPartner = async (projectId: string) => {
    const partnerUserId = assignmentTarget[projectId];
    if (!partnerUserId) return;
    setAssignmentBusy(projectId);
    setError('');
    try {
      await assignEngineeringProjectPartner(projectId, partnerUserId, assignmentAccess[projectId] || 'view');
      setAssignments(await listEngineeringProjectAssignments());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خطا در تخصیص پروژه CAD');
    } finally {
      setAssignmentBusy('');
    }
  };
  const revokePartner = async (projectId: string, partnerUserId: string) => {
    setAssignmentBusy(projectId);
    setError('');
    try {
      await removeEngineeringProjectPartner(projectId, partnerUserId);
      setAssignments(await listEngineeringProjectAssignments());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خطا در لغو دسترسی CAD');
    } finally {
      setAssignmentBusy('');
    }
  };

  const openProject = async (project: AdminEngineeringProject) => {
    setDetailLoading(true);
    setError('');
    try {
      setSelected(await getEngineeringProjectForAdmin(project.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خطا در بازکردن پروژه');
    } finally {
      setDetailLoading(false);
    }
  };

  return <section className="card mb-8 overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-5 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-primary-950"><FolderKanban className="h-5 w-5 text-accent-600"/><h2 className="text-lg font-bold">پروژه‌های مهندسی مشتریان</h2></div>
        <p className="mt-1 text-sm text-slate-500">فهرست پروژه‌های ذخیره‌شده همه مشتریان؛ مشاهده جزئیات فقط برای مدیر مجاز است.</p>
      </div>
      <button type="button" onClick={() => void reload()} disabled={loading} className="btn-ghost inline-flex items-center gap-2">
        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}/> بروزرسانی
      </button>
    </div>
    {error && <p role="alert" className="mx-5 mt-4 rounded-lg bg-error-50 p-3 text-sm text-error-700 sm:mx-6">{error}</p>}
    {loading ? <div className="flex justify-center p-10 text-slate-500"><Loader2 className="h-6 w-6 animate-spin"/></div> :
      projects.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">هنوز پروژه مهندسی ذخیره‌شده‌ای وجود ندارد.</p> :
      <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
        {projects.map((project) => <article key={project.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-bold text-primary-950">{project.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{project.equipmentType === 'escalator' ? 'پله‌برقی' : 'آسانسور'} · نسخه {project.revision}</p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{dateLabel(project.updatedAt)}</span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-sm text-slate-600"><UserRound className="h-4 w-4"/><span>{project.owner.fullName || 'مشتری'}</span></div>
          <p className="mt-1 text-xs text-slate-500" dir="ltr">{project.owner.email || project.owner.phone || project.owner.userId}</p>
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <h4 className="text-sm font-semibold text-primary-950">دسترسی همکار به پروژه CAD</h4>
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <select aria-label="همکار تأییدشده" value={assignmentTarget[project.id] || ''} onChange={event => setAssignmentTarget(current => ({ ...current, [project.id]: event.target.value }))} className="min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm">
                <option value="">انتخاب همکار تأییدشده</option>
                {partners.filter(partner => partner.status === 'approved').map(partner => <option key={partner.user_id} value={partner.user_id}>{partner.full_name} · {partner.email}</option>)}
              </select>
              <select aria-label="سطح دسترسی CAD" value={assignmentAccess[project.id] || 'view'} onChange={event => setAssignmentAccess(current => ({ ...current, [project.id]: event.target.value as 'view' | 'edit' }))} className="min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm">
                <option value="view">فقط مشاهده</option><option value="edit">مشاهده و ویرایش</option>
              </select>
              <button type="button" disabled={!assignmentTarget[project.id] || assignmentBusy === project.id} onClick={() => void assignPartner(project.id)} className="min-h-10 rounded-lg bg-primary-900 px-3 text-sm font-medium text-white disabled:opacity-50">تخصیص</button>
            </div>
            <div className="mt-3 space-y-2">
              {assignments.filter(item => item.project_id === project.id).map(item => <div key={item.partner_user_id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white px-3 py-2 text-xs">
                <span>{item.full_name} · {item.access_level === 'edit' ? 'مشاهده و ویرایش' : 'فقط مشاهده'}</span>
                <button type="button" disabled={assignmentBusy === project.id} onClick={() => void revokePartner(project.id, item.partner_user_id)} className="text-error-700 underline">لغو دسترسی</button>
              </div>)}
              {!assignments.some(item => item.project_id === project.id) && <p className="text-xs text-slate-500">هنوز همکاری به این پروژه CAD تخصیص داده نشده است.</p>}
            </div>
          </div>
          <button type="button" onClick={() => void openProject(project)} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-900 px-4 py-2 text-sm font-medium text-white hover:bg-primary-800">
            مشاهده جزئیات <ChevronDown className="h-4 w-4"/>
          </button>
        </article>)}
      </div>}
    {detailLoading && <div className="flex items-center justify-center gap-2 border-t p-5 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin"/> در حال بازکردن پروژه…</div>}
    {selected && <div className="border-t border-slate-200 bg-slate-50 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="text-lg font-bold text-primary-950">{selected.name}</h3><p className="mt-1 text-xs text-slate-500">مالک پروژه: {selected.owner.fullName} · نسخه {selected.snapshot.revision}</p></div>
        <button type="button" onClick={() => setSelected(null)} className="btn-ghost inline-flex min-h-11 items-center gap-2">بستن <ChevronUp className="h-4 w-4"/></button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-white p-3"><p className="text-xs text-slate-500">ایمیل مشتری</p><p className="mt-1 break-all text-sm" dir="ltr">{selected.owner.email || '—'}</p></div>
        <div className="rounded-lg bg-white p-3"><p className="text-xs text-slate-500">شماره تماس</p><p className="mt-1 text-sm" dir="ltr">{selected.owner.phone || '—'}</p></div>
        <div className="rounded-lg bg-white p-3"><p className="text-xs text-slate-500">آخرین ذخیره</p><p className="mt-1 text-sm">{dateLabel(selected.updatedAt)}</p></div>
      </div>
      <Suspense fallback={<div className="mt-5 flex h-64 items-center justify-center rounded-xl bg-slate-900 text-sm text-slate-300">در حال بارگذاری محیط سه‌بعدی…</div>}>
        <AdminProjectModelViewer project={selected.snapshot.document.project} />
      </Suspense>
      <h4 className="mt-5 font-semibold text-primary-950">پارامترهای ذخیره‌شده</h4>
      {(() => {
        const model = selected.snapshot.document.project;
        const parameters = (model.parameters && typeof model.parameters === 'object' ? model.parameters : {}) as Record<string, unknown>;
        const entries = Object.entries(parameters);
        return entries.length ? <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{entries.map(([key, value]) => <div key={key} className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-xs text-slate-500">{key}</p><p className="mt-1 break-all text-sm font-medium text-slate-800">{valueLabel(value)}</p></div>)}</div> : <p className="mt-2 text-sm text-slate-500">پارامتر مستقیمی در این سند ثبت نشده است؛ جزئیات مدل در فایل پروژه محفوظ است.</p>;
      })()}
      <p className="mt-4 text-xs text-slate-500">شناسه پروژه: <span dir="ltr">{selected.id}</span></p>
    </div>}
  </section>;
}
