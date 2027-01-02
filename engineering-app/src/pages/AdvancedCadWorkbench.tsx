import { useCallback, useEffect, useMemo, useState } from "react";
import { useEngineeringProjectHistory } from "../engineering/engineeringHistory";
import { createEngineeringProject, deriveEngineeringProject, DEFAULT_ELEVATOR_PARAMETERS, DEFAULT_ESCALATOR_PARAMETERS, addEngineeringPart, updateEngineeringParts, updateEngineeringPart, updateEngineeringAssemblies, updateEngineeringSketches, updateEngineeringJoints, updateEngineeringMotionSettings, updateEngineeringToleranceSettings, updateEngineeringToleranceStacks, updateEngineeringAnalysisEvidence, updateEngineeringConstraints, updateEngineeringFeatureOutputs, updateEngineeringReview, toggleEngineeringFeature, updateEngineeringFeatureLabel, removeEngineeringPart, updateEngineeringParameters, updateEngineeringEquipmentGroup, type EngineeringPart } from "../engineering/engineeringProjectModel";
import { recomputeEngineeringFeatureGraph } from "../engineering/cadFeatureGraph";
import { createOcctFeatureExecutor } from "../engineering/occtFeatureExecutor";
import { solveAssemblyKinematics, validateCadJoints, type CadGeometryDefinition, type CadJoint } from "../engineering/cadKernel";
import { inspectOcctAssemblyInterferences, type OcctInterferenceReport } from "../engineering/occtInterference";
import DoorMechanismCollisionPanel from "../components/cad/DoorMechanismCollisionPanel";
import { getGroupTransformAnchorPartId, type CadAssembly, type CadSketch } from "../engineering/cadAdvanced";
import EngineeringViewport from "../components/cad/EngineeringViewport";
import CadAdvancedTools from "../components/cad/CadAdvancedTools";
import CadConstraintPanel from "../components/cad/CadConstraintPanel";
import CadFeatureTree from "../components/cad/CadFeatureTree";
import CadInterchangePanel from "../components/cad/CadInterchangePanel";
import EngineeringAnalysisPanel from "../components/cad/EngineeringAnalysisPanel";
import EngineeringCatalogPanel from "../components/cad/EngineeringCatalogPanel";
import EngineeringDesignReviewPanel from "../components/cad/EngineeringDesignReviewPanel";
import EngineeringParameterExpressionPanel from "../components/cad/EngineeringParameterExpressionPanel";
import SheetMetalPanelTool from "../components/cad/SheetMetalPanelTool";
import EquipmentGroupConfigurator from "../components/cad/EquipmentGroupConfigurator";
import CabinConfigurator from "../components/cad/CabinConfigurator";
import ShaftWizard from "../components/cad/ShaftWizard";
import type { LiftDesignInput } from "../engineering/liftDesignEngine";
import { buildDefaultSpecs, type ElevatorCategory, type Specs } from "../engineering/elevatorCatalog";
import { legacySpecsToLiftParameters } from "../engineering/legacyLiftDesignerAdapter";
import EscalatorWizard from "../components/cad/EscalatorWizard";
import EscalatorMechanismPanel from "../components/cad/EscalatorMechanismPanel";
import LegacyDesignerToolsPanel from "../components/designer/LegacyDesignerToolsPanel";
import { useEngineeringCloudPersistence } from "@/lib/useEngineeringCloudPersistence";
import { getProject } from "@/lib/projects";
import { findEngineeringProjectForLegacySource } from "@/lib/engineeringProjects";
import { legacyProjectToEngineeringModel } from "../engineering/legacyProjectMigration";
function partFromMesh(name:string,result:NonNullable<EngineeringPart["occtMesh"]>,sourcePartIds:string[]=[],feature?:{workerType:string;parameters:Record<string,unknown>;sourceSketchId?:string}):EngineeringPart{
 const p=result.positions;let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 for(let i=0;i<p.length;i+=3){minX=Math.min(minX,p[i]);maxX=Math.max(maxX,p[i]);minY=Math.min(minY,p[i+1]);maxY=Math.max(maxY,p[i+1]);minZ=Math.min(minZ,p[i+2]);maxZ=Math.max(maxZ,p[i+2]);}
 if(!Number.isFinite(minX))throw new Error("OCCT mesh has no vertices");
 return {id:crypto.randomUUID(),kind:"cad-solid",name,x:minX,y:minY,z:minZ,width:Math.max(.001,maxX-minX),depth:Math.max(.001,maxY-minY),height:Math.max(.001,maxZ-minZ),material:"user-defined",editable:true,featureOperation:feature?.workerType||"occt-solid",sourcePartIds,occtFeature:feature,occtMesh:result};
}
function partFromGeometry(name:string,definition:CadGeometryDefinition):EngineeringPart{
 const points=definition.profile||[],xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const minX=Math.min(0,...xs),minY=Math.min(0,...ys),maxX=Math.max(1,...xs),maxY=Math.max(1,...ys),depth=Math.max(1,Number(definition.depthMm)||100);
 return {id:crypto.randomUUID(),kind:"cad-solid",name,x:minX,y:minY,z:0,width:maxX-minX,depth:Math.max(1,maxY-minY),height:depth,material:"user-defined",editable:true,featureOperation:definition.kind,cadGeometry:definition};
}
export function AdvancedCadWorkbench({onBack,equipmentType="elevator",initialCategory,initialSpecs,initialProjectName,legacyProjectId}:{onBack:()=>void;equipmentType?:"elevator"|"escalator";initialCategory?:Exclude<ElevatorCategory,"escalator">;initialSpecs?:Specs;initialProjectName?:string;legacyProjectId?:string}){
 const initialName=initialProjectName?.trim()||(initialCategory?`پروژه ${initialCategory}`:undefined);
 const initialElevatorParameters=equipmentType==="elevator"&&initialCategory?{...DEFAULT_ELEVATOR_PARAMETERS,...legacySpecsToLiftParameters(initialCategory,initialSpecs??buildDefaultSpecs(initialCategory))}:undefined;
 const initialEscalatorParameters=equipmentType==="escalator"&&initialSpecs?{...DEFAULT_ESCALATOR_PARAMETERS,riseMm:Number(initialSpecs.riseMm)||DEFAULT_ESCALATOR_PARAMETERS.riseMm,inclinationDeg:Number(initialSpecs.angleDeg)||DEFAULT_ESCALATOR_PARAMETERS.inclinationDeg,stepWidthMm:Number(initialSpecs.stepWidthMm)||DEFAULT_ESCALATOR_PARAMETERS.stepWidthMm,speedMs:Number(initialSpecs.speedMps)||DEFAULT_ESCALATOR_PARAMETERS.speedMs}:undefined;
 const history=useEngineeringProjectHistory(()=>equipmentType==="elevator"?createEngineeringProject("elevator",initialName,initialElevatorParameters):createEngineeringProject("escalator",initialName,initialEscalatorParameters));
 const project=history.project;
 const [activeWorkspaceTab,setActiveWorkspaceTab]=useState<"design"|"cad"|"components"|"analysis"|"outputs"|"cabin"|"legacy">("design");
 const setProject=history.setProject;
 const [selectedCloudProject,setSelectedCloudProject]=useState("");
 const [selectedPartId,setSelectedPartId]=useState<string>();
 const [selectedPartIds,setSelectedPartIds]=useState<string[]>([]);
 const [motionPreviewParts,setMotionPreviewParts]=useState<EngineeringPart[]|null>(null);
 const onMotionPreview=useCallback((next:EngineeringPart[]|null)=>setMotionPreviewParts(next),[]);
 const [transformError,setTransformError]=useState("");
 const [occtInterferenceReport,setOcctInterferenceReport]=useState<OcctInterferenceReport>();
 const [occtInterferenceBusy,setOcctInterferenceBusy]=useState(false);
 const [occtInterferenceError,setOcctInterferenceError]=useState("");
 const selectPart=useCallback((id:string,additive=false)=>{if(!additive){setSelectedPartId(id);setSelectedPartIds([id]);return;}setSelectedPartIds(current=>{const next=current.includes(id)?current.filter(item=>item!==id):[...current,id];setSelectedPartId(next[next.length-1]);return next;});},[]);

 const [selectedCloudVersion,setSelectedCloudVersion]=useState("");
 const restoreCloudProject=useCallback((model:typeof project)=>setProject(model),[setProject]);
 const cloud=useEngineeringCloudPersistence(project,restoreCloudProject);
 const { load: loadCloudProject, saveNow: saveCloudProjectNow, projectId: cloudProjectId, status: cloudStatus } = cloud;
 const { setProject: setHistoryProject } = history;
 const [legacyProjectLoadState,setLegacyProjectLoadState]=useState<"loading"|"ready"|"error">(legacyProjectId?"loading":"ready");
 const [legacyProjectLoadError,setLegacyProjectLoadError]=useState("");
 useEffect(()=>{
  if(!legacyProjectId){setLegacyProjectLoadState("ready");return;}
  let active=true;
  setLegacyProjectLoadState("loading");setLegacyProjectLoadError("");
  void (async()=>{
   const legacy=await getProject(legacyProjectId);
   if(!legacy)throw new Error("پروژه قدیمی پیدا نشد یا دسترسی به آن وجود ندارد.");
   const existing=await findEngineeringProjectForLegacySource(legacy.id);
   if(!active)return;
   if(existing){
    await loadCloudProject(existing.id);
    if(active)setLegacyProjectLoadState("ready");
    return;
   }
   setHistoryProject(legacyProjectToEngineeringModel(legacy));
   setActiveWorkspaceTab("design");
   setLegacyProjectLoadState("ready");
  })().catch(error=>{
   if(!active)return;
   setLegacyProjectLoadError(error instanceof Error?error.message:"انتقال پروژه قدیمی ناموفق بود.");
   setLegacyProjectLoadState("error");
  });
  return()=>{active=false;};
 },[legacyProjectId,loadCloudProject,setHistoryProject]);
 useEffect(()=>{
  if(!legacyProjectId||legacyProjectLoadState!=="ready"||project.legacySourceProjectId!==legacyProjectId||cloudProjectId||cloudStatus!=="local")return;
  void saveCloudProjectNow();
 },[legacyProjectId,legacyProjectLoadState,project.legacySourceProjectId,cloudProjectId,cloudStatus,saveCloudProjectNow]);
 const derived=useMemo(()=>deriveEngineeringProject(project),[project]);
 const parts=derived.parts;
 const viewportParts=motionPreviewParts||parts;
 useEffect(()=>{setMotionPreviewParts(null);},[project.revision]);
 const transformParts=useCallback((patches:Array<{id:string;patch:Partial<EngineeringPart>}>)=>{
  const patchById=new Map(patches.map(item=>[item.id,item.patch]));
  const updatedParts=parts.map(part=>patchById.has(part.id)?{...part,...patchById.get(part.id)}:part);
  const joints=(project.joints||[]) as CadJoint[];
  let resolvedParts=updatedParts;
  if(joints.length){
   const jointIssues=validateCadJoints(updatedParts,joints);
   if(jointIssues.length){
    setTransformError("ویرایش رد شد؛ اتصال‌های مونتاژ نامعتبرند: "+jointIssues.map(issue=>issue.message).join(" "));
    return;
   }
   const anchorId=getGroupTransformAnchorPartId(parts,joints,patches.map(item=>item.id),patches[0]?.id);
   const solved=solveAssemblyKinematics(updatedParts,joints,anchorId);
   const violated=solved.status.jointDiagnostics?.filter(item=>item.state!=="satisfied")||[];
   const brokenLoops=solved.status.mechanismDiagnostics?.loops.filter(item=>item.state!=="satisfied")||[];
   if(!solved.status.solved||violated.length||brokenLoops.length){
    const details=[solved.status.message,...violated.map(item=>"اتصال "+item.jointId+" باقیمانده "+item.residual.toFixed(4)),...brokenLoops.map(item=>"حلقه اتصال ناسازگار: "+item.jointIds.join("، "))].filter(Boolean);
    setTransformError("تبدیل ذخیره نشد؛ قیود مونتاژ پس از ویرایش برقرار نماندند. "+details.join(" "));
    return;
   }
   resolvedParts=solved.parts;
  }
  setTransformError("");
  setProject(current=>updateEngineeringParts(current,resolvedParts));
 },[parts,project.joints,setProject]);
 const addPart=(part:EngineeringPart)=>history.setProject(current=>addEngineeringPart(current,part));
 const createMeshPart=(name:string,result:NonNullable<EngineeringPart["occtMesh"]>,sourceIds:string[]=[],feature?:{workerType:string;parameters:Record<string,unknown>;sourceSketchId?:string})=>addPart(partFromMesh(name,result,sourceIds,feature));
 const runExactOcctInterference=async()=>{
  setOcctInterferenceBusy(true);setOcctInterferenceError("");
  try{
   const report=await inspectOcctAssemblyInterferences(parts,{volumeToleranceMm3:0.001,distanceToleranceMm:0.001});
   setOcctInterferenceReport(report);
  }catch(error){
   setOcctInterferenceError(error instanceof Error?error.message:"بررسی دقیق تداخل OCCT ناموفق بود.");
  }finally{setOcctInterferenceBusy(false);}
 };
 const recompute=async()=>{const sourceProject=project;const result=await recomputeEngineeringFeatureGraph(sourceProject,createOcctFeatureExecutor(sourceProject),()=>history.getCurrentProject()===sourceProject);if(result.rolledBack||result.failed.length||result.stale)throw new Error(result.failed.map(x=>x.message).join("; ")||"بازسازی به‌دلیل تغییر نسخه پروژه لغو شد.");if(history.getCurrentProject()!==sourceProject)throw new Error("پروژه پس از بازسازی تغییر کرده است؛ خروجی منسوخ اعمال نشد.");history.setProject(current=>current===sourceProject?updateEngineeringFeatureOutputs(current,result.parts,result.completed):current);return {completed:result.completed,preserved:result.preserved,revision:history.getCurrentProject().revision};};
 return <>
  {legacyProjectLoadState!=="ready"&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-100 p-5" dir="rtl"><div className="w-full max-w-lg rounded-xl border bg-white p-6 text-center shadow-lg">{legacyProjectLoadState==="loading"?<><div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-amber-700"/><h2 className="font-bold">در حال انتقال و بازیابی پروژه قبلی</h2><p className="mt-2 text-sm text-slate-600">اطلاعات پروژه و نسخه مهندسی قبلی بررسی می‌شود؛ لطفاً صفحه را نبندید.</p></>:<><h2 className="font-bold text-rose-800">بازکردن پروژه ناموفق بود</h2><p role="alert" className="mt-2 text-sm text-slate-600">{legacyProjectLoadError}</p><button type="button" onClick={onBack} className="mt-5 min-h-11 rounded-lg bg-slate-800 px-5 py-2 text-sm text-white">بازگشت به داشبورد</button></>}</div></div>}
  <div className="min-h-screen bg-slate-100 px-3 py-5 text-slate-800 sm:px-6" dir="auto">
  <div className="mx-auto max-w-[1600px] space-y-4">
   {legacyProjectId&&legacyProjectLoadState==="ready"&&<div className="rounded border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">پروژهٔ قدیمی با شناسهٔ اصلی حفظ شده و در مدل مرکزی مهندسی باز شده است. مشخصات و نسخهٔ مبدأ در فرادادهٔ پروژه نگهداری می‌شوند. {cloud.message}</div>}
   <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-4"><div className="min-w-[260px] flex-1"><p className="text-xs tracking-widest text-amber-700">ILIANA LIFT / ADVANCED CAD</p><h1 className="text-2xl font-bold">{project.equipmentType==="elevator"?"محیط مهندسی پیشرفته آسانسور":"محیط مهندسی پیشرفته پله‌برقی"}</h1><p className="text-xs text-slate-500">Feature history · Sketch constraints · OCCT B-rep · Assembly · Interference · CAD interchange</p><input aria-label="نام پروژه" className="mt-2 w-full max-w-sm rounded border px-2 py-1 text-sm" value={project.name} onChange={event=>history.setProject(current=>({...current,name:event.target.value,revision:current.revision+1,updatedAt:new Date().toISOString()}))}/><p className="mt-1 text-xs text-slate-500">{cloud.message||"پروژه تا اولین ذخیره صریح فقط محلی است."}</p></div><div className="flex flex-wrap items-center gap-2"><span className="rounded border px-3 py-2 text-xs">REV {project.revision} · {parts.length} قطعه · سرور {cloud.serverRevision||"—"}</span><button className="rounded bg-amber-700 px-3 py-2 text-sm text-white disabled:opacity-50" disabled={cloud.status==="saving"||cloud.accessLevel==="view"} onClick={()=>void cloud.saveNow()}>{cloud.status==="saving"?"در حال ذخیره…":cloud.accessLevel==="view"?"دسترسی فقط مشاهده":"ذخیره / همگام‌سازی"}</button><select aria-label="بازیابی پروژه ابری" className="max-w-48 rounded border px-2 py-2 text-xs" value={selectedCloudProject} onChange={event=>{const id=event.target.value;setSelectedCloudProject(id);setSelectedCloudVersion("");if(id)void cloud.load(id).catch(error=>alert(error instanceof Error?error.message:"بازیابی پروژه ناموفق بود"));}}><option value="">بازیابی پروژه…</option>{cloud.projects.map(item=><option key={item.id} value={item.id}>{item.name} · v{item.revision}{item.accessLevel==="view"?" · مشاهده":item.accessLevel==="edit"?" · ویرایش":""}</option>)}</select>{cloud.projectId&&<select aria-label="تاریخچه نسخه‌های CAD" className="max-w-44 rounded border px-2 py-2 text-xs" value={selectedCloudVersion} onChange={event=>{const revision=event.target.value;setSelectedCloudVersion(revision);if(revision)void cloud.restoreVersion(Number(revision)).catch(error=>alert(error instanceof Error?error.message:"بازیابی نسخه ناموفق بود"));}}><option value="">تاریخچه نسخه‌ها…</option>{cloud.versions.map(version=><option key={version.id} value={version.revision}>نسخه {version.revision} · {new Date(version.createdAt).toLocaleString()}</option>)}</select>}{cloud.recoveryAvailable&&<button className="rounded border border-amber-700 px-3 py-2 text-xs text-amber-800" onClick={cloud.restoreLocalDraft}>بازیابی پیش‌نویس محلی</button>}{cloud.status==="conflict"&&cloud.recoveryAvailable&&<button className="rounded border border-rose-700 px-3 py-2 text-xs text-rose-800" onClick={()=>void cloud.saveRecoveredCopy()}>ذخیره پیش‌نویس به‌عنوان پروژه جداگانه</button>}<button className="rounded bg-slate-800 px-3 py-2 text-sm text-white" onClick={onBack}>بازگشت به داشبورد</button></div></header>
   <div className="rounded border bg-white px-3 py-2 text-xs text-slate-600">خروجی‌های هندسه، قطعات و نقشه از نسخه {derived.sourceRevision} مدل مرکزی مشتق شده‌اند.{derived.parameterIssues.length>0&&<div role="alert" className="mt-2 space-y-1 rounded border border-amber-300 bg-amber-50 p-2 text-amber-900"><b>برخی روابط پارامتریک اعمال نشده‌اند:</b>{derived.parameterIssues.map((issue,index)=><p key={issue.parameter+"-"+index}>{issue.parameter}: {issue.message}</p>)}</div>}</div>
   <nav aria-label="بخش‌های محیط طراحی" className="sticky top-2 z-20 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white/95 p-2 shadow-sm backdrop-blur">
    {([{id:"design",label:"پیکربندی آسانسور"},{id:"cad",label:"مدل سه‌بعدی و CAD"},{id:"components",label:"کتابخانه و گروه"},{id:"cabin",label:"کابین‌کانفیگوراتور"},{id:"analysis",label:"محاسبات و بازبینی"},{id:"outputs",label:"نقشه‌ها و خروجی"},{id:"legacy",label:"گزارش و استعلام"}] as const).map(tab=><button key={tab.id} type="button" aria-current={activeWorkspaceTab===tab.id?"page":undefined} onClick={()=>setActiveWorkspaceTab(tab.id)} className={"min-h-10 rounded-lg px-3 py-2 text-xs font-semibold transition "+(activeWorkspaceTab===tab.id?"bg-[#092b46] text-white shadow-sm":"border border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50")}>{tab.label}</button>)}
   </nav>
   {activeWorkspaceTab==="design"&&project.equipmentType==="elevator"&&<ShaftWizard value={project.parameters as LiftDesignInput} onApply={patch=>{history.setProject(current=>updateEngineeringParameters(current,patch));setActiveWorkspaceTab("cad");}}/>}
   {activeWorkspaceTab==="design"&&project.equipmentType==="escalator"&&<EscalatorWizard value={project.parameters as import("../engineering/escalatorDesignEngine").EscalatorInput} onApply={patch=>{history.setProject(current=>updateEngineeringParameters(current,patch));setActiveWorkspaceTab("cad");}}/>}
   {activeWorkspaceTab==="design"&&project.equipmentType==="escalator"&&<EscalatorMechanismPanel project={project} onProjectChange={history.setProject}/>}

   {activeWorkspaceTab==="legacy"&&<LegacyDesignerToolsPanel project={project} onProjectChange={history.setProject}/>}
   {activeWorkspaceTab==="cad"&&transformError&&<p role="alert" className="rounded border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800">{transformError}</p>}
   {activeWorkspaceTab==="cad"&&parts.find(part=>part.id===selectedPartId)?.kind==="door-leaf"&&(()=>{
    const leaf=parts.find(part=>part.id===selectedPartId)!;
    return <section className="space-y-3 rounded-lg border border-sky-200 bg-white p-3">
     <div><h2 className="font-bold">تنظیم حرکت لته درب</h2><p className="text-xs leading-5 text-amber-800">این مقادیر ورودی صریح پروژه‌اند، نه قانون تأییدشده اپراتور سازنده. برای درب تلسکوپی تا دریافت مستند سازنده، حرکت همچنان مسدود می‌ماند.</p></div>
     <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-sm"><span>محور حرکت</span><select className="w-full rounded border p-2" value={leaf.motionAxis||"x"} onChange={event=>history.setProject(current=>updateEngineeringPart(current,leaf.id,{motionAxis:event.currentTarget.value as "x"|"y"}))}><option value="x">X</option><option value="y">Y</option></select></label>
      <label className="space-y-1 text-sm"><span>جهت حرکت</span><select className="w-full rounded border p-2" value={String(leaf.motionDirection??"")} onChange={event=>history.setProject(current=>updateEngineeringPart(current,leaf.id,{motionDirection:event.currentTarget.value?Number(event.currentTarget.value) as -1|1:undefined}))}><option value="">تعیین نشده</option><option value="-1">منفی</option><option value="1">مثبت</option></select></label>
      <label className="space-y-1 text-sm"><span>نسبت حرکت نسبت به لته محرک</span><input className="w-full rounded border p-2" type="number" min="0.001" step="0.01" value={leaf.motionRatio??""} placeholder="مثلاً 1 یا 2" onChange={event=>{const value=event.currentTarget.valueAsNumber;if(Number.isFinite(value)&&value>0)history.setProject(current=>updateEngineeringPart(current,leaf.id,{motionRatio:value}));}}/></label>
      <label className="space-y-1 text-sm"><span>حد کورس این لته (mm، اختیاری)</span><input className="w-full rounded border p-2" type="number" min="1" step="1" value={leaf.motionTravelMm??""} placeholder="حداکثر پاکت هندسی" onChange={event=>{const value=event.currentTarget.valueAsNumber;if(Number.isFinite(value)&&value>0)history.setProject(current=>updateEngineeringPart(current,leaf.id,{motionTravelMm:value}));}}/></label>
     </div>
    </section>;
   })()}

   {activeWorkspaceTab==="cad"&&<section className="space-y-2 rounded-lg border bg-white p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold">اعتبارسنجی مونتاژ و تداخل دقیق OCCT</h2><p className="text-xs text-slate-500">قیود اتصال قبل از ذخیره تبدیل گروهی بررسی می‌شوند؛ تداخل B-rep با موقعیت، اندازه و چرخش فعلی قطعات محاسبه می‌شود.</p></div><button type="button" className="min-h-10 rounded bg-amber-700 px-3 text-sm text-white disabled:opacity-50" disabled={occtInterferenceBusy||parts.filter(part=>part.occtMesh?.brep).length<2} onClick={()=>void runExactOcctInterference()}>{occtInterferenceBusy?"در حال بررسی هندسه دقیق…":"اجرای بررسی دقیق OCCT"}</button></div>
    <p className="text-xs text-slate-600">{parts.filter(part=>part.occtMesh?.brep).length} قطعه دارای B-rep از {parts.length} قطعه؛ جفت‌های بررسی‌شده: {occtInterferenceReport?.checkedPairs??"—"} · تلرانس فاصله: 0.001 mm · تلرانس حجم: 0.001 mm³</p>
    {occtInterferenceError&&<p role="alert" className="rounded border border-rose-300 bg-rose-50 p-2 text-sm text-rose-800">{occtInterferenceError}</p>}
    {occtInterferenceReport&&<div role="status" className="space-y-2"><p className="text-sm font-semibold">{occtInterferenceReport.results.filter(item=>item.kind==="volume-interference").length} تداخل حجمی · {occtInterferenceReport.results.filter(item=>item.kind==="geometric-contact").length} تماس هندسی · {occtInterferenceReport.results.filter(item=>item.kind==="calculation-error").length} خطای محاسبه</p>{occtInterferenceReport.results.length===0?<p className="text-sm text-emerald-700">در جفت‌های B-rep بررسی‌شده، تداخل یا تماس هندسی گزارش نشد.</p>:<div className="max-h-52 space-y-1 overflow-auto">{occtInterferenceReport.results.map((item,index)=><div key={item.firstId+"-"+item.secondId} className="rounded border p-2 text-xs"><b>{index+1}. {parts.find(part=>part.id===item.firstId)?.name||item.firstId} ↔ {parts.find(part=>part.id===item.secondId)?.name||item.secondId}</b><p>{item.kind==="volume-interference"?"تداخل حجمی":item.kind==="geometric-contact"?"تماس هندسی":"خطای محاسبه"}</p>{item.overlapVolumeMm3!==undefined&&<p>حجم اشتراک: {item.overlapVolumeMm3.toLocaleString("fa-IR")} mm³</p>}{item.minimumDistanceMm!==undefined&&<p>کمترین فاصله: {item.minimumDistanceMm.toLocaleString("fa-IR")} mm</p>}{item.message&&<p className="text-rose-700">{item.message}</p>}</div>)}</div>}</div>}
    <p className="text-xs leading-5 text-amber-800">این بررسی فقط قطعات دارای B-rep را پوشش می‌دهد. قطعات فاقد B-rep در نتیجه دقیق شرکت نمی‌کنند؛ خطای محاسبه نیز جداگانه گزارش می‌شود و به‌عنوان عدم تداخل تفسیر نمی‌شود.</p>
   </section>}
   {activeWorkspaceTab==="cad"&&project.equipmentType==="elevator"&&<DoorMechanismCollisionPanel parts={parts}/>}
   {activeWorkspaceTab==="cad"&&<EngineeringViewport parts={viewportParts} equipmentType={project.equipmentType} bounds={derived.bounds} selectedPartId={selectedPartId} selectedPartIds={selectedPartIds} assemblies={(project.assemblies||[]) as CadAssembly[]} joints={(project.joints||[]) as CadJoint[]} onSelectPart={selectPart} onTransformPart={(id,patch)=>history.setProject(current=>updateEngineeringPart(current,id,patch))} onTransformParts={transformParts}/>}
   {activeWorkspaceTab==="cad"&&<CadFeatureTree project={project} parts={parts} canUndo={history.canUndo} canRedo={history.canRedo} onUndo={history.undo} onRedo={history.redo} onRemovePart={id=>history.setProject(current=>removeEngineeringPart(current,id))} onToggleFeature={id=>history.setProject(current=>toggleEngineeringFeature(current,id))} onRenameFeature={(id,label)=>history.setProject(current=>updateEngineeringFeatureLabel(current,id,label))} onRecompute={recompute}/>}
   {activeWorkspaceTab==="cad"&&<CadAdvancedTools parts={parts} toleranceStacks={project.toleranceStacks||[]} onToleranceStacksChange={stacks=>history.setProject(current=>updateEngineeringToleranceStacks(current,stacks))} projectRevision={project.revision} onMotionPreview={onMotionPreview} assemblies={(project.assemblies||[]) as CadAssembly[]} sketches={(project.sketches||[]) as CadSketch[]} joints={(project.joints||[]) as CadJoint[]} motionSettings={project.assemblyMotionSettings} toleranceSettings={project.assemblyToleranceSettings} onMotionSettingsChange={settings=>history.setProject(current=>updateEngineeringMotionSettings(current,settings))} onToleranceSettingsChange={settings=>history.setProject(current=>updateEngineeringToleranceSettings(current,settings))} onPartsChange={next=>history.setProject(current=>updateEngineeringParts(current,next))} onAssembliesChange={next=>history.setProject(current=>updateEngineeringAssemblies(current,next))} onSketchesChange={next=>history.setProject(current=>updateEngineeringSketches(current,next))} onJointsChange={next=>history.setProject(current=>updateEngineeringJoints(current,next))} onCreateSolid={(definition,name)=>addPart(partFromGeometry(name,definition))} onCreateOcctSolid={(definition,name,result)=>addPart({...partFromMesh(name,result),cadGeometry:definition})} onCreateOcctPart={createMeshPart}/>}
   {activeWorkspaceTab==="cad"&&<CadConstraintPanel parts={parts} constraints={project.constraints||[]} onChange={next=>history.setProject(current=>updateEngineeringConstraints(current,next))}/>}

   {activeWorkspaceTab==="components"&&project.equipmentType==="elevator"&&<EquipmentGroupConfigurator project={project} audit={derived.equipmentGroupAudit} onChange={group=>history.setProject(current=>updateEngineeringEquipmentGroup(current,group))}/>}
   {activeWorkspaceTab==="components"&&<EngineeringCatalogPanel equipmentType={project.equipmentType} parts={parts} onAdd={addPart}/>}
   {activeWorkspaceTab==="cabin"&&project.equipmentType==="elevator"&&<CabinConfigurator value={project.parameters as LiftDesignInput} onChange={patch=>history.setProject(current=>updateEngineeringParameters(current,patch))}/>}
   {activeWorkspaceTab==="analysis"&&<EngineeringParameterExpressionPanel project={project} onChange={next=>history.setProject(next)}/>}
   {activeWorkspaceTab==="analysis"&&<EngineeringAnalysisPanel project={project} onChange={patch=>history.setProject(current=>({...current,analysisInputs:{...(current.analysisInputs||{}),...patch},revision:current.revision+1,updatedAt:new Date().toISOString()}))} onEvidenceChange={(key,evidence)=>history.setProject(current=>updateEngineeringAnalysisEvidence(current,key,evidence))}/>}
   {activeWorkspaceTab==="analysis"&&<EngineeringDesignReviewPanel project={project} onUpdate={(id,patch)=>history.setProject(current=>updateEngineeringReview(current,id,patch))}/>}
   {activeWorkspaceTab==="components"&&<SheetMetalPanelTool/>}
   {activeWorkspaceTab==="outputs"&&<CadInterchangePanel project={project} parts={parts} sketches={(project.sketches||[]) as CadSketch[]} drawings={derived.drawings} tractionCalculation={"tractionCalculation" in derived.calculation?derived.calculation.tractionCalculation:null} calculationSourceRevision={derived.sourceRevision} onImportPart={addPart} onImportSketches={sketches=>history.setProject(current=>updateEngineeringSketches(current,[...(current.sketches||[]),...sketches]))} onImportProject={next=>history.setProject(next)}/>}
  </div>
  </div>
 </>;
}
