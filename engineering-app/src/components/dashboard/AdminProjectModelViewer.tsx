import { useMemo } from 'react';
import { Box, Layers3, Workflow } from 'lucide-react';
import EngineeringViewport from '@/components/cad/EngineeringViewport';
import { deriveEngineeringProject, type EngineeringProjectModel } from '@/engineering/engineeringProjectModel';

type Props = { project: Record<string, unknown> };

export function AdminProjectModelViewer({ project }: Props) {
  const derived = useMemo(() => {
    try {
      const model = project as unknown as EngineeringProjectModel;
      if (model.schemaVersion !== 2 || !Array.isArray(model.additionalParts) || !model.partOverrides || typeof model.partOverrides !== 'object') return null;
      return deriveEngineeringProject(model);
    } catch {
      return null;
    }
  }, [project]);

  if (!derived) {
    return <section className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
      مدل سه‌بعدی برای این سند قابل بازسازی نیست؛ داده ذخیره‌شده و پارامترها همچنان در پرونده پروژه محفوظ‌اند.
    </section>;
  }

  const meshCount = derived.parts.filter(part => Boolean(part.occtMesh?.positions?.length && part.occtMesh?.indices?.length)).length;
  const featureCount = (derived.project.featureHistory || []).length;
  const assemblyCount = (derived.project.assemblies || []).length;

  return (
    <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-[#101d2c]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 text-white sm:px-5">
        <div className="flex items-center gap-2"><Box className="h-5 w-5 text-amber-300" /><div><h4 className="font-bold">نمای سه‌بعدی مدل مهندسی</h4><p className="mt-1 text-xs text-slate-300">بازسازی مدل از پارامترها، قطعات، مونتاژها و مش‌های ذخیره‌شده</p></div></div>
        <div className="flex flex-wrap gap-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1"><Layers3 className="h-3.5 w-3.5" />{derived.parts.length} قطعه</span>
          <span className="inline-flex items-center gap-1"><Workflow className="h-3.5 w-3.5" />{assemblyCount} مونتاژ</span>
          <span>{meshCount} مش دقیق OCCT</span>
          <span>{featureCount} ویژگی</span>
        </div>
      </div>
      <div className="h-[360px] min-h-[300px] w-full sm:h-[480px]">
        <EngineeringViewport
          parts={derived.parts}
          equipmentType={derived.project.equipmentType}
          bounds={derived.bounds}
          assemblies={derived.project.assemblies || []}
          joints={derived.project.joints || []}
        />
      </div>
      {derived.clearanceAudit && <div className="border-t border-white/10 bg-[#13263a] px-4 py-4 text-white sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-sm font-bold">ممیزی فاصله‌ها و دسترسی تعمیراتی</h5>
          <span className={derived.clearanceAudit.maintenance.status === "blocked" ? "rounded bg-rose-900/60 px-2 py-1 text-xs text-rose-200" : "rounded bg-amber-900/60 px-2 py-1 text-xs text-amber-200"}>
            {derived.clearanceAudit.maintenance.status === "blocked" ? "مسدود" : "نیازمند بازبینی"}
          </span>
        </div>
        <p className="mt-2 text-xs leading-6 text-slate-300">{derived.clearanceAudit.maintenance.note}</p>
        {derived.mechanismMotionValidation && <p className="mt-2 text-xs text-slate-300">پویش حرکت: {derived.mechanismMotionValidation.sampleCount} نمونه، گام حداکثر {derived.mechanismMotionValidation.maximumStepMm} mm · وضعیت {derived.mechanismMotionValidation.status === "blocked" ? "مسدود" : derived.mechanismMotionValidation.status === "clear" ? "بدون برخورد ثبت‌شده" : derived.mechanismMotionValidation.status === "review" ? "نیازمند بازبینی" : "تعریف‌نشده"}</p>}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {derived.clearanceAudit.measurements.map(item => <div key={item.id} className="rounded border border-white/10 bg-white/5 p-2 text-xs">
            <div className="flex items-center justify-between gap-2"><b>{item.id}</b><span className={item.status === "interference" ? "text-rose-300" : "text-amber-200"}>{item.status === "interference" ? "تداخل" : item.status === "not-present" ? "موجود نیست" : item.status === "input-required" ? "ورودی/مدرک لازم است" : "اندازه‌گیری؛ حد مجاز تأییدنشده"}</span></div>
            <div className="mt-1 tabular-nums text-slate-200">{item.clearanceMm === null ? "—" : item.clearanceMm.toLocaleString("fa-IR",{maximumFractionDigits:2}) + " mm"}</div>
            <p className="mt-1 leading-5 text-slate-400">{item.note}</p>
          </div>)}
        </div>
        <ul className="mt-3 list-disc space-y-1 pr-5 text-xs leading-5 text-amber-100">{derived.clearanceAudit.maintenance.findings.map((finding,index)=><li key={index}>{finding}</li>)}</ul>
        {derived.mechanismMotionValidation?.minimumClearances && <details className="mt-3 rounded border border-white/10 p-2">
          <summary className="cursor-pointer text-xs">کمترین فاصله‌های ثبت‌شده در کل کورس</summary>
          <div className="mt-2 grid gap-1 text-xs text-slate-300 sm:grid-cols-2">{derived.mechanismMotionValidation.minimumClearances.map(item=><div key={item.id} className="flex justify-between gap-2"><span>{item.id}</span><b className="tabular-nums">{item.clearanceMm?.toLocaleString("fa-IR",{maximumFractionDigits:2})} mm</b></div>)}</div>
        </details>}
        <p className="mt-3 text-[11px] leading-5 text-slate-400">فاصله مثبت به‌معنای انطباق نیست. تا زمان ورود حدود مجاز از نقشه سازنده/استاندارد پروژه، مسیر دسترسی و فضای سرویس، این خروجی فقط اندازه‌گیری پاکت‌های هندسی است.</p>
      </div>}
      <p className="border-t border-white/10 px-4 py-3 text-[11px] leading-5 text-slate-300 sm:px-5">این نمایش، هندسه ذخیره‌شده و قطعات مشتق‌شده از مدل را نشان می‌دهد. صحت ابعادی و انطباق استانداردی باید جداگانه توسط مهندس مسئول تأیید شود.</p>
    </section>
  );
}
