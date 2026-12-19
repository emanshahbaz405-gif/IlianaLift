import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '@/i18n/useLanguage';
import type { ElevatorProject } from '@/lib/projects';
import {
  createAfterSalesService, createPriceInquiry, createQuotation, listAfterSalesServices, listEquipmentQuoteRequests,
  listOrders, listPriceInquiries, listQuotations, respondToQuotation, updateAfterSalesStatus,
  updateOrderStatus, updatePriceInquiryStatus, type AfterSalesService, type AfterSalesStatus,
  type CustomerOrder, type EquipmentQuoteRequest, type InquiryStatus, type OrderStatus, type PriceInquiry, type Quotation,
} from '@/lib/commercial';

interface Props { isAdmin: boolean; isCustomer: boolean; projects: ElevatorProject[] }
interface QuoteDraft { description: string; quantity: string; unitPrice: string; itemPrices: Record<string,string>; currency: string; validUntil: string; notes: string }
type EquipmentQuoteItem = { id:string; name_fa:string; quantity:number; brand?:string|null; model?:string|null };
const emptyQuote: QuoteDraft = { description: 'Elevator supply and installation', quantity: '1', unitPrice: '', itemPrices:{}, currency: 'IRR', validUntil: '', notes: '' };

export function CommercialDashboard({ isAdmin, isCustomer, projects }: Props) {
  const { lang, formatDate, formatNumber } = useLanguage();
  const fa = lang === 'fa';
  const [inquiries, setInquiries] = useState<PriceInquiry[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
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

  useEffect(() => {
    if (!serviceProject && projects[0]?.id) setServiceProject(projects[0].id);
  }, [projects, serviceProject]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([listPriceInquiries(), listQuotations(), listOrders(), listAfterSalesServices(), isCustomer ? listEquipmentQuoteRequests() : Promise.resolve([] as EquipmentQuoteRequest[])])
      .then(([nextInquiries, nextQuotes, nextOrders, nextServices, nextEquipmentRequests]) => {
        if (!active) return;
        setInquiries(nextInquiries);
        setQuotations(nextQuotes);
        setOrders(nextOrders);
        setServices(nextServices);
        setEquipmentRequests(nextEquipmentRequests);
        setError('');
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load commercial records'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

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
  const draftFor = (id: string) => quoteDrafts[id] || emptyQuote;
  const equipmentItemsFor = (inquiry:PriceInquiry):EquipmentQuoteItem[] => Array.isArray(inquiry.specs.equipmentItems) ? inquiry.specs.equipmentItems as EquipmentQuoteItem[] : [];
  const patchDraft = (id: string, patch: Partial<QuoteDraft>) => setQuoteDrafts((current) => ({ ...current, [id]: { ...draftFor(id), ...patch } }));
  const issueQuote = async (inquiry: PriceInquiry) => {
    const draft = draftFor(inquiry.id),equipmentItems=equipmentItemsFor(inquiry);
    const quoteItems=equipmentItems.length?equipmentItems.map(item=>({description:[item.name_fa,item.id,item.brand,item.model].filter(Boolean).join(' · '),quantity:item.quantity,unitPrice:Number(draft.itemPrices[item.id]??'')})):[{description:draft.description,quantity:Number(draft.quantity),unitPrice:Number(draft.unitPrice)}];
    if(quoteItems.some(item=>!Number.isFinite(item.unitPrice)||item.unitPrice<0))return;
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
          <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa ? 'استعلام‌های قیمت' : 'Price inquiries'}</h2></div>
          <div className="divide-y divide-slate-100">
            {inquiries.map((inquiry) => {
              const draft = draftFor(inquiry.id);
              return <div key={inquiry.id} className="space-y-4 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><div className="font-semibold text-primary-950">{inquiry.full_name || inquiry.email || inquiry.user_id}</div><div className="text-xs text-slate-500">{inquiry.category} · {formatDate(inquiry.created_at)}</div>{equipmentItemsFor(inquiry).length>0?<div className="mt-2 space-y-1 text-xs text-slate-600">{equipmentItemsFor(inquiry).map(item=><p key={item.id}>{item.name_fa} · {item.id} · تعداد {item.quantity}</p>)}</div>:<pre className="mt-2 whitespace-pre-wrap text-xs text-slate-500">{JSON.stringify(inquiry.specs,null,2)}</pre>}{inquiry.message && <p className="mt-2 text-sm text-slate-600">{inquiry.message}</p>}</div>
                  <select value={inquiry.status} disabled={busy === 'inquiry-status:'+inquiry.id} onChange={(e) => void runAction('inquiry-status:'+inquiry.id,()=>updatePriceInquiryStatus(inquiry.id,e.target.value as InquiryStatus))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="new">{inquiryStatusLabel('new')}</option><option value="quoted">{inquiryStatusLabel('quoted')}</option><option value="closed">{inquiryStatusLabel('closed')}</option>
                  </select>
                </div>
                <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {equipmentItemsFor(inquiry).length>0 ? <div className="space-y-3 sm:col-span-2 lg:col-span-3"><h4 className="font-bold text-sm">{fa?'اقلام درخواست‌شده و قیمت‌گذاری':'Requested parts and pricing'}</h4>{equipmentItemsFor(inquiry).map(item=><div key={item.id} className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_130px_1fr] sm:items-center"><div className="text-sm"><strong>{item.name_fa}</strong><p className="text-xs text-slate-500">شناسه: {item.id} · تعداد: {item.quantity}{item.brand?' · '+item.brand:''}{item.model?' · '+item.model:''}</p></div><label className="text-xs text-slate-500">{fa?'قیمت واحد':'Unit price'}<input aria-label={'قیمت واحد '+item.name_fa} type="number" min="0" step="1" value={draft.itemPrices[item.id]??''} onChange={e=>patchDraft(inquiry.id,{itemPrices:{...draft.itemPrices,[item.id]:e.target.value}})} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"/></label><div className="text-xs text-slate-500">{fa?'مبلغ ردیف':'Line total'}: {Number(draft.itemPrices[item.id]||0)*item.quantity? (Number(draft.itemPrices[item.id]||0)*item.quantity).toLocaleString(fa?'fa-IR':'en-US'):'—'}</div></div>)}</div> : <><input aria-label={fa?'شرح ردیف پیش‌فاکتور':'Quote item description'} value={draft.description} onChange={(e)=>patchDraft(inquiry.id,{description:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" /><input aria-label={fa?'تعداد':'Quantity'} type="number" min="0.01" step="0.01" value={draft.quantity} onChange={(e)=>patchDraft(inquiry.id,{quantity:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" /><input aria-label={fa?'قیمت واحد':'Unit price'} type="number" min="0" step="0.01" value={draft.unitPrice} onChange={(e)=>patchDraft(inquiry.id,{unitPrice:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" /></>}
                  <select value={draft.currency} onChange={(e)=>patchDraft(inquiry.id,{currency:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2 text-sm"><option value="IRR">IRR</option><option value="USD">USD</option><option value="EUR">EUR</option></select>
                  <input aria-label={fa?'اعتبار تا':'Valid until'} type="date" value={draft.validUntil} onChange={(e)=>patchDraft(inquiry.id,{validUntil:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  <input aria-label={fa?'یادداشت':'Notes'} value={draft.notes} onChange={(e)=>patchDraft(inquiry.id,{notes:e.target.value})} className="rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder={fa?'یادداشت پیش‌فاکتور':'Quote notes'} />
                  <div className="sm:col-span-2 lg:col-span-3"><button type="button" disabled={busy === 'quote:'+inquiry.id || (equipmentItemsFor(inquiry).length?equipmentItemsFor(inquiry).some(item=>draft.itemPrices[item.id]===undefined||draft.itemPrices[item.id]===''):!draft.unitPrice)} onClick={()=>void issueQuote(inquiry)} className="btn-primary disabled:opacity-60">{fa?'صدور پیش‌فاکتور':'Issue quotation'}</button></div>
                </div>
              </div>;
            })}
            {inquiries.length===0&&<p className="px-6 py-8 text-center text-sm text-slate-500">{fa?'استعلامی ثبت نشده است.':'No price inquiries.'}</p>}
          </div>
        </section>
      )}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-5"><h2 className="text-lg font-bold text-primary-950">{fa?'پیش‌فاکتورها':'Quotations'}</h2></div>
        <div className="divide-y divide-slate-100">
          {quotations.map((quote) => <div key={quote.id} className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div><div className="font-semibold text-primary-950">{quote.quote_number} · Rev {quote.revision}</div><div className="text-sm text-slate-600">{formatNumber(quote.total_amount)} {quote.currency} · {quote.status}</div>{quote.valid_until&&<div className="text-xs text-slate-500">{fa?'اعتبار تا':'Valid until'}: {formatDate(quote.valid_until)}</div>}{quote.items.map((item,i)=><div key={i} className="text-xs text-slate-500">{item.description} × {item.quantity}</div>)}</div>
            {isCustomer&&quote.status==='sent'&&<div className="flex gap-2"><button type="button" disabled={busy==='quote-response:'+quote.id} onClick={()=>void runAction('quote-response:'+quote.id,()=>respondToQuotation(quote.id,'accept'))} className="btn-primary">{fa?'پذیرش':'Accept'}</button><button type="button" disabled={busy==='quote-response:'+quote.id} onClick={()=>void runAction('quote-response:'+quote.id,()=>respondToQuotation(quote.id,'reject'))} className="btn-ghost">{fa?'رد':'Reject'}</button></div>}
          </div>)}
          {quotations.length===0&&<p className="px-6 py-8 text-center text-sm text-slate-500">{fa?'پیش‌فاکتوری وجود ندارد.':'No quotations yet.'}</p>}
        </div>
      </section>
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
