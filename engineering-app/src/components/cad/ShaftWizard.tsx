import React, { useEffect, useMemo, useState } from "react";
import { isPersonRatedLiftSystem, type LiftDesignInput } from "../../engineering/liftDesignEngine";
import { validateShaftWizard, type ShaftWizardStep } from "../../engineering/shaftWizardValidation";
import { useLanguage } from "../helpers/i18n";

type Props = { value: LiftDesignInput; onApply: (patch: Partial<LiftDesignInput>) => void };
type NumericKey = keyof Pick<LiftDesignInput, "floors"|"travelMm"|"ratedPersons"|"ratedLoadKg"|"carWidthMm"|"carDepthMm"|"carHeightMm"|"doorHeightMm"|"doorThicknessMm"|"railOffsetMm"|"railWidthMm"|"railDepthMm"|"shaftWidthMm"|"shaftDepthMm"|"doorWidthMm"|"pitMm"|"overheadMm"|"speedMs"|"carMassKg"|"balanceFactor"|"efficiency">;
const OPTIONAL_COMPONENT_DEFAULTS:Partial<Record<NumericKey,number>>={carHeightMm:2200,doorHeightMm:2100,doorThicknessMm:35,railOffsetMm:90,railWidthMm:70,railDepthMm:50};
const STEPS = [
  { title:"سیستم، ظرفیت و حرکت", description:"نوع کاربری، محرکه، ظرفیت و داده‌های اولیه حرکت" },
  { title:"هندسه چاه و کابین", description:"ابعاد پاکت چاه، کابین و بازشوی درب" },
  { title:"مسیر، چاهک و بالاسری", description:"ارتفاع مسیر و فضاهای انتهایی برای بررسی اولیه" },
] as const;

export default function ShaftWizard({ value, onApply }: Props) {
  const { tr, direction } = useLanguage();
  const [draft,setDraft]=useState<LiftDesignInput>({...value});
  const [step,setStep]=useState<ShaftWizardStep>(0);
  useEffect(()=>setDraft({...value}),[value]);
  const validation=useMemo(()=>validateShaftWizard(draft),[draft]);
  const fields:Record<ShaftWizardStep,Array<{key:NumericKey;title:string;unit:string;step?:number}>>={
    0:[{key:"floors",title:"تعداد توقف",unit:"طبقه",step:1},{key:"ratedPersons",title:"ظرفیت اسمی",unit:"نفر",step:1},{key:"speedMs",title:"سرعت نامی",unit:"m/s",step:.1},{key:"carMassKg",title:"جرم خالی کابین",unit:"kg"},{key:"balanceFactor",title:"ضریب تعادل",unit:"0–1",step:.01},{key:"efficiency",title:"بازده محرکه",unit:"0–1",step:.01}],
    1:[{key:"shaftWidthMm",title:"عرض چاه",unit:"mm"},{key:"shaftDepthMm",title:"عمق چاه",unit:"mm"},{key:"carWidthMm",title:"عرض کابین",unit:"mm"},{key:"carDepthMm",title:"عمق کابین",unit:"mm"},{key:"carHeightMm",title:"ارتفاع مفید کابین",unit:"mm"},{key:"doorHeightMm",title:"ارتفاع درب",unit:"mm"},{key:"doorThicknessMm",title:"ضخامت پاکت درب",unit:"mm"},{key:"railOffsetMm",title:"فاصله ریل از کابین",unit:"mm"},{key:"railWidthMm",title:"عرض مقطع پاکت ریل",unit:"mm"},{key:"railDepthMm",title:"عمق مقطع پاکت ریل",unit:"mm"},{key:"doorWidthMm",title:"عرض درب",unit:"mm"}],
    2:[{key:"travelMm",title:"طول مسیر حرکت",unit:"mm"},{key:"pitMm",title:"عمق چاهک",unit:"mm"},{key:"overheadMm",title:"ارتفاع بالاسری",unit:"mm"}]
  };
  const renderField=(item:{key:NumericKey;title:string;unit:string;step?:number})=><label key={item.key} className="grid gap-1 text-xs">{tr(item.title)} · {item.unit}<input className="min-h-10 rounded border px-2" type="number" step={item.step??1} value={item.key==="ratedLoadKg"?(draft.ratedLoadKg??""):Number(draft[item.key] ?? (OPTIONAL_COMPONENT_DEFAULTS[item.key]??0))} onChange={event=>setDraft(old=>({...old,[item.key]:event.target.value===""?(item.key==="ratedLoadKg"?undefined:0):Number(event.target.value)} as LiftDesignInput))}/></label>;
  const visibleFields=fields[step].filter(item=>!(step===0&&!isPersonRatedLiftSystem(draft.system)&&item.key==="ratedPersons"));
  if(step===0&&!isPersonRatedLiftSystem(draft.system))visibleFields.splice(1,0,{key:"ratedLoadKg",title:"ظرفیت بار اسمی",unit:"kg"});
  return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800" dir={direction}>
    <header><span className="text-xs tracking-widest text-amber-700">ILIANA LIFT / ELEVATOR DESIGN WIZARD</span><h2 className="font-bold">{tr("دستیار مرحله‌ای طراحی آسانسور")}</h2><p className="text-xs text-slate-500">{tr("پارامترها در مدل مرکزی ذخیره می‌شوند و محاسبات و نماهای دوبعدی و سه‌بعدی از همان مدل بازسازی خواهند شد.")}</p></header>
    <nav className="my-4 grid grid-cols-3 gap-2" aria-label="مراحل طراحی">{STEPS.map((item,index)=><button key={item.title} type="button" onClick={()=>setStep(index as ShaftWizardStep)} className={`rounded border p-2 text-right text-xs ${step===index?"border-amber-700 bg-amber-50":"bg-slate-50"}`}><b className="block">{index+1}. {tr(item.title)}</b><span className="mt-1 block text-[10px] text-slate-500">{tr(item.description)}</span></button>)}</nav>
    <div className="mb-3 grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-xs">{tr("کاربری آسانسور")}<select className="min-h-10 rounded border px-2" value={draft.system} onChange={event=>setDraft(old=>({...old,system:event.target.value as LiftDesignInput["system"]}))}>{[["passenger","مسافربر"],["freight","باربر"],["hospital","بیمارستانی"],["panoramic","پانوراما"],["home","خانگی"],["car_lift","خودروبر"],["industrial","صنعتی"]].map(([key,label])=><option key={key} value={key}>{tr(label)}</option>)}</select></label><label className="grid gap-1 text-xs">{tr("نوع محرکه")}<select className="min-h-10 rounded border px-2" value={draft.drive} onChange={event=>setDraft(old=>({...old,drive:event.target.value as LiftDesignInput["drive"]}))}><option value="traction">{tr("کششی")}</option><option value="hydraulic">{tr("هیدرولیک")}</option></select></label></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visibleFields.map(renderField)}</div>
    {validation.stepErrors[step].map((issue,index)=><p key={index} role="alert" className="mt-2 rounded bg-rose-50 p-2 text-xs text-rose-800">{tr(issue)}</p>)}
    {step===2&&<div className="mt-4 grid gap-2 sm:grid-cols-3"><div className="rounded bg-slate-50 p-3 text-xs">{tr("بار اسمی برآوردی")}<b className="mt-1 block">{validation.calculation.ratedLoadKg.toFixed(0)} kg</b></div><div className="rounded bg-slate-50 p-3 text-xs">{tr("افزایش متوسط هر طبقه")}<b className="mt-1 block">{validation.calculation.averageFloorRiseMm.toFixed(0)} mm</b></div><div className="rounded bg-slate-50 p-3 text-xs">{tr("توان پایدار برآوردی")}<b className="mt-1 block">{validation.calculation.steadyStatePowerEstimateKw.toFixed(2)} kW</b></div></div>}
    <div className="mt-4 flex flex-wrap justify-between gap-2"><button type="button" className="rounded border px-4 py-2 text-sm disabled:opacity-40" disabled={step===0} onClick={()=>setStep((step-1) as ShaftWizardStep)}>{tr("مرحله قبل")}</button>{step<2?<button type="button" className="rounded bg-slate-800 px-4 py-2 text-sm text-white disabled:opacity-40" disabled={validation.stepErrors[step].length>0} onClick={()=>setStep((step+1) as ShaftWizardStep)}>{tr("مرحله بعد")}</button>:<button type="button" className="rounded bg-amber-700 px-4 py-2 text-sm text-white disabled:opacity-40" disabled={validation.errors.length>0} onClick={()=>onApply({...draft})}>{tr("اعمال در مدل پارامتریک مرکزی")}</button>}</div>
    {validation.warnings.length>0&&<div className="mt-4 rounded border border-amber-200 bg-amber-50 p-3"><h3 className="text-xs font-bold text-amber-900">{tr("هشدارهای بررسی مهندسی")}</h3>{validation.warnings.map((warning,index)=><p key={index} className="mt-2 text-xs text-amber-900">{tr(warning)}</p>)}</div>}
    {validation.errors.length>0&&<div className="mt-3 rounded border border-rose-200 bg-rose-50 p-3"><h3 className="text-xs font-bold text-rose-900">{tr("موارد لازم برای اصلاح پیش از اعمال")}</h3>{validation.errors.map((error,index)=><p key={index} className="mt-1 text-xs text-rose-800">{tr(error)}</p>)}</div>}
    <div className="mt-4 rounded border p-3 text-xs text-slate-600"><b>{tr("مبنای محاسبات و منشأ فرض‌ها")}</b><p className="mt-1 text-[10px] text-slate-500">Calculation model: {validation.calculation.calculationModelVersion}</p><ul className="mt-2 list-disc space-y-2 pr-5">{validation.calculation.assumptions.map(item=><li key={item.id}><b>{tr(item.scope)}:</b> {item.value}. {tr(item.limitation)}</li>)}</ul><p className="mt-2">{tr("این نتایج ابزار برآورد مفهومی هستند و جایگزین داده سازنده، محاسبات تفصیلی یا بازبینی مهندس صلاحیت‌دار نیستند.")}</p></div>
  </section>;
}
