import React from "react";
import type { EngineeringEquipmentGroup, EngineeringProjectModel } from "../../engineering/engineeringProjectModel";

type Props = { project: EngineeringProjectModel; onChange: (group: EngineeringEquipmentGroup) => void };

export default function EquipmentGroupConfigurator({project,onChange}:Props) {
  const group=project.equipmentGroup||{count:1,clearSpacingMm:0,axis:"x" as const};
  const patch=(value:Partial<EngineeringEquipmentGroup>)=>onChange({...group,...value});
  return <section className="rounded-xl border border-slate-200 bg-white p-4 text-slate-800">
    <header><span className="text-xs font-bold tracking-widest text-amber-700">MULTI-EQUIPMENT CONFIGURATOR</span><h2 className="mt-1 font-bold">پیکربندی گروه آسانسورها</h2><p className="mt-1 text-xs leading-5 text-slate-500">یک مدل مرکزی برای دستگاه مرجع نگهداری می‌شود و نمونه‌های گروهی به‌صورت مشتق‌شده در CAD و نقشه پلان ساخته می‌شوند؛ قطعات تکراری در داده اصلی ذخیره نمی‌شوند.</p></header>
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      <label className="grid gap-1 text-xs">تعداد آسانسورها<input className="min-h-11 rounded-lg border px-3 text-sm" type="number" min="1" max="8" step="1" value={group.count} onChange={event=>patch({count:Math.max(1,Math.min(8,Math.floor(Number(event.target.value)||1)))})}/></label>
      <label className="grid gap-1 text-xs">فاصله آزاد بین چاه‌ها · mm<input className="min-h-11 rounded-lg border px-3 text-sm" type="number" min="0" step="10" value={group.clearSpacingMm} onChange={event=>patch({clearSpacingMm:Math.max(0,Number(event.target.value)||0)})}/></label>
      <label className="grid gap-1 text-xs">محور جانمایی گروه<select className="min-h-11 rounded-lg border px-3 text-sm" value={group.axis} onChange={event=>patch({axis:event.target.value as "x"|"y"})}><option value="x">X · کنار هم در عرض</option><option value="y">Y · پشت سر هم در عمق</option></select></label>
    </div>
    <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{group.count} آسانسور · فاصله محور به محور مشتق‌شده: {(group.axis==="x"?Number((project.parameters as {shaftWidthMm?:number}).shaftWidthMm)||0:Number((project.parameters as {shaftDepthMm?:number}).shaftDepthMm)||0)+group.clearSpacingMm} mm. کنترل معماری کل گروه، ترافیک و فضای دسترسی هنوز باید تکمیل شود.</p>
  </section>;
}
