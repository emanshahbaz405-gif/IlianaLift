import { useState } from "react";
import type { EngineeringPart } from "../../engineering/engineeringProjectModel";
import { inspectDoorMechanismMotionCollisions, type DoorMechanismCollisionReport } from "../../engineering/doorMechanismCollisionReport";

type Props = { parts: EngineeringPart[] };
const categoryLabels = { leaf: "لته ↔ لته", frame: "لته ↔ چهارچوب", cabin: "لته ↔ کابین", operator: "لته ↔ اپراتور" } as const;
export default function DoorMechanismCollisionPanel({ parts }: Props) {
  const [travel, setTravel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<DoorMechanismCollisionReport | null>(null);
  const run = async () => {
    setBusy(true); setError(""); setReport(null);
    try { setReport(await inspectDoorMechanismMotionCollisions(parts, Number(travel), 7)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "بررسی برخورد مسیر درب ناموفق بود."); }
    finally { setBusy(false); }
  };
  const labels = Object.keys(categoryLabels) as Array<keyof typeof categoryLabels>;
  return <section className="space-y-3 rounded-lg border border-sky-200 bg-white p-3" dir="rtl">
    <div><h2 className="font-bold">آزمون حرکت درب با برخورد تفکیک‌شده B-rep</h2><p className="text-xs leading-5 text-slate-600">حرکت باز و بسته در فریم‌های نمونه‌برداری‌شده با حل‌گر اسمبلی اجرا می‌شود؛ سپس برخورد دقیق OCCT برای لته، چهارچوب، کابین و اپراتور بررسی می‌شود.</p></div>
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-40 flex-1 space-y-1 text-sm"><span>کورس فرمان محرک (mm)</span><input type="number" min="0.001" step="1" value={travel} onChange={event=>setTravel(event.target.value)} className="w-full rounded border p-2" placeholder="کورس واقعی پروژه"/></label>
      <button type="button" disabled={busy || !travel || Number(travel) <= 0} onClick={()=>void run()} className="min-h-10 rounded bg-amber-700 px-4 py-2 text-sm text-white disabled:opacity-50">{busy ? "در حال آزمون باز و بسته…" : "اجرای آزمون دقیق حرکت درب"}</button>
    </div>
    {error && <p role="alert" className="rounded border border-rose-300 bg-rose-50 p-2 text-sm text-rose-800">{error}</p>}
    {report && <div role="status" className="space-y-2">
      <p className="text-sm font-semibold">{report.status === "blocked" ? "تداخل / توقف" : report.status === "clear" ? "بدون برخورد در هندسه‌های بررسی‌شده" : "نیازمند بازبینی"}</p>
      <p className="text-xs text-slate-600">{report.reason} · {report.sampledFrames} فریم · {report.checkedPairs} جفت B-rep</p>
      <div className="grid gap-2 sm:grid-cols-2">{labels.map(category=><div key={category} className="rounded border p-2">
        <b className="text-sm">{categoryLabels[category]}</b>
        <p className="mt-1 text-xs">{report.findings.filter(item=>item.category===category).length} مورد تماس/تداخل/خطا</p>
        {report.findings.filter(item=>item.category===category).slice(0,8).map((item,index)=><p key={item.phase+"-"+item.frameIndex+"-"+index} className="mt-1 text-xs text-slate-600">{item.phase==="opening"?"بازشدن":"بسته‌شدن"} · فریم {item.frameIndex+1} · {item.pair.kind} · {item.pair.firstId} ↔ {item.pair.secondId}</p>)}
      </div>)}</div>
      {report.unverifiedPartIds.length>0&&<p className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">فاقد B-rep و خارج از تأیید دقیق: {report.unverifiedPartIds.join("، ")}</p>}
    </div>}
  </section>;
}
