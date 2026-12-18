import { useRef } from 'react';
import { useLanguage } from '@/i18n/useLanguage';
import { CATEGORIES, buildDefaultSpecs, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';
import { computeEngineeringReport, validateSpecs } from '@/lib/elevatorCalculations';
import { GuidedSpecsForm } from '@/components/designer/GuidedSpecsForm';
import { StandardsCheckPanel } from '@/components/designer/StandardsCheckPanel';
import { Elevator3DView } from '@/components/designer/Elevator3DView';
import { ComponentTablesPanel } from '@/components/designer/ComponentTablesPanel';
import { ElevatorSheet } from '@/components/designer/ElevatorSheet';
import { QuoteRequestPanel } from '@/components/designer/QuoteRequestPanel';

type LiftCategory = Exclude<ElevatorCategory, 'escalator'>;
type Props = { profile?: { category: ElevatorCategory; specs: Specs }; onChange: (category: LiftCategory, specs: Specs) => void };

const NAMES: Record<LiftCategory, [string, string]> = {
  passenger: ['مسافری', 'Passenger'], freight: ['بار', 'Freight'], hospital: ['بیمارستانی', 'Hospital'],
  home: ['خانگی', 'Home'], car_lift: ['خودروبر', 'Car lift'], industrial: ['صنعتی', 'Industrial'],
};
const categories = CATEGORIES.filter((category): category is LiftCategory => category !== 'escalator');

export default function LegacyLiftDesignerPanel({ profile, onChange }: Props) {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const category: LiftCategory = profile?.category && categories.includes(profile.category as LiftCategory) ? (profile.category as LiftCategory) : 'passenger';
  const specs: Specs = profile?.specs ?? buildDefaultSpecs(category);
  const latest = useRef(specs);
  latest.current = specs;

  const change = (key: string, value: string | number) => {
    latest.current = { ...latest.current, [key]: value };
    onChange(category, latest.current);
  };
  const issues = new Map(validateSpecs(category, specs).map((issue) => [issue.key, issue.reason === 'required' ? ('required' as const) : ('range' as const)]));
  const report = computeEngineeringReport(category, specs, lang);
  const isNew = JSON.stringify(specs) === JSON.stringify(buildDefaultSpecs(category));
  const name = fa ? 'پروژه آسانسور' : 'Lift project';

  return (
    <div className="mt-4 space-y-6 text-slate-800" dir={fa ? 'rtl' : 'ltr'}>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <p className="text-xs font-bold tracking-widest text-amber-700">ILIANA LIFT / LIFT DESIGNER</p>
        <h2 className="mt-1 text-xl font-extrabold text-primary-950">{fa ? 'طراحی مهندسی آسانسور' : 'Lift engineering design'}</h2>
        <p className="mt-1 text-sm text-slate-600">{fa ? 'نوع آسانسور و سیستم را انتخاب کنید و جدول‌ها را به‌ترتیب کامل کنید. ابعاد اصلی به محیط CAD منتقل می‌شود.' : 'Choose the lift and system, then complete the tables in order. Main dimensions are passed to the CAD environment.'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((item) => (
            <button key={item} type="button" onClick={() => onChange(item, buildDefaultSpecs(item))} aria-pressed={item === category} className="min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold aria-pressed:border-[#122f40] aria-pressed:bg-[#122f40] aria-pressed:text-white">{NAMES[item][fa ? 0 : 1]}</button>
          ))}
        </div>
        <div className="mt-6">
          <GuidedSpecsForm key={category} category={category} specs={specs} onChange={change} issues={issues} startUnlocked={!isNew} />
        </div>
      </section>

      <Elevator3DView category={category} specs={specs} />
      <StandardsCheckPanel category={category} specs={specs} />
      <ComponentTablesPanel category={category} specs={specs} onChange={change} />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-xl font-extrabold text-primary-950">{fa ? 'نتایج محاسبات پایه' : 'Base calculation results'}</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {report.estimates.map((item) => (
            <div key={item.id} className="rounded-xl border border-slate-200 p-3">
              <div className="text-xs text-slate-500">{item.id.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}</div>
              <b className="mt-1 block tabular-nums">{item.value.toLocaleString(fa ? 'fa-IR' : 'en-US')} <small className="font-normal text-slate-500">{item.unit}</small></b>
            </div>
          ))}
        </div>
        <details className="mt-4 rounded-xl border border-slate-200 p-3">
          <summary className="cursor-pointer text-sm font-medium">{fa ? 'مفروضات، مراحل و محدودیت‌های محاسبه' : 'Assumptions, steps and limitations'}</summary>
          <div className="mt-2 grid gap-3 text-xs leading-5 text-slate-600">
            <div><b>{fa ? 'مفروضات' : 'Assumptions'}</b>{report.assumptions.map((item, index) => <p key={index}>{item}</p>)}</div>
            <div><b>{fa ? 'مراحل محاسبه' : 'Calculation steps'}</b>{report.calculationSteps.map((item, index) => <p key={index}>{item}</p>)}</div>
            <div><b>{fa ? 'محدودیت‌ها' : 'Limitations'}</b>{report.limitations.map((item, index) => <p key={index}>{item}</p>)}</div>
          </div>
        </details>
        <p className="mt-3 text-[11px] text-slate-500">{fa ? 'این بخش جایگزین محاسبات تأییدشده، نقشه سازنده یا بررسی مهندس دارای صلاحیت نیست.' : 'This does not replace verified calculations, manufacturer drawings or review by a qualified engineer.'}</p>
      </section>

      <ElevatorSheet category={category} specs={specs} name={name} />
      <QuoteRequestPanel category={category} specs={specs} name={name} />
    </div>
  );
}
