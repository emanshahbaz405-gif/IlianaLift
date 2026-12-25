import React from "react";
import type { EngineeringInputEvidence, EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { resolveProjectParameterValues } from "../helpers/engineeringProjectModel";
import { isPersonRatedLiftSystem, resolveLiftRatedLoad, type LiftDesignInput } from "../helpers/liftDesignEngine";
import type { EscalatorInput } from "../../engineering/escalatorDesignEngine";
import { DEFAULT_ADVANCED_ANALYSIS_INPUTS, calculateAdvancedEngineering, exportEngineeringAnalysisHtml, getEngineeringSafetyChecklist } from "../helpers/engineeringAnalysis";
import { useLanguage } from "../helpers/i18n";

type Props={
 project:EngineeringProjectModel;
 onChange:(patch:Record<string,number>)=>void;
 onEvidenceChange:(key:string,evidence:EngineeringInputEvidence)=>void;
};
type Field=readonly [string,string,string,number];

const elevatorMotionFields:Field[]=[["accelerationMs2","شتاب","m/s²",.1],["decelerationMs2","کاهش سرعت ترمز","m/s²",.1]];
const elevatorTrafficFields:Field[]=[["populationServed","جمعیت تحت پوشش","نفر",10],["peakDemandPercent","تقاضای اوج پنج‌دقیقه‌ای","نسبت",.01],["carLoadFactor","ضریب بارگیری کابین","نسبت",.05],["doorCycleSeconds","زمان چرخه درب","s",.5],["passengerTransferSeconds","زمان جابه‌جایی هر مسافر","s",.1],["floorStopTimeSeconds","زمان توقف هر طبقه","s",.5],["numberOfLifts","تعداد آسانسورهای گروه","عدد",1]];
const tractionModelFields:Field[]=[
 ["model.tractionRopeCount","تعداد طناب مرکزی","عدد",1],["model.tractionRopeDiameterMm","قطر طناب مرکزی","mm",.1],
 ["model.tractionRopeSpacingMm","فاصله مرکز تا مرکز طناب‌ها","mm",.1],["model.tractionRopeMinimumClearanceMm","حداقل فاصله سطحی طناب‌ها","mm",.1],["model.tractionRopeAnchorClearanceMm","فاصله طناب از بدنه متحرک","mm",.1],
 ["model.tractionSheaveFaceWidthMm","عرض مؤثر سطح فلکه","mm",1],["model.tractionRopeAnchorWidthMm","عرض پاکت مهار طناب","mm",1],["model.tractionRopeAnchorDepthMm","عمق پاکت مهار طناب","mm",1],["model.tractionRopeAnchorHeightMm","ارتفاع پاکت مهار طناب","mm",1],
 ["model.tractionRopeLinearMassKgPerM","جرم واحد طول طناب","kg/m",.01],["model.tractionRopeMinimumBreakingLoadKN","حداقل نیروی گسیختگی طناب","kN",.1],
 ["model.tractionSheaveDiameterMm","قطر فلکه کشش","mm",1],["model.tractionSheaveGrooveCount","تعداد شیار فلکه","عدد",1],
 ["model.tractionSuspensionRatio","نسبت تعلیق","—",1],["model.tractionGrooveFrictionCoefficient","ضریب اصطکاک شیار","—",.01],
 ["model.tractionWrapAngleDeg","زاویه تماس طناب","deg",1],["model.tractionRopeDynamicFactor","ضریب دینامیکی طناب","—",.01],
 ["model.tractionRopeTerminationEfficiency","بازده سرطناب","—",.01],["model.tractionMachineRatedRpm","سرعت نامی موتور","rpm",1],
 ["model.tractionMachineRatedPowerKw","توان نامی موتور","kW",.1],["model.tractionMachineRatedTorqueNm","گشتاور نامی موتور","N·m",.1]
];
const hydraulicModelFields:Field[]=[
 ["model.hydraulicCylinderCount","تعداد سیلندر مرکزی","عدد",1],["model.hydraulicCylinderBoreMm","قطر بدنه / بُر سیلندر مرکزی","mm",1],
 ["model.hydraulicRodDiameterMm","قطر پلانجر / میله پیستون مرکزی","mm",1],["model.hydraulicCylinderStrokeMm","کورس سیلندر مرکزی","mm",10],
 ["model.hydraulicRopingRatio","نسبت تعلیق مرکزی","—",1],["model.hydraulicCylinderXmm","مختصات محور X جک","mm",1],["model.hydraulicCylinderYmm","مختصات محور Y جک","mm",1],
 ["model.hydraulicCylinderSpacingMm","فاصله محور جک‌ها","mm",1],["model.hydraulicCylinderUnsupportedLengthMm","طول آزاد بدون مهار جک","mm",10],
 ["model.hydraulicCylinderEndConditionFactor","ضریب شرایط انتهایی جک","—",.1],["model.hydraulicCylinderElasticModulusMPa","مدول الاستیسیته ماده جک","MPa",1000],
 ["model.hydraulicCylinderYieldStrengthMPa","تنش تسلیم ماده جک","MPa",10],["model.hydraulicPumpEfficiency","بازده پمپ مرکزی","—",.01],
 ["model.hydraulicMaxPressureBar","حد فشار مجموعه مرکزی","bar",1],["model.hydraulicMotorRpm","سرعت موتور پمپ مرکزی","rpm",1],
 ["model.hydraulicPowerUnitXmm","مختصات X پاوریونیت","mm",1],["model.hydraulicPowerUnitYmm","مختصات Y پاوریونیت","mm",1],
 ["model.hydraulicPipeInnerDiameterMm","قطر داخلی لوله","mm",.1]
];
const railFields:Field[]=[["railSupportSpacingMm","فاصله تکیه‌گاه‌های ریل","mm",10],["railDesignLateralLoadN","بار جانبی طراحی وارد بر هر ریل","N",100],["railSectionModulusMm3","مدول مقطع ریل","mm³",10],["railSecondMomentMm4","ممان دوم سطح ریل","mm⁴",100],["railElasticModulusMPa","مدول الاستیسیته ریل","MPa",1000],["railYieldStrengthMPa","تنش تسلیم ماده ریل","MPa",10],["railAllowableDeflectionMm","حد خیز مجاز پروژه","mm",.1]];
const trussFields:Field[]=[["trussSupportSpanMm","دهانه تکیه‌گاهی خرپا","mm",10],["trussDesignLoadN","بار معادل طراحی وارد بر خرپا","N",100],["trussSectionModulusMm3","مدول مقطع خرپا","mm³",10],["trussSecondMomentMm4","ممان دوم سطح خرپا","mm⁴",100],["trussElasticModulusMPa","مدول الاستیسیته ماده خرپا","MPa",1000],["trussYieldStrengthMPa","تنش تسلیم ماده خرپا","MPa",10],["trussAllowableDeflectionMm","حد خیز مجاز پروژه","mm",.1]];
const escalatorFields:Field[]=[
 ["movingMassKg","جرم متحرک کل پله‌برقی","kg",100],["driveEfficiency","بازده محرکه","—",.01],["motorRpm","سرعت موتور","rpm",50],
 ["decelerationMs2","کاهش سرعت توقف","m/s²",.1],["handrailSpeedMs","سرعت هندریل","m/s",.01],["stepOccupancyFactor","ضریب اشغال گام","نسبت",.05],...trussFields
];

function EvidenceEditor({label,value,evidence,onChange}:{label:string;value:number;evidence?:EngineeringInputEvidence;onChange:(next:EngineeringInputEvidence)=>void}){
 const current:EngineeringInputEvidence=evidence||{status:"unverified"};
 const update=(patch:Partial<EngineeringInputEvidence>)=>onChange({...current,...patch});
 const statusLabel=current.status==="verified"?"علامت‌گذاری‌شده برای تأیید":current.status==="rejected"?"ردشده":"بدون تأیید";
 return <details className="mt-1 rounded border border-dashed p-2 text-[11px]">
  <summary className="cursor-pointer text-slate-600">مدرک ورودی · {statusLabel}</summary>
  <div className="mt-2 grid gap-2 sm:grid-cols-2">
   <label>وضعیت مدرک<select className="mt-1 min-h-9 w-full rounded border px-2" value={current.status} onChange={e=>update({status:e.target.value as EngineeringInputEvidence["status"],verifiedValue:e.target.value==="verified"?value:current.verifiedValue})}><option value="unverified">نیازمند مدرک</option><option value="verified">تأییدشده توسط بازبین</option><option value="rejected">ردشده</option></select></label>
   <label>نشانی سند سازنده / مرجع<input type="url" className="mt-1 min-h-9 w-full rounded border px-2" value={current.sourceUrl||""} onChange={e=>update({sourceUrl:e.target.value})} placeholder="https://..."/></label>
   <label>عنوان سند<input className="mt-1 min-h-9 w-full rounded border px-2" value={current.documentTitle||""} onChange={e=>update({documentTitle:e.target.value})}/></label>
   <label>نسخه / بازنگری سند<input className="mt-1 min-h-9 w-full rounded border px-2" value={current.documentRevision||""} onChange={e=>update({documentRevision:e.target.value})}/></label>
   <label>تاریخ سند<input type="date" className="mt-1 min-h-9 w-full rounded border px-2" value={current.documentDate||""} onChange={e=>update({documentDate:e.target.value})}/></label>
   <label>نام بازبین<input className="mt-1 min-h-9 w-full rounded border px-2" value={current.reviewedBy||""} onChange={e=>update({reviewedBy:e.target.value})}/></label>
   <label>زمان بازبینی (ISO 8601)<input className="mt-1 min-h-9 w-full rounded border px-2" value={current.reviewedAt||""} onChange={e=>update({reviewedAt:e.target.value})} placeholder="2026-12-21T12:00:00Z"/></label>
   <label>مقدار عددیِ تأییدشده<input readOnly className="mt-1 min-h-9 w-full rounded border bg-slate-50 px-2" value={current.verifiedValue??"ثبت نشده"}/></label>
   <label className="sm:col-span-2">یادداشت بازبینی<textarea className="mt-1 min-h-16 w-full rounded border p-2" value={current.notes||""} onChange={e=>update({notes:e.target.value})}/></label>
  </div>
  <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-slate-500">{label} · مقدار فعلی: {value}</span><button type="button" className="min-h-8 rounded border px-2" onClick={()=>update({status:"verified",verifiedValue:value})}>ثبت بازبینی برای مقدار فعلی</button></div>
 </details>;
}

export default function EngineeringAnalysisPanel({project,onChange,onEvidenceChange}:Props){
 const { tr } = useLanguage();
 const result=calculateAdvancedEngineering(project),type=project.equipmentType;
 const elevatorParams=project.parameters as LiftDesignInput;
 const personRated=type==="elevator"&&isPersonRatedLiftSystem(elevatorParams.system);
 const activeFields:Field[]=type==="elevator"
  ?[...elevatorMotionFields,...(personRated?elevatorTrafficFields:[]),...railFields]
  :escalatorFields;
 const resolved=resolveProjectParameterValues(project);
 const modelParams=resolved as LiftDesignInput|EscalatorInput;
 const modelFields:Field[]=type==="elevator"
  ?[
    ["model.carMassKg","جرم خالی کابین","kg",1],["model.travelMm","طول مسیر حرکت","mm",10],["model.speedMs","سرعت نامی","m/s",.05],
    ...(isPersonRatedLiftSystem((modelParams as LiftDesignInput).system)?[["model.ratedPersons","تعداد نفرات نامی","نفر",1] as Field]:[["model.ratedLoadKg","ظرفیت بار نامی صریح","kg",10] as Field]),
    ["model.efficiency","بازده محرکه","—",.01],
    ...((modelParams as LiftDesignInput).drive==="hydraulic"?hydraulicModelFields:[["model.balanceFactor","ضریب تعادل وزنه","—",.01] as Field,...tractionModelFields])
   ]
  :[
    ["model.riseMm","ارتفاع صعود پله‌برقی","mm",10],["model.inclinationDeg","زاویه شیب","deg",.1],["model.stepWidthMm","عرض گام","mm",10],["model.stepPitchMm","گام پله","mm",1],["model.speedMs","سرعت پله","m/s",.01]
   ];
 const modelValue=(key:string):number|undefined=>{
  const field=key.replace("model.","");
  if(type==="elevator"&&field==="ratedLoadKg")return resolveLiftRatedLoad(modelParams as LiftDesignInput).ratedLoadKg;
  const value=(modelParams as unknown as Record<string,number|undefined>)[field];
  return typeof value==="number"&&Number.isFinite(value)?value:undefined;
 };
 const summary=result.evidenceSummary;
 const safetyItems=getEngineeringSafetyChecklist(project);
 const exportReport=()=>{const blob=new Blob([exportEngineeringAnalysisHtml(project,result)],{type:"text/html;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=(project.name||"IlianaLift")+"-engineering-report.html";link.click();URL.revokeObjectURL(url);};
 return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
  <header className="flex flex-wrap items-start justify-between gap-3"><div><span className="text-xs tracking-widest text-amber-700">ENGINEERING ANALYSIS</span><h2 className="font-bold">{tr("تحلیل مهندسی تکمیلی")}</h2><p className="text-xs text-slate-500">محاسبات مقدماتی؛ هر ورودی باید به سند سازنده، مرجع فنی یا اندازه‌گیری پروژه متصل و توسط بازبین بررسی شود.</p><p className="text-[10px] text-slate-500">منشأ محاسبه: نسخه {result.sourceRevision} مدل مرکزی · بار نامی نفرمحور: ۷۵ کیلوگرم به‌ازای هر نفر</p></div><button type="button" className="min-h-9 rounded border px-3 text-xs" onClick={exportReport}>خروجی گزارش محاسبات · HTML / PDF</button></header>
  <div className="mt-3 rounded border p-3 text-xs"><b>وضعیت مستندات ورودی:</b> {summary.verified} از {summary.total} تأیید معتبر · {summary.unverified} بدون تأیید · {summary.stale} منسوخ · {summary.rejected} ردشده</div>
  <details className="mt-3 rounded border p-3"><summary className="cursor-pointer text-sm font-medium">مستندات پارامترهای اصلی مدل مرکزی</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{modelFields.map(([key,label,unit])=>{const value=modelValue(key);return <div key={key} className="rounded border p-2"><div className="text-xs">{label} · {unit} · {value===undefined?"ثبت نشده":value}</div>{value===undefined?<p className="mt-1 text-[11px] text-amber-700">برای محاسبه، مقدار را در دستیار طراحی و مدل مرکزی ثبت کنید.</p>:<EvidenceEditor label={label} value={value} evidence={project.analysisInputEvidence?.[key]} onChange={evidence=>onEvidenceChange(key,evidence)}/>}</div>;})}</div></details>
<details className="mt-3 rounded border p-3"><summary className="cursor-pointer text-sm font-medium">مدارک آزمون و کنترل ایمنی</summary><p className="mt-2 text-xs text-amber-800">این فهرست برای ثبت و ردیابی مدارک است؛ تکمیل آن به‌تنهایی تأییدیه انطباق استاندارد یا ایمنی دستگاه محسوب نمی‌شود.</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{safetyItems.map(item=><div key={item.key} className="rounded border p-2 text-xs">{item.label}<EvidenceEditor label={item.label} value={1} evidence={project.analysisInputEvidence?.[item.key]} onChange={evidence=>onEvidenceChange(item.key,evidence)}/></div>)}</div></details>
  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{activeFields.map(([key,label,unit,step])=>{const value=project.analysisInputs?.[key]??DEFAULT_ADVANCED_ANALYSIS_INPUTS[key]??0;return <div key={key} className="rounded border p-2"><label className="text-xs">{label} · {unit}<input className="mt-1 min-h-10 w-full rounded border px-2 text-sm" type="number" step={step} value={value} onChange={e=>onChange({[key]:Number(e.target.value)})}/></label><EvidenceEditor label={label} value={value} evidence={project.analysisInputEvidence?.[key]} onChange={evidence=>onEvidenceChange(key,evidence)}/></div>;})}</div>
  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{result.metrics.map(item=><div key={item.label} className="rounded border p-3"><div className="text-xs text-slate-500">{item.label}</div><div className="mt-1 text-lg font-semibold tabular-nums">{item.value.toLocaleString("fa-IR",{maximumFractionDigits:item.precision??2})} <small className="text-xs font-normal text-slate-500">{item.unit}</small></div>{item.note&&<p className="text-xs text-slate-500">{item.note}</p>}</div>)}</div>
  {result.warnings.length>0&&<div className="mt-3 space-y-1 rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">{result.warnings.map((w,i)=><p key={i}>{tr("هشدار")}: {tr(w)}</p>)}</div>}
  <details className="mt-3 rounded border p-3"><summary className="cursor-pointer text-sm font-medium">{tr("فرض‌ها و محدودیت‌های محاسبات")}</summary><ul className="mt-2 list-disc space-y-1 pr-5 text-xs leading-5 text-slate-600">{result.assumptions.map((a,i)=><li key={i}>{tr(a)}</li>)}</ul><p className="mt-2 text-xs text-slate-500">کلیدهای بدون مدرک معتبر: {summary.unverifiedKeys.join("، ")||"هیچ‌کدام"}</p></details>
 </section>;
}
