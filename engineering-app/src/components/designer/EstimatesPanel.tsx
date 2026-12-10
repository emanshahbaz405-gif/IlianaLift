import { useLanguage } from '@/i18n/useLanguage';
import type { TranslationKey } from '@/i18n/translations';
import type { EngineeringReport, Estimate } from '@/lib/elevatorCalculations';

interface EstimatesPanelProps {
  estimates: Estimate[];
  warnings: TranslationKey[];
  report: EngineeringReport;
}

const UNIT_SUFFIX: Record<string, string> = {
  mm: 'mm',
  m2: 'm²',
  s: 's',
  kW: 'kW',
  perHour: '',
  kg: 'kg',
  count: '',
  '-': '',
};

export function EstimatesPanel({ estimates, warnings, report }: EstimatesPanelProps) {
  const { t, formatNumber, lang } = useLanguage();
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
        {t('designer.conceptLabel')}
      </div>
      <div className="rounded-xl bg-slate-50 p-5">
        <h4 className="mb-4 text-sm font-bold text-primary-900">{t('designer.estimatesTitle')}</h4>
        <dl className="grid gap-4 sm:grid-cols-2">
          {estimates.map((estimate) => (
            <div key={estimate.id} className="rounded-lg bg-white p-3 shadow-sm">
              <dt className="text-xs text-slate-500">{t(`designer.${estimate.id}` as TranslationKey)}</dt>
              <dd className="mt-1 text-lg font-bold text-primary-950" dir="ltr">
                {formatNumber(estimate.value)} {UNIT_SUFFIX[estimate.unit]}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-warning-200 bg-warning-50 p-4">
          <h4 className="mb-2 text-sm font-bold text-warning-800">{lang === 'fa' ? 'موارد نیازمند بازبینی' : 'Items requiring review'}</h4>
          <ul className="space-y-2 text-sm text-warning-700">{warnings.map((warning) => <li key={warning}>{t(warning)}</li>)}</ul>
        </div>
      )}

      <section className="rounded-xl border border-sky-200 bg-sky-50 p-5">
        <h4 className="mb-3 text-sm font-bold text-sky-950">{lang === 'fa' ? 'روند و فرمول محاسبات' : 'Calculation steps and formulas'}</h4>
        <ol className="list-decimal space-y-2 ps-5 text-xs leading-6 text-sky-900" dir="auto">
          {report.calculationSteps.map((item, index) => <li key={index}>{item}</li>)}
        </ol>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h4 className="mb-3 text-sm font-bold text-primary-900">{t('designer.assumptionsTitle')}</h4>
        <ol className="list-decimal space-y-2 ps-5 text-xs leading-6 text-slate-700" dir="auto">
          {report.assumptions.map((item, index) => <li key={index}>{item}</li>)}
        </ol>
      </section>

      <section className="rounded-xl border border-rose-200 bg-rose-50 p-5">
        <h4 className="mb-3 text-sm font-bold text-rose-900">{t('designer.limitationsTitle')}</h4>
        <ul className="list-disc space-y-2 ps-5 text-xs leading-6 text-rose-800" dir="auto">
          {report.limitations.map((item, index) => <li key={index}>{item}</li>)}
        </ul>
      </section>
      <p className="text-xs leading-relaxed text-slate-500">{t('designer.disclaimer')}</p>
    </div>
  );
}