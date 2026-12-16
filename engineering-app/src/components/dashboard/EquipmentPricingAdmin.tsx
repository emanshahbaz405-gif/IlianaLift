import { useEffect, useState } from 'react';
import { apiUrl } from '@/lib/api';
import { useLanguage } from '@/i18n/useLanguage';

type Item={id:string;category:string;name_fa:string;name_en:string;detail_fa:string;detail_en:string;brand:string|null;model:string|null;price_toman:number|null;show_price:number;active:number;sort_order:number;image_url:string|null;image_source_url:string|null;image_verified:number;image_kind:'official'|'sample'};
type Quote={id:string;full_name:string;email:string;phone:string;customer_note:string;items:Array<{name_fa:string;name_en:string;brand:string|null;model:string|null}>;created_at:string;status:string};

const equipmentCategories = [
 ['all','همه دسته‌ها','All categories'],['motor','موتور','Motors'],['cabin','کابین','Cabins'],['door','درب','Doors'],
 ['pushbutton','شستی و نمایشگر','Buttons & displays'],['controller','تابلو فرمان و درایو','Controllers & drives'],
 ['safety','ایمنی','Safety'],['rail','ریل','Rails'],['rope','سیم‌بکسل و تعلیق','Ropes & suspension'],
 ['mechanical','مکانیکی','Mechanical'],['electrical','الکتریکی','Electrical'],['hydraulic','هیدرولیک','Hydraulic'],
 ['communication','ارتباط و نجات','Communication & rescue'],['accessories','متعلقات','Accessories'],
] as const;

const blank=():Item=>({id:'',category:'motor',name_fa:'',name_en:'',detail_fa:'',detail_en:'',brand:'',model:'',price_toman:null,show_price:0,active:1,sort_order:0,image_url:'',image_source_url:'',image_verified:0,image_kind:'official'});
export function EquipmentPricingAdmin(){
 const {lang}=useLanguage(),fa=lang==='fa';
 const [items,setItems]=useState<Item[]>([]),[quotes,setQuotes]=useState<Quote[]>([]),[draft,setDraft]=useState<Item|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [category,setCategory]=useState('all'),[query,setQuery]=useState('');
 const visibleItems=items.filter(item=>(category==='all'||item.category===category)&&(!query||[item.name_fa,item.name_en,item.brand||'',item.model||'',item.detail_fa,item.detail_en].join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
 const load=async()=>{setBusy(true);try{const [a,b]=await Promise.all([fetch(apiUrl('/api/admin/equipment/prices'),{credentials:'include'}),fetch(apiUrl('/api/admin/equipment/quote-requests'),{credentials:'include'})]);if(!a.ok||!b.ok)throw new Error('admin_load_failed');const x=await a.json(),y=await b.json();setItems(x.items||[]);setQuotes(y.requests||[]);}catch(e){setError(e instanceof Error?e.message:'load_failed')}finally{setBusy(false)}};
 useEffect(()=>{void load()},[]);
 const save=async()=>{if(!draft)return;setBusy(true);setError('');try{const response=await fetch(apiUrl('/api/admin/equipment/prices'),{method:draft.id?'PUT':'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify(draft)});if(!response.ok)throw new Error('save_failed');setDraft(null);await load()}catch(e){setError(e instanceof Error?e.message:'save_failed')}finally{setBusy(false)}};
 const remove=async(item:Item)=>{if(!confirm(fa?'این قطعه غیرفعال شود؟':'Deactivate this item?'))return;setBusy(true);try{const response=await fetch(apiUrl('/api/admin/equipment/prices'),{method:'PUT',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({...item,active:false,show_price:false})});if(!response.ok)throw new Error('save_failed');await load()}catch(e){setError(e instanceof Error?e.message:'save_failed')}finally{setBusy(false)}};
 return <section className="card mb-8 space-y-5 p-5 sm:p-6">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black text-primary-950">{fa?'مدیریت قیمت و قطعات':'Equipment & pricing management'}</h2><p className="mt-1 text-sm text-slate-500">{fa?'قیمت خالی یا غیرفعال به مشتری نمایش داده نمی‌شود و عبارت تماس بگیرید نشان داده می‌شود.':'Empty or hidden prices appear as Contact us.'}</p></div><button className="btn-primary" onClick={()=>setDraft(blank())}>{fa?'افزودن قطعه':'Add equipment'}</button></div>
  {error&&<p role="alert" className="text-sm text-error-700">{error}</p>}
  {draft&&<div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
   <select className="input-field" value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{[['motor','موتور'],['cabin','کابین و سازندگان'],['door','درب کابین و طبقه'],['pushbutton','شستی و نمایشگر'],['controller','تابلو فرمان و درایو'],['safety','ایمنی'],['rail','ریل و متعلقات'],['rope','سیم‌بکسل و تعلیق'],['mechanical','قطعات مکانیکی'],['electrical','قطعات الکتریکی'],['hydraulic','هیدرولیک'],['communication','ارتباط و نجات'],['accessories','متعلقات و تزئینات']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
   <input className="input-field" placeholder="نام فارسی" value={draft.name_fa} onChange={e=>setDraft({...draft,name_fa:e.target.value})}/>
   <input className="input-field" placeholder="English name" value={draft.name_en} onChange={e=>setDraft({...draft,name_en:e.target.value})}/>
   <input className="input-field" placeholder="برند" value={draft.brand||''} onChange={e=>setDraft({...draft,brand:e.target.value})}/>
   <input className="input-field" placeholder="مدل" value={draft.model||''} onChange={e=>setDraft({...draft,model:e.target.value})}/>
   <input className="input-field" placeholder="آدرس مستقیم تصویر محصول (HTTPS)" value={draft.image_url||''} onChange={e=>setDraft({...draft,image_url:e.target.value,image_verified:0})}/>
   <input className="input-field" placeholder="لینک صفحه منبع / سازنده (HTTPS)" value={draft.image_source_url||''} onChange={e=>setDraft({...draft,image_source_url:e.target.value,image_verified:0})}/>
   <select className="input-field" value={draft.image_kind||'official'} onChange={e=>setDraft({...draft,image_kind:e.target.value as 'official'|'sample'})}><option value="official">{fa?'عکس رسمی همان محصول':'Official exact-product photo'}</option><option value="sample">{fa?'عکس نمونه واقعی از همان نوع':'Real sample photo of same type'}</option></select>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(draft.image_verified&&draft.image_url&&draft.image_source_url)} onChange={e=>setDraft({...draft,image_verified:e.target.checked?1:0})}/>{fa?'تصویر واقعی محصول و منبع آن بررسی شده است':'Product image and source verified'}</label>
   <input className="input-field" type="number" min="0" placeholder="قیمت به تومان (خالی = تماس بگیرید)" value={draft.price_toman??''} onChange={e=>setDraft({...draft,price_toman:e.target.value===''?null:Number(e.target.value)})}/>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(draft.show_price&&draft.price_toman!==null)} onChange={e=>setDraft({...draft,show_price:e.target.checked?1:0})}/>{fa?'نمایش قیمت ثبت‌شده':'Show entered price'}</label>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(draft.active)} onChange={e=>setDraft({...draft,active:e.target.checked?1:0})}/>{fa?'فعال':'Active'}</label>
   <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="btn-primary" onClick={()=>void save()}>{fa?'ذخیره':'Save'}</button><button className="btn-ghost" onClick={()=>setDraft(null)}>{fa?'انصراف':'Cancel'}</button></div>
  </div>}
  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
   <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div><h3 className="font-bold text-primary-950">{fa?'فهرست قطعات':'Equipment list'}</h3><p className="text-xs text-slate-500">{fa?visibleItems.length+' قطعه از '+items.length+' قطعه':'Showing '+visibleItems.length+' of '+items.length+' items'}</p></div>
    <input aria-label={fa?'جست‌وجوی قطعه':'Search equipment'} className="input-field sm:max-w-xs" value={query} onChange={e=>setQuery(e.target.value)} placeholder={fa?'جست‌وجو بر اساس نام، برند یا مدل':'Search name, brand or model'}/>
   </div>
   <div className="flex flex-wrap gap-2">{equipmentCategories.map(([id,faLabel,enLabel])=><button type="button" key={id} onClick={()=>setCategory(id)} aria-pressed={category===id} className={`rounded-lg px-3 py-2 text-xs font-bold transition ${category===id?'bg-primary-900 text-white':'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'}`}>{fa?faLabel:enLabel}{id==='all'?' ('+items.length+')':''}</button>)}</div>
  </div>
  <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead><tr className="border-b text-slate-500"><th className="p-3 text-start">قطعه</th><th className="p-3 text-start">برند / مدل</th><th className="p-3 text-start">قیمت</th><th className="p-3 text-start">عملیات</th></tr></thead><tbody>{visibleItems.map(item=><tr key={item.id} className="border-b border-slate-100"><td className="p-3 font-semibold"><div className="flex items-center gap-3">{item.image_verified&&item.image_url?<div className="relative"><img src={item.image_url} alt={item.name_fa} loading="lazy" decoding="async" onError={event=>{event.currentTarget.style.display='none'}} className="h-12 w-12 rounded-lg border bg-white object-contain"/>{item.image_kind==='sample'&&<span className="absolute -bottom-1 -right-1 rounded bg-amber-100 px-1 text-[8px]">نمونه</span>}</div>:<span className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-[10px] text-slate-400">بدون عکس</span>}<span>{item.name_fa}</span></div></td><td className="p-3">{[item.brand,item.model].filter(Boolean).join(' / ')||'—'}</td><td className="p-3">{item.show_price&&item.price_toman!==null?item.price_toman.toLocaleString('fa-IR')+' تومان':'تماس بگیرید'}</td><td className="p-3"><button className="text-primary-700 underline" onClick={()=>setDraft({...item})}>ویرایش</button><button className="ms-3 text-error-700 underline" onClick={()=>void remove(item)}>غیرفعال</button></td></tr>)}{visibleItems.length===0&&<tr><td colSpan={4} className="p-8 text-center text-slate-500">{fa?'قطعه‌ای در این دسته‌بندی یا با این عبارت پیدا نشد.':'No matching equipment found.'}</td></tr>}</tbody></table></div>
  <details className="border-t border-slate-200 pt-5"><summary className="cursor-pointer font-bold">{fa?'درخواست‌های پیش‌فاکتور قطعات':'Equipment quotation requests'} ({quotes.length})</summary>{quotes.map(q=><article key={q.id} className="mt-3 rounded-xl bg-slate-50 p-4 text-sm"><div className="font-bold">{q.full_name} · {q.phone}</div><p className="mt-2">{q.items.map(i=>i.name_fa).join('، ')}</p>{q.customer_note&&<p className="mt-1 text-slate-500">{q.customer_note}</p>}</article>)}{!quotes.length&&<p className="mt-2 text-sm text-slate-500">هنوز درخواستی ثبت نشده است.</p>}</details>
 </section>;
}
