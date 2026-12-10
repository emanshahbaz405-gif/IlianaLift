import React from "react";
import type { EngineeringPart, EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { buildEngineeringFeatureGraph } from "../helpers/cadFeatureGraph";

type Props = {
  project: EngineeringProjectModel;
  parts: EngineeringPart[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onRemovePart: (partId: string) => void;
  onToggleFeature: (featureId: string) => void;
  onRenameFeature: (featureId: string, label: string) => void;
};

const labels: Record<string,string> = {
  extrude:"Extrude · اکسترود", revolve:"Revolve · دوران", create:"ساخت قطعه", edit:"ویرایش قطعه",
  "cad-solid":"عملیات مدل‌سازی", delete:"حذف قطعه", import:"ورود هندسه"
};

export default function CadFeatureTree({project,parts,canUndo,canRedo,onUndo,onRedo,onRemovePart,onToggleFeature,onRenameFeature}:Props) {
  const graph = buildEngineeringFeatureGraph(project,parts);
  const features = [...graph.ordered].reverse();
  return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><span className="text-xs tracking-widest text-amber-700">PARAMETRIC HISTORY</span><h2 className="font-bold">درخت عملیات و تاریخچه مدل</h2><p className="text-xs text-slate-500">تاریخچه پروژه و بازگشت/تکرار تغییرات در نشست جاری</p></div>
      <div className="flex gap-2"><button type="button" className="min-h-10 rounded border px-3 text-sm disabled:opacity-40" disabled={!canUndo} onClick={onUndo}>↶ بازگشت</button><button type="button" className="min-h-10 rounded border px-3 text-sm disabled:opacity-40" disabled={!canRedo} onClick={onRedo}>↷ تکرار</button></div>
    </header>
    <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{features.length} عملیات ثبت‌شده</span><span>REV {project.revision} · حداکثر ۳۰ گام Undo در نشست جاری</span></div>{graph.cycles.length>0&&<p className="rounded bg-amber-50 p-2 text-xs text-amber-900">چرخه وابستگی در درخت عملیات شناسایی شد؛ بازسازی خودکار متوقف می‌شود.</p>}{graph.missingInputs.length>0&&<p className="rounded bg-amber-50 p-2 text-xs text-amber-900">{graph.missingInputs.length} ورودی عملیات در مدل پیدا نشد.</p>}
    <ol className="mt-2 max-h-72 space-y-1 overflow-auto border-r-2 border-slate-200 pr-3">
      {features.length===0 && <li className="py-3 text-sm text-slate-500">با ایجاد قطعه‌های جدید، عملیات در اینجا ثبت می‌شود.</li>}
      {features.map((feature,index)=>{
        const part=project.additionalParts.find(item=>item.id===feature.outputPartId);
        return <li key={feature.id} className="flex flex-wrap items-center justify-between gap-2 rounded border-b py-2 text-sm">
          <div className="min-w-0"><b>{labels[feature.operation]||feature.operation}</b><input aria-label="ویرایش نام عملیات" className="mr-2 max-w-48 rounded border px-2 py-1 text-xs" defaultValue={feature.label} onBlur={e=>onRenameFeature(feature.id,e.target.value)}/><small className="mr-2 text-slate-400">#{features.length-index}</small><div className="text-xs text-slate-400">{new Date(feature.createdAt).toLocaleString()}</div>{part?.occtMesh?.topologyEvolution?.length ? <div className="text-xs text-slate-500">نقشه تکامل توپولوژی: {part.occtMesh.topologyEvolution.length} مرحله · {part.occtMesh.topologyEvolution.reduce((sum,step)=>sum+(step.modified?.length||0)+(step.generated?.length||0)+(step.deleted?.length||0),0)} تغییر سطح/وجه ثبت‌شده</div> : null}</div>
          {part && <div className="flex gap-1"><button type="button" className="min-h-9 rounded border px-2 text-xs" onClick={()=>onToggleFeature(feature.id)}>{feature.status==="suppressed"?"فعال‌سازی":"مخفی‌سازی"}</button><button type="button" className="min-h-9 rounded border px-2 text-xs text-red-700" onClick={()=>onRemovePart(part.id)}>حذف خروجی</button></div>}
          {!part && <span className="text-xs text-slate-400">{feature.status==="removed"?"حذف‌شده":feature.status==="suppressed"?"مخفی":"بدون خروجی فعال"}</span>}
        </li>;
      })}
    </ol>
    <p className="mt-2 text-xs leading-5 text-slate-500">Undo/Redo برای تغییرات همین نشست است. تاریخچه عملیات در مشخصات پروژه ذخیره می‌شود؛ بازسازی خودکار B-rep از پارامترهای قدیمی هنوز به همه انواع عملیات متصل نشده است.</p>
  </section>;
}
