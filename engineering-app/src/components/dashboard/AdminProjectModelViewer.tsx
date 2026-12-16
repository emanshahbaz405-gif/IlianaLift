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
      <p className="border-t border-white/10 px-4 py-3 text-[11px] leading-5 text-slate-300 sm:px-5">این نمایش، هندسه ذخیره‌شده و قطعات مشتق‌شده از مدل را نشان می‌دهد. صحت ابعادی و انطباق استانداردی باید جداگانه توسط مهندس مسئول تأیید شود.</p>
    </section>
  );
}
