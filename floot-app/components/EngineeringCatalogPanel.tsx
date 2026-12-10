import React,{useMemo,useState} from "react";
import type { EngineeringEquipmentType, EngineeringPart } from "../helpers/engineeringProjectModel";
import { ENGINEERING_COMPONENT_LIBRARY } from "../helpers/engineeringProjectModel";

type Props={equipmentType:EngineeringEquipmentType;parts:EngineeringPart[];onAdd:(part:EngineeringPart)=>void};
export default function EngineeringCatalogPanel({equipmentType,parts,onAdd}:Props){
 const catalog=useMemo(()=>ENGINEERING_COMPONENT_LIBRARY.filter(item=>item.equipmentType===equipmentType),[equipmentType]);
 const [kind,setKind]=useState(catalog[0]?.kind||"");
 const [dimensions,setDimensions]=useState({width:300,depth:300,height:300});
 const [manufacturer,setManufacturer]=useState(""),[partNumber,setPartNumber]=useState(""),[reference,setReference]=useState("");
 const selected=catalog.find(item=>item.kind===kind)||catalog[0];
 const add=()=>{
  if(!selected)return;
  const x=parts.reduce((max,p)=>Math.max(max,p.x+p.width),0)+100;
  const part:EngineeringPart={id:crypto.randomUUID(),kind:selected.kind,name:(manufacturer.trim()?manufacturer.trim()+" ":"")+selected.nameEn,x,y:0,z:0,...dimensions,material:selected.material,editable:true,featureOperation:"catalog-component",manufacturer:manufacturer.trim()||undefined,manufacturerPartNumber:partNumber.trim()||undefined,sourceReference:reference.trim()||undefined,description:selected.descriptionFa};
  onAdd(part);
 };
 return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
  <header><span className="text-xs tracking-widest text-amber-700">ENGINEERING COMPONENT LIBRARY</span><h2 className="font-bold">کتابخانه قطعات آسانسور و پله‌برقی</h2><p className="text-xs text-slate-500">پاکت‌های پارامتریک قابل‌ویرایش با فیلدهای مرجع سازنده؛ تا زمان ورود نقشه و دیتاشیت واقعی، هندسه‌ها صرفاً Envelope اولیه هستند.</p></header>
  <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
   <label className="text-sm">نوع قطعه<select className="mt-1 min-h-10 w-full rounded border px-2" value={kind} onChange={e=>setKind(e.target.value)}>{catalog.map(item=><option key={item.kind} value={item.kind}>{item.nameFa} · {item.nameEn}</option>)}</select></label>
   <label className="text-sm">سازنده<input className="mt-1 min-h-10 w-full rounded border px-2" value={manufacturer} onChange={e=>setManufacturer(e.target.value)} placeholder="نام سازنده (اختیاری)"/></label>
   <label className="text-sm">شماره قطعه / مدل<input className="mt-1 min-h-10 w-full rounded border px-2" value={partNumber} onChange={e=>setPartNumber(e.target.value)} placeholder="Manufacturer part number"/></label>
   <label className="text-sm md:col-span-2">مرجع دیتاشیت / BIM / صفحه محصول<input className="mt-1 min-h-10 w-full rounded border px-2" value={reference} onChange={e=>setReference(e.target.value)} placeholder="https://..."/></label>
   {(["width","depth","height"] as const).map(key=><label key={key} className="text-sm">{key==="width"?"عرض":key==="depth"?"عمق":"ارتفاع"} · mm<input className="mt-1 min-h-10 w-full rounded border px-2" type="number" min=".1" step="1" value={dimensions[key]} onChange={e=>setDimensions(v=>({...v,[key]:Math.max(.1,Number(e.target.value)||.1)}))}/></label>)}
  </div>
  {selected&&<p className="mt-2 text-xs text-slate-500">{selected.descriptionFa} · جنس پیشنهادی: {selected.material}</p>}
  <button type="button" className="mt-3 min-h-10 rounded bg-slate-800 px-4 text-sm text-white" onClick={add}>افزودن پاکت پارامتریک به مدل</button>
 </section>;
}
