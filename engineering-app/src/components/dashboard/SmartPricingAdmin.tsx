import { useCallback, useEffect, useState } from 'react';
import { apiUrl } from '@/lib/api';
import { useLanguage } from '@/i18n/useLanguage';

type GroupKey='steel'|'copper_cables'|'motors_drives'|'controls_electrical'|'doors_cabins_rails'|'currency_imports'|'labor_service'|'transport_overhead_profit';
type Overview={groups:GroupKey[];items:Array<{group_key:GroupKey;items:number;automatic:number;priced:number}>;sources:{total:number;enabled:number};runs:Array<{id:string;status:string;started_at:string;completed_at:string|null;checked_sources:number;fetched_count:number;accepted_count:number;pending_count:number;error_count:number;summary_json:string}>;pending:number;schedule:string};
type Source={id:string;provider_name:string;group_key:GroupKey;endpoint_url:string;reliability_score:number;enabled:number;auto_accept:number;last_checked_at:string|null;last_success_at:string|null;last_error:string|null};
const groups:{key:GroupKey;fa:string;en:string}[]=[
 {key:'steel',fa:'فولاد، ورق، پروفیل و آهن‌آلات',en:'Steel, sheet, profiles and iron'},
 {key:'copper_cables',fa:'مس، کابل و سیم‌کشی',en:'Copper, cables and wiring'},
 {key:'motors_drives',fa:'موتور، گیربکس و درایو',en:'Motors, gearboxes and drives'},
 {key:'controls_electrical',fa:'تابلو فرمان، برد و تجهیزات الکتریکی',en:'Controllers, boards and electrical equipment'},
 {key:'doors_cabins_rails',fa:'درب، کابین، ریل و متعلقات',en:'Doors, cabins, rails and accessories'},
 {key:'currency_imports',fa:'ارز و قطعات وارداتی',en:'Currency and imported parts'},
 {key:'labor_service',fa:'دستمزد نصب، سرویس و تعمیرات',en:'Installation, service and repair labor'},
 {key:'transport_overhead_profit',fa:'حمل، هزینه‌های جانبی و سود',en:'Transport, overhead and profit'}
];
const mappingExample={itemsPath:'data',itemKeyPath:'sku',namePath:'name',pricePath:'price',unitPath:'unit',currencyPath:'currency',publishedAtPath:'updated_at'};
export function SmartPricingAdmin(){
 const {lang}=useLanguage(),fa=lang==='fa';
 const [overview,setOverview]=useState<Overview|null>(null),[sources,setSources]=useState<Source[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [provider,setProvider]=useState(''),[group,setGroup]=useState<GroupKey>('steel'),[endpoint,setEndpoint]=useState(''),[mapping,setMapping]=useState(JSON.stringify(mappingExample,null,2)),[score,setScore]=useState(80),[autoAccept,setAutoAccept]=useState(false);
 const request=async(path:string,init?:RequestInit)=>{const response=await fetch(apiUrl(path),{credentials:'include',...init});const body=await response.json().catch(()=>({}));if(!response.ok)throw new Error(String(body.error||'request_failed'));return body;};
 const load=useCallback(async()=>{setBusy(true);setError('');try{const [a,b]=await Promise.all([request('/api/admin/pricing'),request('/api/admin/pricing/sources')]);setOverview(a);setSources(b.sources||[]);}catch(e){setError(e instanceof Error?e.message:'load_failed')}finally{setBusy(false)}},[]);
 useEffect(()=>{void load()},[load]);
 const run=async()=>{setBusy(true);setError('');setNotice('');try{const result=await request('/api/admin/pricing/run',{method:'POST'});setNotice(fa?'اجرای دستی تمام شد؛ گزارش دریافت شد.':'Manual pricing run completed.');await load();if(result.status==='failed')setError(fa?'اجرای عامل با خطا روبه‌رو شد.':'Pricing agent run failed.')}catch(e){setError(e instanceof Error?e.message:'run_failed')}finally{setBusy(false)}};
 const saveSource=async()=>{setBusy(true);setError('');setNotice('');try{const parsed=JSON.parse(mapping);await request('/api/admin/pricing/sources',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({provider_name:provider,group_key:group,endpoint_url:endpoint,mapping:parsed,reliability_score:score,enabled:false,auto_accept:autoAccept})});setProvider('');setEndpoint('');setNotice(fa?'منبع ذخیره شد؛ تا زمان ارزیابی فعال نیست.':'Source saved disabled pending verification.');await load()}catch(e){setError(e instanceof Error?e.message:'invalid_source')}finally{setBusy(false)}};
 const fmt=(value:string|null)=>value?new Date(value).toLocaleString(fa?'fa-IR':'en-GB',{dateStyle:'short',timeStyle:'short'}):(fa?'ثبت نشده':'Not recorded');
 return <section className="mt-6 space-y-5 rounded-2xl border border-sky-200 bg-sky-50/40 p-4 sm:p-5" dir={fa?'rtl':'ltr'}>
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-black text-primary-950">{fa?'عامل هوشمند پایش و قیمت‌گذاری':'Smart pricing and monitoring agent'}</h3><p className="mt-1 text-sm text-slate-600">{fa?'اجرای زمان‌بندی‌شده روزانه ساعت ۱۱ تهران؛ قیمت‌های مشکوک برای بررسی مدیر می‌مانند.':'Daily scheduled run at 11:00 Tehran time; suspicious prices remain for administrator review.'}</p></div><button type="button" disabled={busy} onClick={()=>void run()} className="btn-primary disabled:opacity-50">{fa?'اجرای بررسی اکنون':'Run check now'}</button></div>
  {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  {overview&&<div className="grid gap-3 sm:grid-cols-4">
   {[{label:fa?'منابع ثبت‌شده':'Sources',value:overview.sources.total},{label:fa?'منابع فعال':'Enabled',value:overview.sources.enabled},{label:fa?'قیمت‌های منتظر بررسی':'Pending review',value:overview.pending},{label:fa?'اجرای اخیر':'Last run',value:overview.runs.length?fmt(overview.runs[0].started_at):'—'}].map(item=><div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3"><p className="text-xs text-slate-500">{item.label}</p><p className="mt-1 break-words text-lg font-black text-primary-950">{item.value}</p></div>)}
  </div>}
  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full min-w-[600px] text-sm"><thead className="bg-slate-100 text-slate-600"><tr><th className="p-3 text-start">{fa?'گروه قیمت':'Price group'}</th><th className="p-3">{fa?'اقلام':'Items'}</th><th className="p-3">{fa?'قابل به‌روزرسانی خودکار':'Auto-enabled'}</th><th className="p-3">{fa?'دارای قیمت':'Priced'}</th></tr></thead><tbody>{groups.map(g=>{const row=overview?.items.find(x=>x.group_key===g.key);return <tr key={g.key} className="border-t border-slate-100"><td className="p-3 font-semibold">{fa?g.fa:g.en}</td><td className="p-3 text-center">{row?.items||0}</td><td className="p-3 text-center">{row?.automatic||0}</td><td className="p-3 text-center">{row?.priced||0}</td></tr>})}</tbody></table></div>
  <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
   <h4 className="font-bold text-primary-950">{fa?'ثبت منبع قیمت (ابتدا غیرفعال ذخیره می‌شود)':'Register a price source (saved disabled first)'}</h4>
   <div className="grid gap-3 sm:grid-cols-2">
    <input className="input-field" value={provider} onChange={e=>setProvider(e.target.value)} placeholder={fa?'نام منبع / ارائه‌دهنده':'Source / provider name'}/>
    <select className="input-field" value={group} onChange={e=>setGroup(e.target.value as GroupKey)}>{groups.map(g=><option key={g.key} value={g.key}>{fa?g.fa:g.en}</option>)}</select>
    <input className="input-field sm:col-span-2" value={endpoint} onChange={e=>setEndpoint(e.target.value)} placeholder="HTTPS JSON API endpoint"/>
    <label className="text-sm">{fa?'امتیاز اعتبار (۰ تا ۱۰۰)':'Reliability score (0–100)'}<input className="input-field mt-1" type="number" min="0" max="100" value={score} onChange={e=>setScore(Number(e.target.value))}/></label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={autoAccept} onChange={e=>setAutoAccept(e.target.checked)}/>{fa?'پس از ارزیابی، واجد شرایط تأیید خودکار باشد':'Eligible for auto-accept after verification'}</label>
   </div>
   <label className="block text-sm font-medium">{fa?'نگاشت فیلدهای پاسخ JSON':'JSON response field mapping'}</label>
   <textarea className="input-field min-h-36 font-mono text-xs" dir="ltr" value={mapping} onChange={e=>setMapping(e.target.value)} spellCheck={false}/>
   <p className="text-xs leading-6 text-slate-500">{fa?'نمونه نگاشت بالا فرضی است؛ باید با ساختار واقعی API منبع جایگزین شود. دامنه منبع نیز در فهرست مجاز Worker بررسی می‌شود.':'The mapping above is only a template and must match the provider API. Source domains are checked against the Worker allowlist.'}</p>
   <button type="button" disabled={busy||!provider.trim()||!endpoint.trim()} onClick={()=>void saveSource()} className="btn-primary disabled:opacity-50">{fa?'ذخیره منبع غیرفعال':'Save disabled source'}</button>
  </div>
  <div className="space-y-2"><h4 className="font-bold text-primary-950">{fa?'وضعیت منابع ثبت‌شده':'Registered sources'}</h4>{sources.length===0?<p className="text-sm text-slate-500">{fa?'هنوز منبعی ثبت نشده است.':'No sources registered yet.'}</p>:sources.map(source=><div key={source.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm"><div><p className="font-semibold">{source.provider_name}</p><p className="text-xs text-slate-500">{groups.find(g=>g.key===source.group_key)?.[fa?'fa':'en']} · {source.endpoint_url}</p><p className="text-xs text-slate-500">{fa?'آخرین بررسی':'Last check'}: {fmt(source.last_checked_at)}{source.last_error?' · '+source.last_error:''}</p></div><span className={source.enabled?'text-emerald-700':'text-amber-700'}>{source.enabled?(fa?'فعال':'Enabled'):(fa?'غیرفعال':'Disabled')}</span></div>)}</div>
  <div className="space-y-2"><h4 className="font-bold text-primary-950">{fa?'گزارش اجراهای اخیر':'Recent runs'}</h4>{overview?.runs.map(run=><div key={run.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm"><div><p className="font-semibold">{fmt(run.started_at)}</p><p className="text-xs text-slate-500">{fa?'منابع':'Sources'}: {run.checked_sources} · {fa?'دریافت':'Fetched'}: {run.fetched_count} · {fa?'ثبت':'Accepted'}: {run.accepted_count} · {fa?'در انتظار':'Pending'}: {run.pending_count} · {fa?'خطا':'Errors'}: {run.error_count}</p></div><span className="font-semibold">{run.status}</span></div>)}</div>
 </section>;
}
