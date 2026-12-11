import React, { useState } from "react";
import type { EngineeringPart } from "../helpers/engineeringProjectModel";
import { useLanguage } from "../helpers/i18n";
import { validateCadConstraints, type CadConstraint, type CadConstraintAxis, type CadConstraintRelation } from "../helpers/parametricCad";

type Props = { parts: EngineeringPart[]; constraints: CadConstraint[]; onChange: (constraints: CadConstraint[]) => void };

export default function CadConstraintPanel({ parts, constraints, onChange }: Props) {
  const { tr } = useLanguage();
  const [sourcePartId, setSourcePartId] = useState(parts[0]?.id || "");
  const [targetPartId, setTargetPartId] = useState(parts[1]?.id || "");
  const [axis, setAxis] = useState<CadConstraintAxis>("x");
  const [relation, setRelation] = useState<CadConstraintRelation>("offset");
  const [offsetMm, setOffsetMm] = useState(0);
  const addConstraint = () => {
    if (!sourcePartId || !targetPartId || sourcePartId === targetPartId) return;
    onChange([...constraints, { id: `constraint-${Date.now()}-${constraints.length + 1}`, sourcePartId, targetPartId, axis, relation, offsetMm: relation === "offset" ? offsetMm : 0 }]);
  };
  const partName = (id: string) => parts.find(part => part.id === id)?.name || id;
  const constraintErrors = validateCadConstraints(parts, constraints);
  return <section className="mt-4 rounded border border-slate-200 bg-slate-50 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><b className="text-sm text-slate-800">{tr("سیستم قیود پارامتریک")}</b><p className="mt-1 text-xs text-slate-500">{tr("رابطه بین قطعات؛ تغییر قطعه مرجع، موقعیت یا اندازه قطعه وابسته را به‌روزرسانی می‌کند.")}</p></div><span className="text-xs text-slate-500">{constraints.length} قید فعال</span></div>
    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <label className="grid gap-1 text-xs">{tr("قطعه مرجع")}<select className="min-h-10 rounded border bg-white px-2" value={sourcePartId} onChange={event=>setSourcePartId(event.target.value)}>{parts.map(part=><option key={part.id} value={part.id}>{part.name}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{tr("قطعه وابسته")}<select className="min-h-10 rounded border bg-white px-2" value={targetPartId} onChange={event=>setTargetPartId(event.target.value)}>{parts.map(part=><option key={part.id} value={part.id}>{part.name}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{tr("محور")}<select className="min-h-10 rounded border bg-white px-2" value={axis} onChange={event=>setAxis(event.target.value as CadConstraintAxis)}><option value="x">X · عرض</option><option value="y">Y · عمق</option><option value="z">Z · ارتفاع</option></select></label>
      <label className="grid gap-1 text-xs">{tr("نوع رابطه")}<select className="min-h-10 rounded border bg-white px-2" value={relation} onChange={event=>setRelation(event.target.value as CadConstraintRelation)}><option value="offset">{tr("فاصله ثابت")}</option><option value="equal-size">{tr("اندازه برابر")}</option></select></label>
      {relation === "offset" && <label className="grid gap-1 text-xs">فاصله · mm<input className="min-h-10 rounded border bg-white px-2" type="number" value={offsetMm} onChange={event=>setOffsetMm(Number(event.target.value))}/></label>}
    </div>
    <button type="button" className="mt-3 min-h-10 rounded bg-slate-800 px-4 text-xs text-white disabled:opacity-40" disabled={!sourcePartId || !targetPartId || sourcePartId===targetPartId} onClick={addConstraint}>{tr("افزودن قید به اسمبلی")}</button>
    {constraints.length>0 && <div className="mt-3 grid gap-2">{constraints.map(constraint=><div key={constraint.id} className="flex flex-wrap items-center justify-between gap-2 rounded border bg-white p-2 text-xs"><span><b>{partName(constraint.targetPartId)}</b> ← {partName(constraint.sourcePartId)} · {constraint.axis.toUpperCase()} · {constraint.relation==="offset"?`فاصله ${constraint.offsetMm} mm`:"اندازه برابر"}</span><button type="button" className="min-h-9 rounded border px-3 text-red-700" onClick={()=>onChange(constraints.filter(item=>item.id!==constraint.id))}>{tr("حذف قید")}</button></div>)}</div>}
    {constraintErrors.map((error,index)=><p key={index} className="mt-2 rounded bg-red-50 p-2 text-xs text-red-800">{tr(error)}</p>)}
    <p className="mt-3 text-xs leading-6 text-amber-800">{tr("این نسخه، قیود رابطه‌ای پایه برای جانمایی و اندازه پاکت‌های مستطیلی را پشتیبانی می‌کند؛ حل‌گر کامل قیود اسکچ، تماس سطوح، تداخل حجمی و تلرانس‌گذاری در مراحل بعدی توسعه می‌یابد.")}</p>
  </section>;
}
