import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '@/i18n/useLanguage';
import { assignPartner, listAssignableProjects, unassignPartner, type AssignableProject } from '@/lib/assignments';
import type { Profile } from '@/lib/profiles';

export function ProjectAssignments({ profiles }: { profiles: Profile[] }) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const [projects, setProjects] = useState<AssignableProject[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const partners = profiles.filter((item) => item.role === 'partner');

  const load = useCallback(() => listAssignableProjects().then(setProjects).catch(() => setError(true)), []);
  useEffect(() => { void load(); }, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(false);
    try {
      await action();
      await load();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card mb-10 p-6">
      <h2 className="text-lg font-bold text-primary-950">{fa ? 'سپردن پروژه به همکار' : 'Project assignment'}</h2>
      <p className="mt-1 text-sm text-slate-500">{fa ? 'همکار می‌تواند پروژه‌های سپرده‌شده را ببیند و ویرایش کند.' : 'Partners can view and edit the projects assigned to them.'}</p>
      {error && <p role="alert" className="mt-3 text-sm text-error-700">{fa ? 'خطا در ثبت یا دریافت اطلاعات.' : 'Assignments could not be loaded or saved.'}</p>}
      <ul className="mt-4 divide-y divide-slate-100">
        {projects.map((project) => (
          <li key={project.id} className="flex flex-wrap items-center gap-2 py-3 text-sm">
            <span className="font-medium text-primary-950">{project.name}</span>
            {project.partner_ids.map((id) => (
              <button key={id} type="button" disabled={busy} onClick={() => void run(() => unassignPartner(project.id, id))} className="rounded-full bg-primary-50 px-3 py-1 text-xs text-primary-800" title={fa ? 'حذف دسترسی' : 'Remove access'}>
                {profiles.find((item) => item.user_id === id)?.full_name || id} ×
              </button>
            ))}
            <select value="" disabled={busy || partners.length === 0} onChange={(event) => { const id = event.target.value; void run(() => assignPartner(project.id, id)); }} aria-label={fa ? `افزودن همکار به ${project.name}` : `Assign partner to ${project.name}`} className="ms-auto rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              <option value="" disabled>{fa ? 'افزودن همکار…' : 'Add partner…'}</option>
              {partners.filter((item) => item.user_id !== project.user_id && !project.partner_ids.includes(item.user_id)).map((item) => (
                <option key={item.user_id} value={item.user_id}>{item.full_name}</option>
              ))}
            </select>
          </li>
        ))}
        {projects.length === 0 && <li className="py-6 text-center text-sm text-slate-500">{fa ? 'پروژه‌ای وجود ندارد.' : 'No projects.'}</li>}
      </ul>
    </section>
  );
}
