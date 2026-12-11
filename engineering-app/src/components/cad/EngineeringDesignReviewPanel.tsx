import React from "react";
import type { EngineeringProjectModel, EngineeringReviewItem, EngineeringReviewStatus } from "../helpers/engineeringProjectModel";
import { useLanguage } from "../helpers/i18n";

type Props={project:EngineeringProjectModel;onUpdate:(id:string,patch:Partial<EngineeringReviewItem>)=>void};
const statusOptions:Array<{value:EngineeringReviewStatus;label:string}>=[{value:"open",label:"در انتظار بررسی"},{value:"evidence",label:"مدرک ثبت شده"},{value:"reviewed",label:"بازبینی شده"},{value:"not-applicable",label:"نامرتبط"}];
export default function EngineeringDesignReviewPanel({project,onUpdate}:Props){
 const { tr } = useLanguage();
 const items=project.designReviews||[],reviewed=items.filter(item=>item.status==="reviewed").length,evidence=items.filter(item=>item.status==="evidence").length;
 return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
  <header><span className="text-xs tracking-widest text-amber-700">DESIGN ASSURANCE</span><h2 className="font-bold">{tr("ماتریس بازبینی مهندسی و مدارک انطباق")}</h2><p className="text-xs text-slate-500">{tr("ثبت مرجع استاندارد، ویرایش، مدرک سازنده، مسئول بازبینی و وضعیت هر موضوع طراحی.")}</p></header>
  <div className="mt-3 flex flex-wrap gap-3 text-xs"><span>{items.length} موضوع</span><span>{reviewed} بازبینی‌شده</span><span>{evidence} دارای مدرک</span><span>{items.filter(item=>item.status==="open").length} باز</span></div>
  <div className="mt-3 space-y-3">{items.map((item,index)=><article key={item.id} className="rounded border p-3">
   <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{index+1}. {item.title}</b><select aria-label={"وضعیت "+item.title} className="min-h-9 rounded border px-2 text-xs" value={item.status} onChange={e=>onUpdate(item.id,{status:e.target.value as EngineeringReviewStatus})}>{statusOptions.map(option=><option key={option.value} value={option.value}>{tr(option.label)}</option>)}</select></div>
   <div className="mt-2 grid gap-2 sm:grid-cols-2"><label className="text-xs">{tr("استاندارد / مرجع")}<input className="mt-1 min-h-9 w-full rounded border px-2" value={item.reference||""} placeholder="مثلاً مرجع استاندارد یا مشخصات پروژه" onChange={e=>onUpdate(item.id,{reference:e.target.value})}/></label><label className="text-xs">{tr("ویرایش / سال انتشار")}<input className="mt-1 min-h-9 w-full rounded border px-2" value={item.edition||""} placeholder="ویرایش دقیق مورد استفاده" onChange={e=>onUpdate(item.id,{edition:e.target.value})}/></label><label className="text-xs sm:col-span-2">{tr("لینک مدرک / گزارش / گواهی")}<input className="mt-1 min-h-9 w-full rounded border px-2" value={item.evidenceUrl||""} placeholder="URL یا شناسه سند" onChange={e=>onUpdate(item.id,{evidenceUrl:e.target.value})}/></label><label className="text-xs sm:col-span-2">{tr("یادداشت فنی و نتیجه بازبینی")}<textarea className="mt-1 min-h-16 w-full rounded border p-2" value={item.notes||""} onChange={e=>onUpdate(item.id,{notes:e.target.value})}/></label></div>
   {item.reviewedAt&&<p className="mt-2 text-xs text-slate-500">آخرین ثبت وضعیت بازبینی: {new Date(item.reviewedAt).toLocaleString()}</p>}
  </article>)}</div>
  <p className="mt-3 rounded bg-amber-50 p-3 text-xs leading-5 text-amber-900">{tr("این ماتریس ابزار مدیریت مدارک و بازبینی است؛ وضعیت «بازبینی شده» به‌معنای تأیید انطباق قانونی، گواهی ایمنی یا جایگزین امضای مهندس صلاحیت‌دار نیست. مرجع و ویرایش استاندارد باید توسط تیم پروژه برای حوزه قضایی و نوع دستگاه تعیین شود.")}</p>
 </section>;
}
