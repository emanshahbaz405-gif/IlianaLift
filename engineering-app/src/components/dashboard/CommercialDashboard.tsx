import { useEffect, useState, type FormEvent } from 'react';
import { Download, Eye, FileSpreadsheet, FileText, Plus, Share2, Trash2, X } from 'lucide-react';
import { InvoiceDashboard } from './InvoiceDashboard';
import { downloadQuotationXlsx, downloadQuotationHtml, printQuotation, shareQuotation } from '@/lib/quotationDocument';
import { useLanguage } from '@/i18n/useLanguage';
import type { ElevatorProject } from '@/lib/projects';
import {
  createAfterSalesService, createPriceInquiry, createQuotation, createStandaloneQuotation, listQuotationCustomers, listAfterSalesServices, listEquipmentQuoteRequests,
  listOrders, listPriceInquiries, listQuotations, respondToQuotation, updateAfterSalesStatus,
  updateOrderStatus, updatePriceInquiryStatus, type AfterSalesService, type AfterSalesStatus,
  type CustomerOrder, type EquipmentQuoteRequest, type QuotationCustomer, type InquiryStatus, type OrderStatus, type PriceInquiry, type Quotation,
} from '@/lib/commercial';

interface Props { isAdmin: boolean; isCustomer: boolean; projects: ElevatorProject[] }
interface QuoteLineDraft { key: string; description: string; quantity: string; unitPrice: string }
interface QuoteDraft { items: QuoteLineDraft[]; currency: string; validUntil: string; notes: string }
type EquipmentQuoteItem = { id:string; name_fa:string; name?:string; name_en?:string; quantity:number; brand?:string|null; model?:string|null; detail_fa?:string|null };
const emptyQuote: QuoteDraft = { items:[{key:'base',description:'Elevator supply and installation',quantity:'1',unitPrice:''}], currency:'IRR', validUntil:'', notes:'' };

export function CommercialDashboard({ isAdmin, isCustomer, projects }: Props) {
  const { lang, formatDate, formatNumber } = useLanguage();
  const fa = lang === 'fa';
  const [inquiries, setInquiries] = useState<PriceInquiry[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [services, setServices] = useState<AfterSalesService[]>([]);
  const [equipmentRequests,setEquipmentRequests]=useState<EquipmentQuoteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState('passenger');
  const [capacity, setCapacity] = useState('8');
  const [floors, setFloors] = useState('6');
  const [speed, setSpeed] = useState('1');
  const [travelHeight, setTravelHeight] = useState('18');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [serviceProject, setServiceProject] = useState(projects[0]?.id || '');
  const [serviceType, setServiceType] = useState('maintenance');
  const [serviceDescription, setServiceDescription] = useState('');
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, QuoteDraft>>({});
  const [quotationCustomers,setQuotationCustomers] = useState<QuotationCustomer[]>([]);
  const [standaloneCustomerId,setStandaloneCustomerId] = useState('');
  const [standaloneDraft,setStandaloneDraft] = useState<QuoteDraft>(()=>({...emptyQuote,items:[{key:'base',description:'',quantity:'1',unitPrice:''}]}));

  useEffect(() => {
    if (!serviceProject && projects[0]?.id) setServiceProject(projects[0].id);
  }, [projects, serviceProject]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const requests = [
      listPriceInquiries(),
      listQuotations(),
      listOrders(),
      listAfterSalesServices(),
      isCustomer ? listEquipmentQuoteRequests() : Promise.resolve([] as EquipmentQuoteRequest[]),
    ] as const;
    Promise.allSettled(requests)
      .then((results) => {
        if (!active) return;
        const failures: string[] = [];
        const [inquiryResult, quotationResult, orderResult, serviceResult, equipmentResult] = results;
        if (inquiryResult.status === 'fulfilled') setInquiries(inquiryResult.value);
        else failures.push(inquiryResult.reason instanceof Error ? inquiryResult.reason.message : 'Price inquiries could not be loaded');
        if (quotationResult.status === 'fulfilled') setQuotations(quotationResult.value);
        else failures.push(quotationResult.reason instanceof Error ? quotationResult.reason.message : 'Quotations could not be loaded');
        if (orderResult.status === 'fulfilled') setOrders(orderResult.value);
        else failures.push(orderResult.reason instanceof Error ? orderResult.reason.message : 'Orders could not be loaded');
        if (serviceResult.status === 'fulfilled') setServices(serviceResult.value);
        else failures.push(serviceResult.reason instanceof Error ? serviceResult.reason.message : 'After-sales records could not be loaded');
        if (equipmentResult.status === 'fulfilled') setEquipmentRequests(equipmentResult.value);
        else failures.push(equipmentResult.reason instanceof Error ? equipmentResult.reason.message : 'Equipment requests could not be loaded');
        setError(failures.join(' · '));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey, isCustomer]);

  useEffect(()=>{
    if(!isAdmin)return;
    let active=true;
    listQuotationCustomers().then(rows=>{if(active){setQuotationCustomers(rows);setStandaloneCustomerId(current=>current||rows[0]?.user_id||'');}}).catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'Unable to load customers');});
    return()=>{active=false;};
  },[isAdmin]);

  const reload = () => setReloadKey((value) => value + 1);
  const runAction = async (key: string, action: () => Promise<void>) => {
    setBusy(key); setError('');
    try { await action(); reload(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Operation failed'); }
    finally { setBusy(null); }
  };
  const submitInquiry = async (event: FormEvent) => {
    event.preventDefault();
    await runAction('inquiry', async () => {
      await createPriceInquiry({ category, specs: { capacity: Number(capacity), floors: Number(floors), speed: Number(speed), travelHeight: Number(travelHeight) }, message: inquiryMessage });
      setInquiryMessage('');
    });
  };
  const submitService = async (event: FormEvent) => {
    event.preventDefault();
    await runAction('service', async () => {
      await createAfterSalesService({ projectId: serviceProject, serviceType, description: serviceDescription });
      setServiceDescription('');
    });
  };
  const equipmentItemsFor = (inquiry:PriceInquiry):EquipmentQuoteItem[] => {
    const findItems = (value:unknown, depth=0):unknown[] => {
      if(depth>4||!value||typeof value!=='object')return [];
      if(Array.isArray(value))return value;
      const record=value as Record<string,unknown>;
      for(const key of ['equipmentItems','equipment_items','items']){
        const candidate=record[key];
        if(Array.isArray(candidate))return candidate;
        if(typeof candidate==='string'){try{const parsed=JSON.parse(candidate);if(Array.isArray(parsed))return parsed;}catch{/* ignore malformed legacy data */}}
      }
      for(const nested of Object.values(record)){const found=findItems(nested,depth+1);if(found.length)return found;}
      return [];
    };
    const raw=findItems(inquiry.specs);
    return raw.filter((item):item is EquipmentQuoteItem=>Boolean(item&&typeof item==='object'&&'id' in item)).map(item=>({
      ...item,
      id:String(item.id||''),
      name_fa:String(item.name_fa||item.name||item.name_en||item.id||'قطعه'),
      quantity:Math.max(1,Number(item.quantity)||1),
    }));
  };
  const inquirySpecDetails = (inquiry:PriceInquiry):Array<[string,string]> => {
    const specs=inquiry.specs&&typeof inquiry.specs==='object'?inquiry.specs as Record<string,unknown>:{};
    const labels:Record<string,string>={requestType:'نوع درخواست',capacity:'ظرفیت',floors:'تعداد توقف',speed:'سرعت',travelHeight:'ارتفاع مسیر'};
    return Object.entries(specs).filter(([key,value])=>!['equipmentItems','equipment_items','items'].includes(key)&&value!==null&&value!==undefined&&typeof value!=='object')
      .map(([key,value])=>[labels[key]||key,String(value)]);
  };
  const draftFor = (inquiry: PriceInquiry): QuoteDraft => quoteDrafts[inquiry.id] || {
    ...emptyQuote,
    items: equipmentItemsFor(inquiry).length
      ? equipmentItemsFor(inquiry).map(item=>({key:item.id,description:[item.name_fa,item.id,item.brand,item.model].filter(Boolean).join(' · '),quantity:String(item.quantity),unitPrice:''}))
      : [{key:'base',description:'Elevator supply and installation',quantity:'1',unitPrice:''}],
  };
  const patchDraft = (inquiry: PriceInquiry, patch: Partial<QuoteDraft>) => setQuoteDrafts(current => ({...current,[inquiry.id]:{...draftFor(inquiry),...patch}}));
  const patchQuoteLine = (inquiry: PriceInquiry, key: string, patch: Partial<QuoteLineDraft>) => {
    const draft=draftFor(inquiry);
    patchDraft(inquiry,{items:draft.items.map(item=>item.key===key?{...item,...patch}:item)});
  };
  const addQuoteLine = (inquiry: PriceInquiry) => {
    const draft=draftFor(inquiry);
    patchDraft(inquiry,{items:[...draft.items,{key:crypto.randomUUID(),description:'',quantity:'1',unitPrice:''}]});
  };
  const removeQuoteLine = (inquiry: PriceInquiry, key: string) => {
    const draft=draftFor(inquiry);
    if(draft.items.length>1)patchDraft(inquiry,{items:draft.items.filter(item=>item.key!==key)});
  };
  const quoteTotal = (draft: QuoteDraft) => draft.items.reduce((sum,item)=>sum+(Number(item.quantity)||0)*(Number(item.unitPrice)||0),0);
  const patchStandaloneDraft=(patch:Partial<QuoteDraft>)=>setStandaloneDraft(current=>({...current,...patch}));
  const patchStandaloneLine=(key:string,patch:Partial<QuoteLineDraft>)=>setStandaloneDraft(current=>({...current,items:current.items.map(item=>item.key===key?{...item,...patch}:item)}));
  const addStandaloneLine=()=>setStandaloneDraft(current=>({...current,items:[...current.items,{key:crypto.randomUUID(),description:'',quantity:'1',unitPrice:''}]}));
  const removeStandaloneLine=(key:string)=>setStandaloneDraft(current=>current.items.length>1?{...current,items:current.items.filter(item=>item.key!==key)}:current);
  const issueStandalone=async()=>{
    const items=standaloneDraft.items.map(item=>({description:item.description.trim(),quantity:Number(item.quantity),unitPrice:Number(item.unitPrice)}));
    if(!standaloneCustomerId||!items.length||items.some(item=>!item.description||item.description.length>200||!Number.isFinite(item.quantity)||item.quantity<=0||!Number.isFinite(item.unitPrice)||item.unitPrice<0))return;
    await runAction('standalone-quote',async()=>{
      await createStandaloneQuotation(standaloneCustomerId,{items,currency:standaloneDraft.currency,validUntil:standaloneDraft.validUntil||undefined,notes:standaloneDraft.notes});
      setStandaloneDraft({...emptyQuote,items:[{key:'base',description:'',quantity:'1',unitPrice:''}]});
    });
  };

  const issueQuote = async (inquiry: PriceInquiry) => {
    const draft=draftFor(inquiry);
    const quoteItems=draft.items.map(item=>({description:item.description.trim(),quantity:Number(item.quantity),unitPrice:Number(item.unitPrice)}));
    if(!quoteItems.length||quoteItems.some(item=>!item.description||item.description.length>200||!Number.isFinite(item.quantity)||item.quantity<=0||!Number.isFinite(item.unitPrice)||item.unitPrice<0))return;
    await runAction('quote:' + inquiry.id, () => createQuotation(inquiry.id, {
      items: quoteItems, currency: draft.currency, validUntil: draft.validUntil || undefined, notes: draft.notes,
    }));
  };
  const inquiryStatusLabel = (status: InquiryStatus) => (fa ? ({ new: 'جدید', quoted: 'قیمت‌گذاری شد', closed: 'بسته‌شده' } as const) : ({ new: 'New', quoted: 'Quoted', closed: 'Closed' } as const))[status];
  const orderStatusLabel = (status: OrderStatus) => (fa ? ({ pending: 'در انتظار', confirmed: 'تأییدشده', in_progress: 'در حال اجرا', completed: 'تکمیل‌شده', cancelled: 'لغوشده' } as const) : ({ pending: 'Pending', confirmed: 'Confirmed', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled' } as const))[status];
  const serviceStatusLabel = (status: AfterSalesStatus) => (fa ? ({ new: 'جدید', scheduled: 'زمان‌بندی‌شده', in_progress: 'در حال انجام', completed: 'تکمیل‌شده', closed: 'بسته‌شده' } as const) : ({ new: 'New', scheduled: 'Scheduled', in_progress: 'In progress', completed: 'Completed', closed: 'Closed' } as const))[status];
  const serviceTypeLabel = (value: string) => {
    const faLabels: Record<string, string> = { maintenance: 'نگهداری', repair: 'تعمیر', inspection: 'بازرسی', modernization: 'نوسازی', other: 'سایر' };
    const enLabels: Record<string, string> = { maintenance: 'Maintenance', repair: 'Repair', inspection: 'Inspection', modernization: 'Modernization', other: 'Other' };
    return (fa ? faLabels : enLabels)[value] || value;
  };

  return (
    <div className="space-y-8">
      {(isAdmin || isCustomer) && <InvoiceDashboard isAdmin={isAdmin} />}
      {error && <p role="alert" className="rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700">{error}</p>}
      {isCustomer && (
        <section className="card p-6">
          <h2 className="text-lg font-bold text-primary-950">{fa ? 'استعلام قیمت آسانسور' : 'Elevator price inquiry'}</h2>
          <p className="mt-1 text-sm text-slate-500">{fa ? 'مشخصات اولیه را وارد کنید تا درخواست شما برای بررسی ثبت شود.' : 'Enter the basic requirements to create a price inquiry.'}</p>
          <form onSubmit={submitInquiry} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm text-slate-600">{fa ? 'نوع سیستم' : 'System type'}
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2">
                <option value="passenger">{fa ? 'مسافربر' : 'Passenger'}</option><option value="freight">{fa ? 'باربر' : 'Freight'}</option><option value="hospital">{fa ? 'بیمارستانی' : 'Hospital'}</option><option value="home">{fa ? 'خانگی' : 'Home'}</option><option value="car_lift">{fa ? 'خودروبر' : 'Car lift'}</option><option value="industrial">{fa ? 'صنعتی' : 'Industrial'}</option><option value="escalator">{fa ? 'پله‌برقی' : 'Escalator'}</option>
              </select>
            </label>
            <label className="text-sm text-slate-600">{fa ? 'ظرفیت (نفر)' : 'Capacity (persons)'}<input type="number" min="1" max="100" required value={capacity} onChange={(e) => setCapacity(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
            <label className="text-sm text-slate-600">{fa ? 'تعداد توقف' : 'Floors'}<input type="number" min="1" max="100" required value={floors} onChange={(e) => setFloors(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
            <label className="text-sm text-slate-600">{fa ? 'سرعت (m/s)' : 'Speed (m/s)'}<input type="number" min="0.1" max="10" step="0.1" required value={speed} onChange={(e) => setSpeed(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
            <label className="text-sm text-slate-600">{fa ? 'ارتفاع مسیر (m)' : 'Travel height (m)'}<input type="number" min="1" max="500" step="0.1" required value={travelHeight} onChange={(e) => setTravelHeight(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
            <label className="text-sm text-slate-600 sm:col-span-2 lg:col-span-3">{fa ? 'توضیحات تکمیلی' : 'Additional details'}<textarea value={inquiryMessage} onChange={(e) => setInquiryMessage(e.target.value)} rows={3} maxLength={2000} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
            <div className="sm:col-span-2 lg:col-span-3"><button disabled={busy === 'inquiry'} className="btn-primary disabled:opacity-60" type="submit">{fa ? 'ثبت استعلام قیمت' : 'Submit price inquiry'}</button></div>
          </form>
        </section>
      )}
      {isCustomer && (
        <section className="card overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa?'درخواست‌های پیش‌فاکتور قطعات من':'My equipment quotation requests'}</h2><p className="mt-1 text-xs text-slate-500">{fa?'درخواست‌ها و وضعیت صدور پیش‌فاکتور را از اینجا پیگیری کنید.':'Track requests and quotation issuance here.'}</p></div>
          <div className="divide-y divide-slate-100">{equipmentRequests.map(request=><article key={request.id} className="space-y-2 px-6 py-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{request.quote_number?(fa?'پیش‌فاکتور ':'Quotation ')+request.quote_number:(fa?'درخواست ثبت‌شده':'Submitted request')}</strong><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{({new:fa?'جدید':'New',reviewing:fa?'در حال بررسی':'Reviewing',quoted:fa?'پیش‌فاکتور صادر شد':'Quoted',closed:fa?'بسته‌شده':'Closed'} as Record<string,string>)[request.status]||request.status}</span></div><p className="text-xs text-slate-500">{formatDate(request.created_at)}</p><div className="space-y-1 text-sm">{request.items.map(item=><p key={item.id}>{item.name_fa} · {item.id} × {item.quantity}</p>)}</div>{request.customer_note&&<p className="text-xs text-slate-500">{request.customer_note}</p>}{request.quote_number&&<p className="text-xs font-semibold text-emerald-700">{fa?'پیش‌فاکتور در بخش پیش‌فاکتورهای حساب شما نیز در دسترس است.':'The issued quotation is also available in your account quotations.'}</p>}</article>)}{equipmentRequests.length===0&&<p className="px-6 py-8 text-center text-sm text-slate-500">{fa?'هنوز درخواست قطعه‌ای ثبت نکرده‌اید.':'No equipment requests yet.'}</p>}</div>
        </section>
      )}
      {isCustomer && (
        <section className="card p-6">
          <h2 className="text-lg font-bold text-primary-950">{fa ? 'درخواست خدمات پس از فروش' : 'After-sales service request'}</h2>
          <form onSubmit={submitService} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-600">{fa ? 'پروژه' : 'Project'}
              <select required value={serviceProject} onChange={(e) => setServiceProject(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2">
                <option value="">{fa ? 'انتخاب پروژه' : 'Select project'}</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-600">{fa ? 'نوع خدمت' : 'Service type'}
              <select value={serviceType} onChange={(e) => setServiceType(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2">
                <option value="maintenance">{serviceTypeLabel('maintenance')}</option><option value="repair">{serviceTypeLabel('repair')}</option><option value="inspection">{serviceTypeLabel('inspection')}</option><option value="modernization">{serviceTypeLabel('modernization')}</option><option value="other">{serviceTypeLabel('other')}</option>
              </select>
            </label>
            <label className="text-sm text-slate-600 sm:col-span-2">{fa ? 'شرح مشکل یا درخواست' : 'Describe the issue or request'}<textarea required minLength={5} maxLength={3000} value={serviceDescription} onChange={(e) => setServiceDescription(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" /></label>
            <div className="sm:col-span-2"><button type="submit" disabled={busy === 'service' || projects.length === 0} className="btn-primary disabled:opacity-60">{fa ? 'ثبت درخواست خدمت' : 'Submit service request'}</button></div>
          </form>
          {projects.length === 0 && <p className="mt-3 text-sm text-slate-500">{fa ? 'برای ثبت درخواست خدمات، ابتدا یک پروژه ایجاد کنید.' : 'Create a project before requesting after-sales service.'}</p>}
        </section>
      )}
      {isAdmin && (
        <section className="card overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa?'صدور پیش‌فاکتور مستقل':'Create standalone quotation'}</h2><p className="mt-1 text-xs text-slate-500">{fa?'بدون نیاز به ثبت استعلام؛ مشتری را از حساب‌های ثبت‌شده انتخاب کنید.':'Issue directly for a registered customer without a prior inquiry.'}</p></div>
          <div className="space-y-4 p-6">
            <label className="block text-sm font-semibold text-slate-700">{fa?'انتخاب مشتری':'Select customer'}
              <select value={standaloneCustomerId} onChange={e=>setStandaloneCustomerId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2" disabled={!quotationCustomers.length}>
                <option value="">{fa?'انتخاب حساب مشتری':'Choose a customer account'}</option>
                {quotationCustomers.map(customer=><option key={customer.user_id} value={customer.user_id}>{customer.full_name||customer.email||customer.user_id}{customer.phone?' · '+customer.phone:''}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{fa?'اقلام پیش‌فاکتور':'Quotation items'}</strong><button type="button" onClick={addStandaloneLine} className="rounded-lg border border-primary-200 px-3 py-2 text-xs font-bold text-primary-800"><Plus className="inline h-4 w-4"/> {fa?'افزودن ردیف':'Add line'}</button></div>
            <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[700px] text-sm"><thead className="bg-[#102d3e] text-white"><tr><th className="p-3 text-start">#</th><th className="p-3 text-start">{fa?'شرح قطعه / خدمات':'Description'}</th><th className="p-3 text-start">{fa?'تعداد':'Qty'}</th><th className="p-3 text-start">{fa?'قیمت واحد':'Unit price'}</th><th className="p-3 text-start">{fa?'مبلغ ردیف':'Line total'}</th><th/></tr></thead><tbody className="divide-y">{standaloneDraft.items.map((item,index)=><tr key={item.key}><td className="p-2">{index+1}</td><td className="p-2"><input value={item.description} onChange={e=>patchStandaloneLine(item.key,{description:e.target.value})} maxLength={200} placeholder={fa?'نام قطعه یا خدمت':'Part or service'} className="w-full min-w-[220px] rounded-lg border p-2"/></td><td className="p-2"><input type="number" min="0.01" max="100000" step="0.01" value={item.quantity} onChange={e=>patchStandaloneLine(item.key,{quantity:e.target.value})} className="w-24 rounded-lg border p-2"/></td><td className="p-2"><input type="number" min="0" max="1000000000000" step="0.01" value={item.unitPrice} onChange={e=>patchStandaloneLine(item.key,{unitPrice:e.target.value})} className="w-36 rounded-lg border p-2"/></td><td className="p-2 font-semibold">{formatNumber((Number(item.quantity)||0)*(Number(item.unitPrice)||0))}</td><td className="p-2"><button type="button" disabled={standaloneDraft.items.length<=1} onClick={()=>removeStandaloneLine(item.key)} className="text-red-600 disabled:opacity-30"><Trash2 className="h-4 w-4"/></button></td></tr>)}</tbody></table></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-semibold">{fa?'واحد پول':'Currency'}<select value={standaloneDraft.currency} onChange={e=>patchStandaloneDraft({currency:e.target.value})} className="mt-1 w-full rounded-lg border p-2"><option value="IRR">IRR</option><option value="USD">USD</option><option value="EUR">EUR</option></select></label>
              <label className="text-xs font-semibold">{fa?'اعتبار تا':'Valid until'}<input type="date" value={standaloneDraft.validUntil} onChange={e=>patchStandaloneDraft({validUntil:e.target.value})} className="mt-1 w-full rounded-lg border p-2"/></label>
              <label className="text-xs font-semibold">{fa?'توضیحات و شرایط':'Notes and terms'}<textarea value={standaloneDraft.notes} onChange={e=>patchStandaloneDraft({notes:e.target.value})} maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border p-2"/></label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"><strong>{fa?'جمع کل:':'Grand total:'} {formatNumber(quoteTotal(standaloneDraft))} {standaloneDraft.currency}</strong><button type="button" disabled={!standaloneCustomerId||busy==='standalone-quote'||standaloneDraft.items.some(item=>!item.description.trim()||!item.quantity||!item.unitPrice||Number(item.quantity)<=0||Number(item.unitPrice)<0)} onClick={()=>void issueStandalone()} className="btn-primary disabled:opacity-50">{fa?'صدور پیش‌فاکتور مستقل':'Issue standalone quotation'}</button></div>
          </div>
        </section>
      )}
      {isAdmin && (
        <section className="card overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa ? 'صف درخواست‌های قیمت و پیش‌فاکتور' : 'Price inquiry & quotation queue'}</h2><p className="mt-1 text-xs leading-6 text-slate-500">{fa ? 'درخواست‌های ثبت‌شده از کاتالوگ قطعات و فرم استعلام در همین صف قرار می‌گیرند. قیمت‌گذاری، اصلاح اقلام و صدور پیش‌فاکتور فقط از این بخش انجام می‌شود؛ پیام‌ها برای مکاتبه و پاسخ‌گویی هستند.' : 'Catalogue quote requests and price inquiries are handled here. Edit line items and issue quotations from this queue; use Messages for conversation and replies.'}</p></div>
          <div className="divide-y divide-slate-100">
            {inquiries.map((inquiry) => {
              const draft = draftFor(inquiry);
              return <div key={inquiry.id} className="space-y-4 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><div className="font-semibold text-primary-950">{inquiry.full_name || inquiry.email || inquiry.user_id}</div><div className="text-xs text-slate-500">{inquiry.category} · {formatDate(inquiry.created_at)}</div>{equipmentItemsFor(inquiry).length>0&&<div className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">درخواست پیش‌فاکتور قطعات · REQ-{inquiry.id.slice(0,8).toUpperCase()}</div>}{equipmentItemsFor(inquiry).length>0?<div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="border-b bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">{fa?'اقلام درخواستی مشتری':'Requested equipment'}</div><div className="divide-y divide-slate-100">{equipmentItemsFor(inquiry).map((item,index)=><div key={`${item.id}-${index}`} className="grid grid-cols-[1fr_auto] gap-3 px-3 py-3 text-xs"><div className="min-w-0"><div className="font-semibold text-slate-800">{item.name_fa}</div><div className="mt-1 text-slate-500">{[item.id,item.brand,item.model].filter(Boolean).join(' · ')}</div>{item.detail_fa&&<p className="mt-1 leading-6 text-slate-500">{item.detail_fa}</p>}</div><div className="self-start rounded-lg bg-slate-100 px-2 py-1 font-bold text-slate-700">{fa?'تعداد':'Qty'}: {item.quantity}</div></div>)}</div></div>:<div className="mt-3 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-2">{inquirySpecDetails(inquiry).map(([label,value])=><div key={label} className="flex justify-between gap-3"><span className="text-slate-500">{label}</span><strong className="text-slate-800">{value}</strong></div>)}</div>}{inquiry.message && <p className="mt-2 text-sm text-slate-600">{inquiry.message}</p>}</div>
                  <select value={inquiry.status} disabled={busy === 'inquiry-status:'+inquiry.id} onChange={(e) => void runAction('inquiry-status:'+inquiry.id,()=>updatePriceInquiryStatus(inquiry.id,e.target.value as InquiryStatus))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="new">{inquiryStatusLabel('new')}</option><option value="quoted">{inquiryStatusLabel('quoted')}</option><option value="closed">{inquiryStatusLabel('closed')}</option>
                  </select>
                </div>
                <div className="space-y-4 rounded-xl bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="font-bold text-sm">{fa?'جدول قابل ویرایش پیش‌فاکتور':'Editable quotation lines'}</h4><p className="mt-1 text-xs text-slate-500">{fa?'اقلام درخواست‌شده را اصلاح کنید یا ردیف جدید برای قطعات و خدمات دیگر اضافه کنید.':'Edit requested items or add additional parts and services.'}</p></div><button type="button" onClick={()=>addQuoteLine(inquiry)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-primary-200 bg-white px-3 py-2 text-xs font-bold text-primary-800"><Plus className="h-4 w-4"/>{fa?'افزودن ردیف':'Add line'}</button></div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white"><table className="w-full min-w-[760px] text-sm">
                    <thead className="bg-[#102d3e] text-white"><tr><th className="px-3 py-3 text-start">#</th><th className="px-3 py-3 text-start">{fa?'شرح قطعه / خدمات':'Part / service description'}</th><th className="px-3 py-3 text-start">{fa?'تعداد':'Qty'}</th><th className="px-3 py-3 text-start">{fa?'قیمت واحد':'Unit price'}</th><th className="px-3 py-3 text-start">{fa?'مبلغ ردیف':'Line total'}</th><th className="px-3 py-3"></th></tr></thead>
                    <tbody className="divide-y divide-slate-100">{draft.items.map((item,index)=><tr key={item.key}>
                      <td className="px-3 py-2 text-xs text-slate-500">{formatNumber(index+1)}</td>
                      <td className="px-3 py-2"><input aria-label={fa?'شرح ردیف':'Line description'} required maxLength={200} value={item.description} onChange={e=>patchQuoteLine(inquiry,item.key,{description:e.target.value})} placeholder={fa?'نام قطعه یا خدمت':'Part or service name'} className="w-full min-w-[250px] rounded-lg border border-slate-200 px-3 py-2"/></td>
                      <td className="px-3 py-2"><input aria-label={fa?'تعداد':'Quantity'} type="number" min="0.01" max="100000" step="0.01" required value={item.quantity} onChange={e=>patchQuoteLine(inquiry,item.key,{quantity:e.target.value})} className="w-24 rounded-lg border border-slate-200 px-3 py-2"/></td>
                      <td className="px-3 py-2"><input aria-label={fa?'قیمت واحد':'Unit price'} type="number" min="0" max="1000000000000" step="0.01" required value={item.unitPrice} onChange={e=>patchQuoteLine(inquiry,item.key,{unitPrice:e.target.value})} className="w-36 rounded-lg border border-slate-200 px-3 py-2"/></td>
                      <td className="whitespace-nowrap px-3 py-2 font-semibold tabular-nums">{formatNumber((Number(item.quantity)||0)*(Number(item.unitPrice)||0))}</td>
                      <td className="px-3 py-2"><button type="button" title={fa?'حذف ردیف':'Remove line'} aria-label={fa?'حذف ردیف':'Remove line'} disabled={draft.items.length<=1} onClick={()=>removeQuoteLine(inquiry,item.key)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"><Trash2 className="h-4 w-4"/></button></td>
                    </tr>)}</tbody>
                    <tfoot className="bg-slate-50"><tr><td colSpan={4} className="px-3 py-3 text-end font-bold">{fa?'جمع کل':'Grand total'}</td><td className="px-3 py-3 font-black text-primary-950">{formatNumber(quoteTotal(draft))} {draft.currency}</td><td/></tr></tfoot>
                  </table></div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="text-xs font-semibold text-slate-600">{fa?'واحد پول':'Currency'}<select value={draft.currency} onChange={e=>patchDraft(inquiry,{currency:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"><option value="IRR">IRR</option><option value="USD">USD</option><option value="EUR">EUR</option></select></label>
                    <label className="text-xs font-semibold text-slate-600">{fa?'اعتبار تا':'Valid until'}<input type="date" value={draft.validUntil} onChange={e=>patchDraft(inquiry,{validUntil:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"/></label>
                    <label className="text-xs font-semibold text-slate-600">{fa?'توضیحات و شرایط':'Notes and terms'}<textarea maxLength={2000} value={draft.notes} onChange={e=>patchDraft(inquiry,{notes:e.target.value})} rows={2} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" placeholder={fa?'شرایط پرداخت، حمل، نصب و ...':'Payment, delivery, installation terms…'}/></label>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3"><span className="text-xs text-slate-500">{fa?'تعداد ردیف‌ها:':'Lines:'} {formatNumber(draft.items.length)}</span><button type="button" disabled={busy==='quote:'+inquiry.id||draft.items.some(item=>!item.description.trim()||!item.quantity||!item.unitPrice||Number(item.quantity)<=0||Number(item.unitPrice)<0)} onClick={()=>void issueQuote(inquiry)} className="btn-primary disabled:opacity-50">{fa?'صدور و ثبت پیش‌فاکتور':'Issue and save quotation'}</button></div>
                </div>
              </div>;
            })}
            {inquiries.length===0&&<p className="px-6 py-8 text-center text-sm text-slate-500">{fa?'استعلامی ثبت نشده است.':'No price inquiries.'}</p>}
          </div>
        </section>
      )}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa?'پیش‌فاکتورهای صادرشده':'Issued quotations'}</h2><p className="mt-1 text-xs text-slate-500">{fa?'نمایش، دانلود، چاپ و اشتراک‌گذاری نسخه رسمی پیش‌فاکتور.':'View, download, print and share the formal quotation document.'}</p></div>
        <div className="divide-y divide-slate-100">
          {quotations.map(quote=><article key={quote.id} className="space-y-3 px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><button type="button" onClick={()=>setSelectedQuotation(quote)} className="text-start font-bold text-primary-950 underline decoration-dotted underline-offset-4 hover:text-accent-700">{fa?'پیش‌فاکتور':'Quotation'} {quote.quote_number} · Rev {quote.revision}</button><div className="mt-1 text-sm text-slate-600">{quote.customer_name||quote.customer_email||quote.customer_id} · {formatNumber(quote.total_amount)} {quote.currency} · {quote.status}</div><div className="mt-1 text-xs text-slate-500">{fa?'تاریخ صدور':'Issued'}: {formatDate(quote.created_at)}{quote.valid_until?' · '+(fa?'اعتبار تا':'Valid until')+': '+formatDate(quote.valid_until):''}</div></div>
              {isCustomer&&quote.status==='sent'&&<div className="flex gap-2"><button type="button" disabled={busy==='quote-response:'+quote.id} onClick={()=>void runAction('quote-response:'+quote.id,()=>respondToQuotation(quote.id,'accept'))} className="btn-primary">{fa?'پذیرش':'Accept'}</button><button type="button" disabled={busy==='quote-response:'+quote.id} onClick={()=>void runAction('quote-response:'+quote.id,()=>respondToQuotation(quote.id,'reject'))} className="btn-ghost">{fa?'رد':'Reject'}</button></div>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={()=>printQuotation(quote,fa)} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#102d3e] px-3 py-2 text-xs font-bold text-white"><FileText className="h-4 w-4"/>{fa?'چاپ / ذخیره PDF':'Print / Save PDF'}</button>
              <button type="button" onClick={()=>downloadQuotationHtml(quote,fa)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"><Download className="h-4 w-4"/>HTML</button>
              <button type="button" onClick={()=>downloadQuotationXlsx(quote,fa)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"><FileSpreadsheet className="h-4 w-4"/>XLSX</button>
              <button type="button" onClick={()=>void shareQuotation(quote,fa)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"><Share2 className="h-4 w-4"/>{fa?'اشتراک‌گذاری':'Share'}</button>
            </div>
            <div className="grid gap-1 text-xs text-slate-500 sm:grid-cols-3"><span>{fa?'نام متقاضی:':'Applicant:'} {quote.customer_name||'—'}</span><span>{fa?'تلفن:':'Phone:'} {quote.customer_phone||'—'}</span><span>{fa?'ایمیل:':'Email:'} {quote.customer_email||'—'}</span></div>
            <div className="space-y-1 border-t border-slate-100 pt-2">{quote.items.map((item,i)=><div key={i} className="flex flex-wrap justify-between gap-2 text-xs text-slate-600"><span>{item.description} × {formatNumber(item.quantity)}</span><strong>{formatNumber(item.lineTotal)} {quote.currency}</strong></div>)}</div>
          </article>)}
          {quotations.length===0&&<p className="px-6 py-8 text-center text-sm text-slate-500">{fa?'پیش‌فاکتوری وجود ندارد.':'No quotations yet.'}</p>}
        </div>
      </section>
      {selectedQuotation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setSelectedQuotation(null);}}>
          <section role="dialog" aria-modal="true" aria-labelledby="quotation-detail-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-white px-5 py-4">
              <div><h2 id="quotation-detail-title" className="font-black text-primary-950">{fa?'جزئیات پیش‌فاکتور':'Quotation details'}</h2><p className="mt-1 text-xs text-slate-500" dir="ltr">{selectedQuotation.quote_number} · Rev {selectedQuotation.revision}</p></div>
              <button type="button" onClick={()=>setSelectedQuotation(null)} aria-label={fa?'بستن':'Close'} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100"><X className="h-5 w-5"/></button>
            </header>
            <div className="space-y-5 p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-500">{fa?'نام مشتری':'Customer'}</span><p className="mt-1 font-bold">{selectedQuotation.customer_name||selectedQuotation.customer_email||'—'}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-500">{fa?'وضعیت':'Status'}</span><p className="mt-1 font-bold">{selectedQuotation.status}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-500">{fa?'تاریخ صدور':'Issue date'}</span><p className="mt-1 font-bold">{formatDate(selectedQuotation.created_at)}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-500">{fa?'اعتبار تا':'Valid until'}</span><p className="mt-1 font-bold">{selectedQuotation.valid_until?formatDate(selectedQuotation.valid_until):'—'}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-500">{fa?'شماره تماس':'Phone'}</span><p className="mt-1 font-bold" dir="ltr">{selectedQuotation.customer_phone||'—'}</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-500">{fa?'ایمیل':'Email'}</span><p className="mt-1 break-all font-bold">{selectedQuotation.customer_email||'—'}</p></div>
              </div>
              <div className="overflow-x-auto rounded-xl border"><table className="w-full min-w-[560px] text-sm"><thead className="bg-[#102d3e] text-white"><tr><th className="p-3 text-start">#</th><th className="p-3 text-start">{fa?'شرح قطعه / خدمات':'Description'}</th><th className="p-3 text-end">{fa?'تعداد':'Qty'}</th><th className="p-3 text-end">{fa?'قیمت واحد':'Unit price'}</th><th className="p-3 text-end">{fa?'مبلغ':'Amount'}</th></tr></thead><tbody className="divide-y">{selectedQuotation.items.map((item,index)=><tr key={index}><td className="p-3">{formatNumber(index+1)}</td><td className="p-3">{item.description}</td><td className="p-3 text-end">{formatNumber(item.quantity)}</td><td className="p-3 text-end">{formatNumber(item.unitPrice)} {selectedQuotation.currency}</td><td className="p-3 text-end font-semibold">{formatNumber(item.lineTotal)} {selectedQuotation.currency}</td></tr>)}</tbody></table></div>
              <div className="rounded-xl bg-primary-50 p-4 text-end"><span className="text-sm text-slate-600">{fa?'مبلغ نهایی':'Grand total'}</span><p className="mt-1 text-xl font-black text-primary-950">{formatNumber(selectedQuotation.total_amount)} {selectedQuotation.currency}</p></div>
              {selectedQuotation.notes&&<div className="rounded-xl border p-4"><h3 className="text-sm font-bold">{fa?'توضیحات و شرایط':'Notes and terms'}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{selectedQuotation.notes}</p></div>}
              <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>printQuotation(selectedQuotation,fa)} className="btn-primary"><FileText className="mr-2 inline h-4 w-4"/>{fa?'چاپ / ذخیره PDF':'Print / Save PDF'}</button><button type="button" onClick={()=>downloadQuotationHtml(selectedQuotation,fa)} className="btn-ghost"><Download className="mr-2 inline h-4 w-4"/>HTML</button><button type="button" onClick={()=>void shareQuotation(selectedQuotation,fa)} className="btn-ghost"><Share2 className="mr-2 inline h-4 w-4"/>{fa?'اشتراک‌گذاری':'Share'}</button></div>
            </div>
          </section>
        </div>
      )}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa?'سفارش‌ها':'Orders'}</h2></div>
        <div className="divide-y divide-slate-100">
          {orders.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div><div className="font-semibold text-primary-950">{order.order_number}</div><div className="text-sm text-slate-600">{formatNumber(order.total_amount)} {order.currency}</div></div>
            {isAdmin?<select value={order.status} disabled={busy==='order:'+order.id} onChange={(e)=>void runAction('order:'+order.id,()=>updateOrderStatus(order.id,e.target.value as OrderStatus))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">{(['pending','confirmed','in_progress','completed','cancelled'] as OrderStatus[]).map(s=><option key={s} value={s}>{orderStatusLabel(s)}</option>)}</select>:<span className="text-sm text-slate-600">{orderStatusLabel(order.status)}</span>}
          </div>)}
          {orders.length===0&&<p className="px-6 py-8 text-center text-sm text-slate-500">{fa?'سفارشی ثبت نشده است.':'No orders yet.'}</p>}
        </div>
      </section>
      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa?'خدمات پس از فروش':'After-sales services'}</h2></div>
        <div className="divide-y divide-slate-100">
          {services.map((service) => <div key={service.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div><div className="font-semibold text-primary-950">{serviceTypeLabel(service.service_type)} · {service.full_name || service.project_id}</div><p className="mt-1 text-sm text-slate-600">{service.description}</p><div className="text-xs text-slate-500">{formatDate(service.created_at)}</div></div>
            {isAdmin?<select value={service.status} disabled={busy==='service-status:'+service.id} onChange={(e)=>void runAction('service-status:'+service.id,()=>updateAfterSalesStatus(service.id,e.target.value as AfterSalesStatus))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">{(['new','scheduled','in_progress','completed','closed'] as AfterSalesStatus[]).map(s=><option key={s} value={s}>{serviceStatusLabel(s)}</option>)}</select>:<span className="text-sm text-slate-600">{serviceStatusLabel(service.status)}</span>}
          </div>)}
          {services.length===0&&<p className="px-6 py-8 text-center text-sm text-slate-500">{fa?'درخواستی ثبت نشده است.':'No service requests yet.'}</p>}
        </div>
      </section>
      {loading&&<p className="text-sm text-slate-500">{fa?'در حال دریافت اطلاعات تجاری…':'Loading commercial records…'}</p>}
      {!isAdmin&&!isCustomer&&<p className="text-sm text-slate-500">{fa?'دسترسی همکاران به پروژه‌های تخصیص‌یافته در مرحله بعد تکمیل می‌شود.':'Partner project assignment and access will be completed in the next stage.'}</p>}
    </div>
  );
}