import { AlertTriangle, XCircle } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import type { ElevatorCategory, Specs } from '@/lib/elevatorCatalog';
import { computeEstimates, getEstimate } from '@/lib/elevatorCalculations';
import { COMPONENT_INPUTS, selectComponents } from '@/lib/componentSelection';

const INPUT_LABELS: Record<string, { fa: string; en: string }> = {
  railProfile: { fa: 'پروفیل ریل', en: 'Rail profile' },
  safetyGear: { fa: 'نوع ترمز ایمنی', en: 'Safety gear type' },
  bufferType: { fa: 'نوع ضربه‌گیر', en: 'Buffer type' },
  bracketSpacingMm: { fa: 'فاصله‌ی براکت (میلی‌متر)', en: 'Bracket spacing (mm)' },
};

export function ComponentTablesPanel({ category, specs, onChange }: { category: ElevatorCategory; specs: Specs; onChange: (key: string, value: string | number) => void }) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  if (category === 'escalator' || category === 'car_lift') return null;
  const estimates = computeEstimates(category, specs);
  const travel = getEstimate(estimates, 'travelHeight');
  const total = getEstimate(estimates, 'pitDepth') + travel + getEstimate(estimates, 'overheadHeight');
  const ratedPersons = Number(specs.persons);
  const ratedLoadKg = category === 'passenger' || category === 'home' ? ratedPersons * 75 : Number(specs.loadKg);
  const ropeCount = Number((specs as unknown as Record<string, unknown>).ropeCount);
  const ropeSafetyFactor = estimates.find(item => item.id === 'ropeSafetyFactor')?.value;
  const { rows, issues, recommendedRail } = selectComponents(specs, { totalHeightMm: total, travelMm: travel, ratedLoadKg, ropes: Number.isFinite(ropeCount) && ropeCount > 0 ? ropeCount : undefined, ropeSafetyFactor });
  const selects = Object.keys(COMPONENT_INPUTS) as Array<keyof typeof COMPONENT_INPUTS>;
  const L = (item: { fa: string; en: string }) => (fa ? item.fa : item.en);

  return (
    <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-xl font-extrabold text-primary-950">{fa ? 'انتخاب اجزا و اطلاعات تکمیلی' : 'Components and further data'}</h2>
      <p className="mt-1 text-sm text-slate-600">{fa ? 'بر اساس اطلاعات واردشده، اجزای پیشنهادی محاسبه می‌شوند. هر گزینه را می‌توانید تغییر دهید تا موتور سازگاری آن را بررسی کند. مقادیر راهنما هستند و تأیید نهایی با مهندس است.' : 'Suggested components are derived from your data. Override any choice and the engine checks it. Values are indicative; the engineer gives final approval.'}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {selects.map((key) => (
          <label key={key} className="block space-y-1.5">
            <span className="text-sm font-medium text-primary-900">{L(INPUT_LABELS[key])}{key === 'railProfile' && <span className="ms-2 text-xs text-slate-500">{fa ? `پیشنهاد: ${recommendedRail}` : `suggested: ${recommendedRail}`}</span>}</span>
            <select className="input-field" value={String(specs[key] ?? 'auto')} onChange={(event) => onChange(key, event.target.value)}>
              {COMPONENT_INPUTS[key].map((option) => <option key={option} value={option}>{option === 'auto' ? (fa ? 'خودکار' : 'Automatic') : option}</option>)}
            </select>
          </label>
        ))}
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-primary-900">{L(INPUT_LABELS.bracketSpacingMm)}</span>
          <input className="input-field" type="number" min={1000} max={4000} step={100} value={String(specs.bracketSpacingMm ?? 2500)} onChange={(event) => onChange('bracketSpacingMm', Number(event.target.value))} />
        </label>
      </div>

      {issues.length > 0 && (
        <ul className="mt-5 space-y-2">
          {issues.map((item) => {
            const Icon = item.status === 'fail' ? XCircle : AlertTriangle;
            return (
              <li key={item.id} className={`flex items-start gap-3 rounded-xl border p-3 ${item.status === 'fail' ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'}`}>
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${item.status === 'fail' ? 'text-rose-600' : 'text-amber-600'}`} />
                <div><p className="text-sm font-bold text-slate-900">{L(item.title)}</p><p className="mt-1 text-sm leading-6 text-slate-700">{L(item.detail)}</p></div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3 text-start font-semibold">{fa ? 'جزء' : 'Component'}</th><th className="p-3 text-start font-semibold">{fa ? 'مقدار' : 'Value'}</th><th className="p-3 text-start font-semibold">{fa ? 'توضیح' : 'Note'}</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id}><td className="p-3 font-semibold text-slate-900">{L(row.label)}</td><td className="p-3 text-slate-800" dir="ltr">{row.value}</td><td className="p-3 text-slate-600">{L(row.note)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
