import React, { useState } from "react";
import type { EngineeringPart, EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { buildEngineeringFeatureGraph } from "../helpers/cadFeatureGraph";
import { useLanguage } from "../helpers/i18n";

type RecomputeReport = { completed: string[]; preserved: string[]; revision: number };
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
  onRecompute: () => Promise<RecomputeReport>;
};

const labels: Record<string,string> = {
  extrude:"Extrude · اکسترود", revolve:"Revolve · دوران", create:"ساخت قطعه", edit:"ویرایش قطعه",
  "cad-solid":"عملیات مدل‌سازی", delete:"حذف قطعه", import:"ورود هندسه",
  "build-sketch-solid":"ساخت از Sketch", "boolean-op":"عملیات Boolean", "hole-solid":"Hole Wizard", "loft-solid":"Loft", "sweep-solid":"Sweep",
  "primitive-solid":"حجم پایه", "edge-modifier":"Fillet / Chamfer", "shell-solid":"Shell", "pattern-solid":"Pattern", "offset-solid":"Offset", "transform-solid":"تبدیل هندسی"
};

export default function CadFeatureTree({project,parts,canUndo,canRedo,onUndo,onRedo,onRemovePart,onToggleFeature,onRenameFeature,onRecompute}:Props) {
  const { tr } = useLanguage();
  const [recomputeBusy,setRecomputeBusy] = useState(false);
  const [recomputeMessage,setRecomputeMessage] = useState("");
  const [recomputeReport,setRecomputeReport] = useState<RecomputeReport|null>(null);
  const recompute = async () => {
    setRecomputeBusy(true);setRecomputeMessage("");setRecomputeReport(null);
    try {
      const report=await onRecompute();
      setRecomputeReport(report);
      setRecomputeMessage("بازسازی پایان یافت: "+report.completed.length+" عملیات واقعاً بازسازی شد؛ "+report.preserved.length+" Snapshot قدیمی حفظ شد.");
    } catch (error) {
      setRecomputeMessage(error instanceof Error ? error.message : String(error));
    } finally { setRecomputeBusy(false); }
  };
  const graph = buildEngineeringFeatureGraph(project,parts);
  const staleGeometryParts = project.additionalParts.filter(part => part.geometryStatus === "stale");
  const unverifiedGeometryParts = project.additionalParts.filter(part => part.geometryStatus !== "stale" && !part.geometryProvenance);
  const reportIsCurrent = recomputeReport?.revision===project.revision;
  const statusById = new Map<string,"rebuilt"|"preserved">();
  if(reportIsCurrent&&recomputeReport){
    for(const id of recomputeReport.completed)statusById.set(id,"rebuilt");
    for(const id of recomputeReport.preserved)statusById.set(id,"preserved");
  }
  const removedFeatures = (project.featureHistory || []).filter(feature => feature.status === "removed");
  const features = [...removedFeatures, ...graph.ordered].reverse();
  const featureById = new Map((project.featureHistory||[]).map(feature=>[feature.id,feature]));
  const hasGraphIssues = graph.cycles.length>0 || graph.missingInputs.length>0 || graph.missingDependencies.length>0 || graph.missingSketches.length>0 || graph.duplicateOutputs.length>0;
  return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><span className="text-xs tracking-widest text-amber-700">PARAMETRIC HISTORY</span><h2 className="font-bold">{tr("درخت عملیات و تاریخچه مدل")}</h2><p className="text-xs text-slate-500">{tr("گراف وابستگی، وضعیت بازسازی و تاریخچه تغییرات پروژه")}</p></div>
      <div className="flex flex-wrap gap-2"><button type="button" className="min-h-10 rounded border border-amber-700 px-3 text-sm disabled:opacity-40" disabled={recomputeBusy || hasGraphIssues || graph.ordered.length===0} onClick={recompute}>{recomputeBusy?"در حال بازسازی…":"بازسازی Featureها با OCCT"}</button><button type="button" className="min-h-10 rounded border px-3 text-sm disabled:opacity-40" disabled={!canUndo} onClick={onUndo}>↶ بازگشت</button><button type="button" className="min-h-10 rounded border px-3 text-sm disabled:opacity-40" disabled={!canRedo} onClick={onRedo}>↷ تکرار</button></div>
    </header>
    <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{features.length} عملیات ثبت‌شده</span><span>REV {project.revision} · حداکثر ۳۰ گام Undo در نشست جاری</span></div>
    {graph.cycles.length>0&&<p role="alert" className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">چرخه وابستگی شناسایی شد؛ بازسازی متوقف است: {graph.cycles.map(cycle=>cycle.join(" ← ")).join(" | ")}</p>}
    {graph.missingInputs.length>0&&<p role="alert" className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">{graph.missingInputs.length} ورودی عملیات در مدل پیدا نشد: {graph.missingInputs.map(item=>item.partId).join("، ")}</p>}
    {graph.missingDependencies.length>0&&<p role="alert" className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">{graph.missingDependencies.length} وابستگی ثبت‌شده پیدا نشد.</p>}
    {graph.missingSketches.length>0&&<p role="alert" className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">{graph.missingSketches.length} اسکچ منبع عملیات پیدا نشد: {graph.missingSketches.map(item=>item.sketchId).join("، ")}</p>}
    {graph.staleSketches.length>0&&<p role="status" className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">{graph.staleSketches.length} وابستگی اسکچ پس از آخرین بازسازی تغییر کرده است؛ بازسازی Featureها لازم است.</p>}
    {staleGeometryParts.length>0&&<p role="alert" className="mt-2 rounded border border-rose-300 bg-rose-50 p-2 text-xs text-rose-900">{staleGeometryParts.length} قطعه دارای هندسه منسوخ است. مش آن‌ها از خروجی معتبر کنار گذاشته شده و تا بازسازی موفق نباید در نقشه/خروجی ساخت مصرف شوند.</p>}
    {unverifiedGeometryParts.length>0&&<p role="status" className="mt-2 rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">{unverifiedGeometryParts.length} قطعه هنوز منشأ هندسی قابل اثبات ندارند؛ این موارد Snapshot/هندسه ثبت‌شده‌اند، نه بازسازی تأییدشده.</p>}
    {graph.duplicateOutputs.length>0&&<p role="alert" className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">{graph.duplicateOutputs.length} شناسه خروجی توسط چند Feature تولید شده است.</p>}
    <ol className="mt-2 max-h-96 space-y-1 overflow-auto border-r-2 border-slate-200 pr-3">
      {features.length===0 && <li className="py-3 text-sm text-slate-500">{tr("با ایجاد قطعه‌های جدید، عملیات در اینجا ثبت می‌شود.")}</li>}
      {features.map((feature,index)=>{
        const part=project.additionalParts.find(item=>item.id===feature.outputPartId);
        const dependencies=graph.dependencies[feature.id]||[];
        const downstream=graph.downstream[feature.id]||[];
        const sourceSketches=graph.sketchDependencies[feature.id]||[];
        const staleSketchIds=new Set(graph.staleSketches.filter(item=>item.featureId===feature.id).map(item=>item.sketchId));
        const replayStatus=statusById.get(feature.id);
        return <li key={feature.id} className="rounded border-b py-2 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><b>{tr(labels[feature.operation]||feature.operation)}</b><input aria-label="ویرایش نام عملیات" className="max-w-48 rounded border px-2 py-1 text-xs" defaultValue={feature.label} onBlur={e=>onRenameFeature(feature.id,e.target.value)}/><small className="text-slate-400">#{features.length-index}</small>
                {part?.geometryStatus==="stale"?<span className="rounded bg-rose-100 px-2 py-1 text-xs text-rose-800">هندسه منسوخ</span>:part&&!part.geometryProvenance?<span className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">منشأ تأییدنشده</span>:null}
                {feature.status==="removed"?<span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-500">حذف‌شده</span>:feature.status==="suppressed"?<span className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">غیرفعال</span>:replayStatus==="rebuilt"?<span className="rounded bg-emerald-100 px-2 py-1 text-xs text-emerald-800">بازسازی واقعی</span>:replayStatus==="preserved"?<span className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">Snapshot حفظ‌شده</span>:<span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">ثبت‌شده</span>}
              </div>
              <div className="text-xs text-slate-400">{new Date(feature.createdAt).toLocaleString()}</div>
              {dependencies.length>0&&<div className="mt-1 text-xs text-sky-800">وابسته به: {dependencies.map(id=>featureById.get(id)?.label||id).join("، ")}</div>}
              {sourceSketches.length>0&&<div className="mt-1 text-xs text-violet-800">اسکچ منبع: {sourceSketches.map(id=>{const sketch=project.sketches?.find(item=>item.id===id);return (sketch?.name||id)+(staleSketchIds.has(id)?" · تغییرکرده": " · نسخه "+(sketch?.revision||1));}).join("، ")}</div>}
              {downstream.length>0&&<div className="text-xs text-slate-500">وابستگی‌های پایین‌دست: {downstream.map(id=>featureById.get(id)?.label||id).join("، ")}</div>}
              {part?.occtMesh?.topologyEvolution?.length ? <div className="text-xs text-slate-500">نقشه تکامل توپولوژی: {part.occtMesh.topologyEvolution.length} مرحله · {part.occtMesh.topologyEvolution.reduce((sum,step)=>sum+(step.modifiedIndexed?.length||0)+(step.generatedIndexed?.length||0)+(step.deletedIndexed?.length||0),0)} تغییر سطح/وجه ثبت‌شده</div> : null}
            </div>
            {part && <div className="flex gap-1"><button type="button" className="min-h-9 rounded border px-2 text-xs" onClick={()=>onToggleFeature(feature.id)}>{feature.status==="suppressed"?"فعال‌سازی":"مخفی‌سازی"}</button><button type="button" className="min-h-9 rounded border px-2 text-xs text-red-700" onClick={()=>onRemovePart(part.id)}>{tr("حذف خروجی")}</button></div>}
            {!part && <span className="text-xs text-slate-400">{feature.status==="removed"?"حذف‌شده":feature.status==="suppressed"?"مخفی":"بدون خروجی فعال"}</span>}
          </div>
        </li>;
      })}
    </ol>
    {recomputeMessage && <p role="status" className="mt-2 rounded border p-2 text-xs">{tr(recomputeMessage)}</p>}
    <p className="mt-2 text-xs leading-5 text-slate-500">{tr("Snapshot فاقد منشأ قابل اثبات به‌عنوان هندسه معتبر پذیرفته نمی‌شود. هندسه منسوخ از نقشه‌های مشتق‌شده کنار گذاشته می‌شود و فقط پس از بازسازی موفق OCCT دوباره معتبر خواهد شد. تغییر نسخه پروژه در حین اجرا باعث لغو نتیجه منسوخ می‌شود.")}</p>
  </section>;
}
