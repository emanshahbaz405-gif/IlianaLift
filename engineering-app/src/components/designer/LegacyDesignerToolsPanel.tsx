import { useMemo } from "react";
import { useLanguage } from "@/i18n/useLanguage";
import { computeEngineeringReport, getWarnings, validateSpecs } from "@/engineering/elevatorCalculations";
import { legacySpecsToLiftParameters } from "@/engineering/legacyLiftDesignerAdapter";
import { engineeringModelToLegacyDesignerSpecs } from "@/engineering/legacyDesignerWorkspaceAdapter";
import { updateEngineeringParameters, type EngineeringProjectModel } from "@/engineering/engineeringProjectModel";
import { ComponentTablesPanel } from "@/components/designer/ComponentTablesPanel";
import { GuidedSpecsForm } from "@/components/designer/GuidedSpecsForm";
import { EstimatesPanel } from "@/components/designer/EstimatesPanel";
import { ElevatorSheet } from "@/components/designer/ElevatorSheet";
import { QuoteRequestPanel } from "@/components/designer/QuoteRequestPanel";
import { StandardsCheckPanel } from "@/components/designer/StandardsCheckPanel";

export default function LegacyDesignerToolsPanel({ project, onProjectChange }: {
  project: EngineeringProjectModel;
  onProjectChange: (updater: (current: EngineeringProjectModel) => EngineeringProjectModel) => void;
}) {
  const { lang } = useLanguage();
  const { category, specs } = useMemo(() => engineeringModelToLegacyDesignerSpecs(project), [project]);
  const report = useMemo(() => computeEngineeringReport(category, specs, lang), [category, specs, lang]);
  const warnings = useMemo(() => getWarnings(category, specs), [category, specs]);
  const formIssues = useMemo(() => new Map(validateSpecs(category, specs).map(issue => [issue.key, issue.reason] as const)), [category, specs]);

  const updateSpec = (key: string, value: string | number) => {
    const nextSpecs = { ...specs, [key]: value };
    onProjectChange(current => {
      const updated = current.equipmentType === "elevator" && category !== "escalator"
        ? updateEngineeringParameters(current, legacySpecsToLiftParameters(category, nextSpecs))
        : { ...current, revision: current.revision + 1, updatedAt: new Date().toISOString() };
      return { ...updated, legacyDesign: { category, specs: nextSpecs } };
    });
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-sky-200 bg-white p-4 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">{lang === "fa" ? "ابزارهای تکمیلی طراح" : "Designer tools"}</h2>
        <p className="mt-1 text-sm text-slate-600">{lang === "fa"
          ? "این ابزارها اکنون داخل مدل مرکزی اجرا می‌شوند. ورودی‌های شناخته‌شده با پارامترهای مهندسی همگام می‌شوند و فیلدهای قدیمیِ بدون نگاشت فقط به‌عنوان داده مرجع حفظ می‌شوند."
          : "These tools now run inside the central model. Mapped inputs synchronize with engineering parameters; unmapped legacy fields remain reference data."}</p>
        <p className="mt-2 text-xs text-amber-800">{lang === "fa"
          ? "گزارش‌ها و کنترل‌های استاندارد در این بخش راهنما هستند و تأیید طراحی، ساخت یا نصب محسوب نمی‌شوند."
          : "Reports and standards checks are indicative only, not design, construction or installation approval."}</p>
      </section>
      <GuidedSpecsForm category={category} specs={specs} onChange={updateSpec} issues={formIssues} startUnlocked />
      <StandardsCheckPanel category={category} specs={specs} />
      <ComponentTablesPanel category={category} specs={specs} onChange={updateSpec} />
      <section className="rounded-xl border bg-white p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-bold text-slate-900">{lang === "fa" ? "گزارش و برآورد" : "Engineering report and estimates"}</h2>
        <EstimatesPanel estimates={report.estimates} warnings={warnings} report={report} />
      </section>
      <ElevatorSheet category={category} specs={specs} name={project.name} />
      <QuoteRequestPanel category={category} specs={specs} name={project.name} />
    </div>
  );
}
