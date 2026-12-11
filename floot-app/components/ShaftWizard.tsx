import React,{useMemo,useState} from "react";
import type {LiftDesignInput} from "../helpers/liftDesignEngine";
import { useLanguage } from "../helpers/i18n";
type Props={value:LiftDesignInput;onApply:(patch:Partial<LiftDesignInput>)=>void};
export default function ShaftWizard({value,onApply}:Props){
 const { tr, direction } = useLanguage();
 const [draft,setDraft]=useState({...value});
 const fit=useMemo(()=>({carWidth:draft.shaftWidthMm-draft.carWidthMm,carDepth:draft.shaftDepthMm-draft.carDepthMm,door:draft.doorWidthMm<=draft.carWidthMm,pit:draft.pitMm>0,overhead:draft.overheadMm>0}),[draft]);
 const issues=[fit.carWidth<100?"فاصله عرضی چاه تا کابین کمتر از ۱۰۰ میلی‌متر است؛ جانمایی ریل و لقی‌ها باید بررسی شود.":"",fit.carDepth<100?"فاصله عمقی چاه تا کابین کمتر از ۱۰۰ میلی‌متر است؛ جانمایی ریل و لقی‌ها باید بررسی شود.":"",!fit.door?"عرض درب از عرض کابین بیشتر است.":"",!fit.pit?"عمق چاهک باید مثبت باشد.":"",!fit.overhead?"ارتفاع بالاسری باید مثبت باشد.":""].filter(Boolean);
 type NumericKey="floors"|"travelMm"|"shaftWidthMm"|"shaftDepthMm"|"carWidthMm"|"carDepthMm"|"doorWidthMm"|"pitMm"|"overheadMm";
 const field=(label:NumericKey,title:string,unit:string)=> <label className="grid gap-1 text-xs">{tr(title)} · {unit}<input className="min-h-10 rounded border px-2" type="number" value={Number(draft[label])} onChange={event=>setDraft(old=>({...old,[label]:Number(event.target.value)}))}/></label>;
 return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800" dir={direction}><header><span className="text-xs tracking-widest text-amber-700">SHAFTWIZARD / CONFIGURATION</span><h2 className="font-bold">{tr("دستیار پیکربندی چاه و کابین آسانسور")}</h2><p className="text-xs text-slate-500">{tr("پارامترهای اصلی را یک‌جا تنظیم کنید؛ با اعمال، مدل سه‌بعدی و محاسبات از همان ورودی‌های مرکزی بازسازی می‌شوند.")}</p></header>
 <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{field("floors","تعداد توقف","طبقه")}{field("travelMm","طول مسیر","mm")}{field("shaftWidthMm","عرض چاه","mm")}{field("shaftDepthMm","عمق چاه","mm")}{field("carWidthMm","عرض کابین","mm")}{field("carDepthMm","عمق کابین","mm")}{field("doorWidthMm","عرض درب","mm")}{field("pitMm","عمق چاهک","mm")}{field("overheadMm","ارتفاع بالاسری","mm")}</div>
 <div className="mt-3 grid grid-cols-2 gap-2 text-xs"><div className="rounded bg-slate-50 p-2">{tr("فضای عرضی اسمی")}<b className="block">{fit.carWidth} mm</b></div><div className="rounded bg-slate-50 p-2">{tr("فضای عمقی اسمی")}<b className="block">{fit.carDepth} mm</b></div></div>
 {issues.map((issue,index)=><p key={index} className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-900">{tr(issue)}</p>)}
 <button type="button" className="mt-3 rounded bg-slate-800 px-4 py-2 text-sm text-white" onClick={()=>onApply(draft)}>{tr("اعمال پیکربندی در مدل اصلی")}</button><p className="mt-2 text-[11px] text-slate-500">{tr("این کنترل‌ها غربالگری اولیه ابعاد هستند و جایگزین الزامات فاصله ایمنی، استانداردها و نقشه‌های سازنده نیستند.")}</p></section>;
}
