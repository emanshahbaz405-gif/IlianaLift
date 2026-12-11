import React,{useMemo,useState} from "react";
import type { EngineeringEquipmentType, EngineeringPart, EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import { useLanguage } from "../helpers/i18n";

type Props={equipmentType:EngineeringEquipmentType;project:EngineeringProjectModel;parts:EngineeringPart[];onGenerate:(parts:EngineeringPart[])=>void};
export default function EquipmentGroupConfigurator({equipmentType,project,parts,onGenerate}:Props){
 const { tr } = useLanguage();
 const [count,setCount]=useState(2),[gap,setGap]=useState(300);
 const generated=useMemo(()=>{
  const parameters = project.parameters as unknown as Record<string, unknown>;
  const additionalIds=new Set(project.additionalParts.map(p=>p.id));
  const bases=parts.filter(p=>!additionalIds.has(p.id));
  const pitch=(equipmentType==="elevator"?Number(parameters.shaftWidthMm)||1800:Number(parameters.stepWidthMm)||1000)+gap;
  const axis=equipmentType==="elevator"?"x":"y";
  const result:EngineeringPart[]=[];
  for(let index=1;index<count;index++)for(const part of bases){
   result.push({...part,id:crypto.randomUUID(),name:(equipmentType==="elevator"?"آسانسور ":"پله‌برقی ")+(index+1)+" · "+part.name,[axis]:part[axis]+pitch*index,featureOperation:"equipment-group-instance",sourcePartIds:[part.id],groupId:"equipment-group",groupIndex:index+1});
  }
  return result;
 },[equipmentType,project,parts,count,gap]);
 return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
  <header><span className="text-xs tracking-widest text-amber-700">MULTI-EQUIPMENT CONFIGURATOR</span><h2 className="font-bold">{tr(equipmentType==="elevator"?"پیکربندی گروه آسانسورها":"پیکربندی گروه پله‌برقی‌ها")}</h2><p className="text-xs text-slate-500">{tr("تکرار پاکت‌های هندسی و اجزای موجود برای جانمایی اولیه چند دستگاه در یک پروژه.")}</p></header>
  <div className="mt-3 flex flex-wrap items-end gap-3"><label className="text-sm">{tr("تعداد دستگاه‌ها")}<input className="mt-1 block min-h-10 w-28 rounded border px-2" type="number" min="1" max="8" value={count} onChange={e=>setCount(Math.max(1,Math.min(8,Math.floor(Number(e.target.value)||1))))}/></label><label className="text-sm">{tr("فاصله آزاد بین دستگاه‌ها · mm")}<input className="mt-1 block min-h-10 w-36 rounded border px-2" type="number" min="0" value={gap} onChange={e=>setGap(Math.max(0,Number(e.target.value)||0))}/></label><button className="min-h-10 rounded bg-slate-800 px-4 text-sm text-white" onClick={()=>onGenerate(generated)}>{tr("ساخت / به‌روزرسانی گروه")}</button></div>
  <p className="mt-2 text-xs text-slate-500">{count} دستگاه · {generated.length} پاکت/قطعه برای دستگاه‌های تکراری · جانمایی {equipmentType==="elevator"?"در راستای X":"در راستای Y"}. این ابزار جانمایی گروهی است و هنوز تحلیل ترافیک، کنترل فاصله‌های معماری یا حل مونتاژ گروهی انجام نمی‌دهد.</p>
 </section>;
}
