import { useEffect, useMemo, useState } from "react";
import type { EscalatorInput } from "../../engineering/escalatorDesignEngine";
import { validateEscalatorWizard, type EscalatorWizardStep } from "../../engineering/escalatorWizardValidation";

type Props = {
  value: EscalatorInput;
  onApply: (patch: Partial<EscalatorInput>) => void;
};

type Field = {
  key: keyof EscalatorInput;
  title: string;
  unit: string;
  step?: number;
  min?: number;
};

const STEPS: { title: string; description: string }[] = [
  { title: "هندسه و مسیر حرکت", description: "ارتفاع قائم، شیب و عرض مفید پله" },
  { title: "حرکت و پاگردها", description: "سرعت، گام پله، نواحی تخت و عمق فضای انتهایی" },
  { title: "بازبینی طرح مفهومی", description: "مرور نتایج محاسبات و هشدارها پیش از اعمال" },
];

const FIELDS: Record<EscalatorWizardStep, Field[]> = {
  0: [
    { key: "riseMm", title: "ارتفاع قائم جابه‌جایی", unit: "mm", min: 1 },
    { key: "inclinationDeg", title: "زاویه شیب", unit: "deg", step: 0.1, min: 0.1 },
    { key: "stepWidthMm", title: "عرض مفید پله", unit: "mm", min: 1 },
  ],
  1: [
    { key: "speedMs", title: "سرعت نامی", unit: "m/s", step: 0.05, min: 0.01 },
    { key: "stepPitchMm", title: "گام پله", unit: "mm", min: 1 },
    { key: "horizontalStepsBottom", title: "تعداد پله تخت پایین", unit: "عدد", min: 0 },
    { key: "horizontalStepsTop", title: "تعداد پله تخت بالا", unit: "عدد", min: 0 },
    { key: "pitDepthMm", title: "عمق فضای انتهایی / گودال", unit: "mm", min: 0 },
  ],
  2: [],
};

export default function EscalatorWizard({ value, onApply }: Props) {
  const [draft, setDraft] = useState<EscalatorInput>({ ...value });
  const [step, setStep] = useState<EscalatorWizardStep>(0);
  useEffect(() => setDraft({ ...value }), [value]);
  const validation = useMemo(() => validateEscalatorWizard(draft), [draft]);

  const updateField = (field: Field, rawValue: string) => {
    setDraft((current) => ({
      ...current,
      [field.key]: rawValue.trim() === "" ? Number.NaN : Number(rawValue),
    }));
  };

  return (
    <section className="rounded-lg border bg-white p-4 text-slate-800" dir="rtl">
      <header>
        <span className="text-xs tracking-widest text-amber-700">ILIANA LIFT / ESCALATOR DESIGN</span>
        <h2 className="mt-1 text-lg font-bold">دستیار مرحله‌ای طراحی پله‌برقی</h2>
        <p className="mt-1 text-xs text-slate-500">
          همه ورودی‌ها در مدل مرکزی پروژه ثبت می‌شوند؛ محاسبات، پاکت قطعات و نماها از همان مدل مشتق می‌شوند.
        </p>
      </header>

      <nav className="my-4 grid gap-2 sm:grid-cols-3" aria-label="مراحل طراحی پله‌برقی">
        {STEPS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setStep(index as EscalatorWizardStep)}
            aria-current={step === index ? "step" : undefined}
            className={`rounded border p-3 text-right text-xs ${step === index ? "border-amber-700 bg-amber-50" : "bg-slate-50"}`}
          >
            <b className="block">{index + 1}. {item.title}</b>
            <span className="mt-1 block text-[10px] text-slate-500">{item.description}</span>
          </button>
        ))}
      </nav>

      {step !== 2 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS[step].map((field) => (
            <label key={field.key} className="grid gap-1 text-xs">
              {field.title} · {field.unit}
              <input
                className="min-h-10 rounded border px-2"
                type="number"
                min={field.min}
                step={field.step ?? 1}
                value={Number.isFinite(draft[field.key]) ? draft[field.key] : ""}
                onChange={(event) => updateField(field, event.target.value)}
                aria-invalid={validation.stepErrors[step].length > 0}
              />
            </label>
          ))}
        </div>
      )}

      {validation.stepErrors[step].map((issue) => (
        <p key={issue} role="alert" className="mt-2 rounded bg-rose-50 p-2 text-xs text-rose-800">{issue}</p>
      ))}

      {step === 2 && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["طول تقریبی خرپای شیب‌دار", validation.calculation.inclinedTrussLengthMm, "mm"],
            ["پیشروی افقی", validation.calculation.horizontalProjectionMm, "mm"],
            ["طول پاکت کلی با پاگردها", validation.calculation.overallEnvelopeLengthMm, "mm"],
            ["تعداد تقریبی پله روی شیب", validation.calculation.estimatedStepCount, "عدد"],
            ["فرکانس عبور گام پله", validation.calculation.stepFrequencyPerMinute, "گام/دقیقه"],
          ].map(([label, amount, unit]) => (
            <div key={String(label)} className="rounded border bg-slate-50 p-3 text-xs">
              <span>{label}</span>
              <b className="mt-1 block font-mono">{Number(amount).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} {unit}</b>
            </div>
          ))}
        </div>
      )}

      {validation.errors.length > 0 && (
        <div className="mt-3 rounded border border-rose-200 bg-rose-50 p-3" role="alert">
          <h3 className="text-xs font-bold text-rose-900">موارد لازم برای اصلاح</h3>
          {validation.errors.map((error) => <p key={error} className="mt-1 text-xs text-rose-800">{error}</p>)}
        </div>
      )}

      {validation.warnings.length > 0 && (
        <div className="mt-3 rounded border border-amber-200 bg-amber-50 p-3">
          <h3 className="text-xs font-bold text-amber-900">هشدارهای بررسی مهندسی</h3>
          {validation.warnings.map((warning) => <p key={warning} className="mt-1 text-xs text-amber-900">{warning}</p>)}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="rounded border px-4 py-2 text-sm disabled:opacity-40"
          disabled={step === 0}
          onClick={() => setStep((step - 1) as EscalatorWizardStep)}
        >
          مرحله قبل
        </button>
        {step < 2 ? (
          <button
            type="button"
            className="rounded bg-slate-800 px-4 py-2 text-sm text-white disabled:opacity-40"
            disabled={validation.stepErrors[step].length > 0}
            onClick={() => setStep((step + 1) as EscalatorWizardStep)}
          >
            مرحله بعد
          </button>
        ) : (
          <button
            type="button"
            className="rounded bg-amber-700 px-4 py-2 text-sm text-white disabled:opacity-40"
            disabled={validation.errors.length > 0}
            onClick={() => onApply({ ...draft })}
          >
            اعمال در مدل مرکزی پله‌برقی
          </button>
        )}
      </div>

      <p className="mt-4 rounded border p-3 text-[11px] leading-6 text-slate-600">
        این خروجی صرفاً برآورد هندسی و محاسباتی مفهومی است. هندسه واقعی پله و زنجیر، سازه خرپا، موتور، ترمز،
        کنترل ایمنی، الزامات دسترسی و انطباق استاندارد باید با داده معتبر سازنده و بازبینی مهندس صلاحیت‌دار بررسی شوند؛
        این صفحه نقشه ساخت یا تأییدیه نصب تولید نمی‌کند.
      </p>
    </section>
  );
}
