import React from "react";
import type { LiftDesignInput } from "../../engineering/liftDesignEngine";

type Props = { value: LiftDesignInput; onChange: (patch: Partial<LiftDesignInput>) => void };

const options = {
  cabinFinish: [{value:"stainless",label:"استیل"},{value:"painted",label:"رنگ‌شده"},{value:"mirror",label:"آینه‌ای"},{value:"glass",label:"شیشه‌ای"}],
  cabinFloorFinish: [{value:"vinyl",label:"وینیل"},{value:"granite",label:"سنگ / گرانیت"},{value:"rubber",label:"لاستیکی"},{value:"stainless",label:"استیل"}],
  cabinMirrorSide: [{value:"none",label:"بدون آینه"},{value:"rear",label:"دیوار عقب"},{value:"full",label:"پوشش کامل"}],
  cabinHandrailSides: [{value:"none",label:"بدون دستگیره"},{value:"one",label:"یک سمت"},{value:"three",label:"سه سمت"}],
  cabinLighting: [{value:"standard",label:"معمولی"},{value:"led",label:"LED"},{value:"indirect",label:"نور غیرمستقیم"}],
} as const;

export default function CabinConfigurator({value,onChange}:Props) {
  const select = <K extends keyof typeof options>(key:K,label:string) => (
    <label key={key} className="grid gap-1 text-xs font-medium text-slate-700">
      {label}
      <select className="min-h-11 rounded-lg border border-slate-300 bg-white px-3" value={String(value[key] ?? options[key][0].value)} onChange={event=>onChange({[key]:event.target.value} as Pick<LiftDesignInput,K>)}>
        {options[key].map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </label>
  );
  const finish = value.cabinFinish ?? "stainless";
  const swatch:Record<string,string>={stainless:"#9aa8b2",painted:"#31516b",mirror:"#c6dce8",glass:"#83b8c8"};
  return <section className="rounded-xl border border-slate-200 bg-white p-4 text-slate-800">
    <header className="mb-4"><span className="text-xs font-bold tracking-widest text-amber-700">ILIANA LIFT / CABIN CONFIGURATOR</span><h2 className="mt-1 text-lg font-bold">پیکربندی داخلی کابین</h2><p className="mt-1 text-xs leading-5 text-slate-500">گزینه‌های ظاهری در مدل مرکزی ذخیره و به قطعات CAD کف، دیواره، آینه، دستگیره، سقف و روشنایی تبدیل می‌شوند؛ پاکت‌ها تا ورود نقشه سازنده، هندسه جانمایی تأییدنشده هستند.</p></header>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {select("cabinFinish","پوشش دیواره")}
      {select("cabinFloorFinish","کف کابین")}
      {select("cabinMirrorSide","آینه")}
      {select("cabinHandrailSides","دستگیره")}
      {select("cabinLighting","روشنایی سقف")}
    </div>
    <div className="mt-4 flex items-center gap-3 rounded-lg border bg-slate-50 p-3">
      <span className="h-12 w-12 rounded-md border border-slate-400" style={{backgroundColor:swatch[finish]}}/>
      <div><b className="text-sm">نمایه متریال کابین</b><p className="text-xs text-slate-500">انتخاب‌ها به قطعات مستقل CAD و خروجی DXF منتقل می‌شوند. ضخامت‌ها و جزئیات نصب فعلاً پاکت جانمایی‌اند و برای ساخت باید با نقشه سازنده جایگزین شوند.</p></div>
    </div>
  </section>;
}
