import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { ElevatorCategory, Specs } from '@/lib/elevatorCatalog';
import { computeEstimates, getEstimate } from '@/lib/elevatorCalculations';
import { checkStandards, type CheckStatus } from '@/lib/standardsCheck';

const STYLE: Record<CheckStatus, { box: string; icon: typeof CheckCircle2; color: string }> = {
  pass: { box: 'border-emerald-200 bg-emerald-50', icon: CheckCircle2, color: 'text-emerald-600' },
  warn: { box: 'border-amber-200 bg-amber-50', icon: AlertTriangle, color: 'text-amber-600' },
  fail: { box: 'border-rose-200 bg-rose-50', icon: XCircle, color: 'text-rose-600' },
};

export function StandardsCheckPanel({ category, specs }: { category: ElevatorCategory; specs: Specs }) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const estimates = computeEstimates(category, specs);
  const checks = checkStandards(category, specs, getEstimate(estimates, 'pitDepth'), { overheadMm: getEstimate(estimates, 'overheadHeight'), travelMm: getEstimate(estimates, 'travelHeight') });
  if (checks.length === 0) return null;
  const count = (status: CheckStatus) => checks.filter((item) => item.status === status).length;
  return (
    <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-primary-950">{fa ? 'بررسی با استاندارد' : 'Standards check'}</h2>
          <p className="mt-1 text-sm text-slate-600">{fa ? 'مقایسه مشخصات با الزامات اصلی EN 81-20. نتیجه راهنماست و تأیید نهایی با مهندس ناظر است.' : 'Specification compared with key EN 81-20 requirements. Indicative only; final approval rests with the engineer.'}</p>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-700">{count('pass')} {fa ? 'تأیید' : 'pass'}</span>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">{count('warn')} {fa ? 'هشدار' : 'warn'}</span>
          <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-700">{count('fail')} {fa ? 'خطا' : 'fail'}</span>
        </div>
      </div>
      <ul className="space-y-2">
        {checks.map((item) => {
          const { box, icon: Icon, color } = STYLE[item.status];
          return (
            <li key={item.id} className={`flex items-start gap-3 rounded-xl border p-3 ${box}`}>
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} />
              <div>
                <p className="text-sm font-bold text-slate-900">{item.title[fa ? 'fa' : 'en']} <span className="ms-1 text-[11px] font-medium text-slate-500" dir="ltr">{item.ref}</span></p>
                <p className="mt-1 text-sm leading-6 text-slate-700">{item.detail[fa ? 'fa' : 'en']}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
