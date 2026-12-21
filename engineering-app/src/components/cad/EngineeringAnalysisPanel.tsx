import React from "react";
import type { EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { useLanguage } from "../helpers/i18n";
import { calculateAdvancedEngineering } from "../helpers/engineeringAnalysis";

type Props={project:EngineeringProjectModel;onChange:(patch:Record<string,number>)=>void};
const defaults:Record<string,number>={ropeCount:6,ropeLinearMassKgPerM:.5,ropeMinBreakingLoadKN:40,sheaveDiameterMm:400,motorRpm:1500,accelerationMs2:.8,decelerationMs2:1,frictionCoefficient:.1,wrapAngleDeg:180,movingMassKg:2500,driveEfficiency:.85,handrailSpeedMs:.5,populationServed:300,peakDemandPercent:.12,carLoadFactor:.8,doorCycleSeconds:8,passengerTransferSeconds:1.2,floorStopTimeSeconds:2,numberOfLifts:1,stepOccupancyFactor:.65};
const fields={
 elevator:[["ropeCount","تعداد طناب","عدد",1],["ropeLinearMassKgPerM","جرم واحد طول طناب","kg/m",.1],["ropeMinBreakingLoadKN","حداقل نیروی گسیختگی اسمی","kN",1],["sheaveDiameterMm","قطر فلکه","mm",10],["motorRpm","سرعت موتور","rpm",50],["accelerationMs2","شتاب","m/s²",.1],["decelerationMs2","کاهش سرعت ترمز","m/s²",.1],["frictionCoefficient","ضریب اصطکاک ورودی","—",.01],["wrapAngleDeg","زاویه تماس طناب","deg",5],["populationServed","جمعیت تحت پوشش","نفر",10],["peakDemandPercent","تقاضای اوج پنج‌دقیقه‌ای","نسبت",.01],["carLoadFactor","ضریب بارگیری کابین","نسبت",.05],["doorCycleSeconds","زمان چرخه درب","s",.5],["passengerTransferSeconds","زمان جابه‌جایی هر مسافر","s",.1],["floorStopTimeSeconds","زمان توقف هر طبقه","s",.5],["numberOfLifts","تعداد آسانسورهای گروه","عدد",1]],
 escalator:[["movingMassKg","جرم متحرک تخمینی","kg",100],["driveEfficiency","بازده محرکه","—",.01],["motorRpm","سرعت موتور","rpm",50],["decelerationMs2","کاهش سرعت توقف","m/s²",.1],["handrailSpeedMs","سرعت هندریل","m/s",.01],["stepOccupancyFactor","ضریب اشغال گام","نسبت",.05]]
} as const;
export default function EngineeringAnalysisPanel({project,onChange}:Props){
 const { tr } = useLanguage();
 const result=calculateAdvancedEngineering(project),type=project.equipmentType;
 const activeFields=type==="elevator"?fields.elevator:fields.escalator;
 return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
  <header><span className="text-xs tracking-widest text-amber-700">ENGINEERING ANALYSIS</span><h2 className="font-bold">{tr("تحلیل مهندسی تکمیلی")}</h2><p className="text-xs text-slate-500">محاسبات فیزیکی مقدماتی و قابل تنظیم؛ مقادیر ورودی را با دیتاشیت و شرایط واقعی پروژه جایگزین کنید.</p><p className="text-[10px] text-slate-500">منشأ محاسبه: نسخه {result.sourceRevision} مدل مرکزی · بار نامی آسانسور: ۷۵ کیلوگرم به‌ازای هر نفر</p></header>
  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{activeFields.map(([key,label,unit,step])=><label key={key} className="text-xs">{label} · {unit}<input className="mt-1 min-h-10 w-full rounded border px-2 text-sm" type="number" step={step} value={project.analysisInputs?.[key]??defaults[key]} onChange={e=>onChange({[key]:Number(e.target.value)})}/></label>)}</div>
  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{result.metrics.map(item=><div key={item.label} className="rounded border p-3"><div className="text-xs text-slate-500">{item.label}</div><div className="mt-1 text-lg font-semibold tabular-nums">{item.value.toLocaleString("fa-IR",{maximumFractionDigits:item.precision??2})} <small className="text-xs font-normal text-slate-500">{item.unit}</small></div>{item.note&&<p className="text-xs text-slate-500">{item.note}</p>}</div>)}</div>
  {result.warnings.length>0&&<div className="mt-3 space-y-1 rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">{result.warnings.map((w,i)=><p key={i}>{tr("هشدار")}: {tr(w)}</p>)}</div>}
  <details className="mt-3 rounded border p-3"><summary className="cursor-pointer text-sm font-medium">{tr("فرض‌ها و محدودیت‌های محاسبات")}</summary><ul className="mt-2 list-disc space-y-1 pr-5 text-xs leading-5 text-slate-600">{result.assumptions.map((a,i)=><li key={i}>{tr(a)}</li>)}</ul></details>
 </section>;
}
