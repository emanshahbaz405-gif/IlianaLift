import type { Quotation } from '@/lib/commercial';

const LOGO_URL = 'https://ilianalift.ir/images/brand/official-logo.webp';
const COMPANY_NAME = 'شرکت آسان‌سازان آذر برزین';
const COMPANY_ADDRESS = 'تهران، شهرک اکباتان، میدان هگمتانه، خیابان هگمتانه، بلوک A2';
const COMPANY_PHONES = ['09126030734', '09193080834'];
const SITE_URL = 'https://ilianalift.ir';
const SITE_EMAIL = 'info@ilianalift.ir';

const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char] || char));
const amount = (value: number, fa: boolean) => new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US', {maximumFractionDigits:2}).format(Number(value || 0));
const dateLabel = (value: string | null | undefined, fa: boolean) => value ? new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en-GB', {dateStyle:'long'}).format(new Date(value)) : '—';
const filename = (quote: Quotation, ext: string) => 'IlianaLift-' + quote.quote_number.replace(/[^a-zA-Z0-9_-]/g,'-') + '-' + ext;

function buildQuotationHtml(quote: Quotation, fa: boolean): string {
  const lines = quote.items.map((item,index) => '<tr><td>'+(index+1)+'</td><td class="description">'+escapeHtml(item.description)+'</td><td>'+amount(item.quantity,fa)+'</td><td>'+amount(item.unitPrice,fa)+' '+escapeHtml(quote.currency)+'</td><td>'+amount(item.lineTotal,fa)+' '+escapeHtml(quote.currency)+'</td></tr>').join('');
  return '<!doctype html><html lang="'+(fa?'fa':'en')+'" dir="'+(fa?'rtl':'ltr')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+(fa?'پیش‌فاکتور ':'Quotation ')+escapeHtml(quote.quote_number)+'</title><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#eef2f4;color:#172d3a;font-family:Vazirmatn,Tahoma,Arial,sans-serif;line-height:1.9}.sheet{position:relative;isolation:isolate;max-width:900px;min-height:1120px;margin:24px auto;padding:42px 48px;background:#fff;box-shadow:0 12px 45px #102d3e18;overflow:hidden}.sheet:before{content:"";position:absolute;inset:0;z-index:-1;background:url("'+LOGO_URL+'") center 52%/360px auto no-repeat;opacity:.055;pointer-events:none}.sheet:after{content:"ILIANA LIFT";position:absolute;z-index:-1;top:44%;left:0;right:0;text-align:center;font-size:64px;font-weight:900;letter-spacing:8px;color:#0c3140;opacity:.035;transform:rotate(-28deg)}.topline{height:6px;background:linear-gradient(90deg,#0b2d40,#c7a46a);margin:-42px -48px 30px}.brand{display:flex;align-items:center;gap:18px;border-bottom:1px solid #dfe6e9;padding-bottom:22px}.brand img{width:88px;height:88px;object-fit:contain}.brand h1{margin:0;color:#092b46;font-size:26px}.brand p{margin:3px 0;color:#71808a;font-size:12px}.doc-title{margin:26px 0 16px;display:flex;justify-content:space-between;align-items:center}.doc-title h2{margin:0;color:#092b46;font-size:22px}.tag{border:1px solid #d8c49d;color:#80602e;border-radius:20px;padding:4px 14px;font-size:12px}.meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:20px}.meta div,.customer{border:1px solid #e2e8eb;border-radius:10px;padding:10px 14px;background:#ffffffd9}.meta small,.customer small{display:block;color:#71808a;font-size:10px}.meta strong,.customer strong{font-size:13px}.customer{margin-bottom:22px}.customer h3{margin:0 0 10px;color:#092b46;font-size:14px}.customer-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.items{width:100%;border-collapse:collapse;font-size:12px;background:#ffffffed}.items th{background:#102f40;color:white;padding:11px 9px;text-align:'+(fa?'right':'left')+'}.items td{border-bottom:1px solid #e5eaed;padding:10px 9px;text-align:'+(fa?'right':'left')+'}.items tr{break-inside:avoid}.items td,.items th{vertical-align:middle}.brand{break-inside:avoid}.doc-title,.meta,.customer,.total,.notes,.footer{break-inside:avoid}.items .description{white-space:pre-wrap;min-width:220px}.total{width:min(360px,100%);margin:18px 0 0 auto;border:1px solid #dce5e9;border-radius:10px;padding:14px;background:#f7f9fa}.total div{display:flex;justify-content:space-between;gap:12px}.total strong{font-size:18px;color:#092b46}.notes{margin-top:22px;padding:14px;border-right:3px solid #c5a36b;background:#faf9f6;white-space:pre-wrap;font-size:12px}.footer{margin-top:42px;padding-top:18px;border-top:2px solid #c9ab78;color:#566771;font-size:11px}.footer strong{color:#092b46}.footer-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.footer p{margin:3px 0}.signature{margin-top:24px;text-align:left;color:#667782;font-size:11px}@media print{@page{size:A4;margin:0}body{background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}.sheet{max-width:none;min-height:297mm;margin:0;padding:15mm 16mm;box-shadow:none}.topline{margin:-15mm -16mm 10mm}.sheet:before{background-size:320px auto}.items thead{display:table-header-group}.items tr,.customer,.meta,.total,.notes,.footer{break-inside:avoid}}@media(max-width:640px){.sheet{margin:0;padding:24px 18px}.topline{margin:-24px -18px 22px}.meta,.customer-grid,.footer-grid{grid-template-columns:1fr}.brand img{width:64px;height:64px}.doc-title{align-items:flex-start;flex-direction:column}}'+
  '</style></head><body><main class="sheet"><div class="topline"></div><header class="brand"><img src="'+LOGO_URL+'" alt="IlianaLift logo"><div><h1>Iliana Lift | ایلیانا لیفت</h1><p>'+escapeHtml(COMPANY_NAME)+'</p><p>'+(fa?'طراحی، تأمین، نصب و خدمات آسانسور و پله‌برقی':'Elevator & escalator design, supply, installation and service')+'</p><p>ilianalift.ir</p></div></header>'+
  '<div class="doc-title"><h2>'+(fa?'پیش‌فاکتور رسمی':'PROFORMA INVOICE')+'</h2><span class="tag">'+(fa?'نسخه ':'Revision ')+quote.revision+'</span></div>'+
  '<section class="meta"><div><small>'+(fa?'شماره پیش‌فاکتور':'Quotation number')+'</small><strong dir="ltr">'+escapeHtml(quote.quote_number)+'</strong></div><div><small>'+(fa?'تاریخ صدور':'Issue date')+'</small><strong>'+dateLabel(quote.created_at,fa)+'</strong></div><div><small>'+(fa?'اعتبار تا':'Valid until')+'</small><strong>'+dateLabel(quote.valid_until,fa)+'</strong></div><div><small>'+(fa?'واحد پول':'Currency')+'</small><strong>'+escapeHtml(quote.currency)+'</strong></div></section>'+
  '<section class="customer"><h3>'+(fa?'مشخصات متقاضی / خریدار':'Applicant / Customer details')+'</h3><div class="customer-grid"><div><small>'+(fa?'نام و نام خانوادگی':'Full name')+'</small><strong>'+escapeHtml(quote.customer_name||'—')+'</strong></div><div><small>'+(fa?'شماره تماس':'Phone')+'</small><strong dir="ltr">'+escapeHtml(quote.customer_phone||'—')+'</strong></div><div><small>'+(fa?'پست الکترونیکی':'Email')+'</small><strong>'+escapeHtml(quote.customer_email||'—')+'</strong></div></div></section>'+
  '<table class="items"><thead><tr><th>#</th><th>'+(fa?'شرح قطعه / کالا / خدمات':'Item / service description')+'</th><th>'+(fa?'تعداد':'Qty')+'</th><th>'+(fa?'قیمت واحد':'Unit price')+'</th><th>'+(fa?'مبلغ کل':'Line total')+'</th></tr></thead><tbody>'+lines+'</tbody></table>'+
  '<section class="total"><div><span>'+(fa?'جمع کل قابل پرداخت':'Grand total')+'</span><strong>'+amount(quote.total_amount,fa)+' '+escapeHtml(quote.currency)+'</strong></div></section>'+
  (quote.notes?'<section class="notes"><strong>'+(fa?'توضیحات و شرایط':'Notes & terms')+'</strong><div>'+escapeHtml(quote.notes)+'</div></section>':'')+
  '<footer class="footer"><div class="footer-grid"><div><strong>IlianaLift | ilianalift.ir</strong><p>'+escapeHtml(COMPANY_NAME)+'</p><p>'+escapeHtml(COMPANY_ADDRESS)+'</p></div><div><strong>'+(fa?'اطلاعات تماس':'Contact details')+'</strong><p dir="ltr">'+COMPANY_PHONES.join(' · ')+'</p><p>'+SITE_EMAIL+'</p><p>'+SITE_URL+'</p></div></div><p class="signature">'+(fa?'با احترام، مدیریت ایلیانا لیفت':'Sincerely, IlianaLift Management')+'</p></footer></main></body></html>';
}

function saveBlob(content: string, type: string, name: string) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const anchor=document.createElement('a'); anchor.href=url; anchor.download=name; anchor.style.display='none';
  document.body.appendChild(anchor); anchor.click(); anchor.remove(); window.setTimeout(()=>URL.revokeObjectURL(url),1500);
}
export function printQuotation(quote: Quotation, fa: boolean) {
  const popup=window.open('','_blank'); const html=buildQuotationHtml(quote,fa);
  if(!popup){saveBlob(html,'text/html;charset=utf-8',filename(quote,'print.html'));return;}
  popup.document.open(); popup.document.write(html); popup.document.close();
  popup.addEventListener('load',()=>popup.setTimeout(()=>{void Promise.all(Array.from(popup.document.images).map(image=>image.decode?.().catch(()=>undefined)));popup.print();},650),{once:true});
}
export function downloadQuotationHtml(quote: Quotation, fa: boolean) { saveBlob(buildQuotationHtml(quote,fa),'text/html;charset=utf-8',filename(quote,'document.html')); }
export function downloadQuotationCsv(quote: Quotation, fa: boolean) {
  const rows=[[fa?'شماره پیش‌فاکتور':'Quotation number',quote.quote_number],[fa?'نام متقاضی':'Applicant',quote.customer_name||''],[fa?'تلفن':'Phone',quote.customer_phone||''],[fa?'ایمیل':'Email',quote.customer_email||''],[fa?'تاریخ':'Date',quote.created_at],[],[fa?'شرح':'Description',fa?'تعداد':'Quantity',fa?'قیمت واحد':'Unit price',fa?'مبلغ ردیف':'Line total',fa?'ارز':'Currency'],...quote.items.map(item=>[item.description,item.quantity,item.unitPrice,item.lineTotal,quote.currency]),[],[fa?'جمع کل':'Grand total',quote.total_amount,quote.currency]];
  const csv='\uFEFF'+rows.map(row=>row.map(value=>'"'+String(value??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
  saveBlob(csv,'text/csv;charset=utf-8',filename(quote,'items.csv'));
}
export async function shareQuotation(quote: Quotation, fa: boolean) {
  const html=buildQuotationHtml(quote,fa); const file=new File([html],filename(quote,'document.html'),{type:'text/html'});
  const title=(fa?'پیش‌فاکتور ':'Quotation ')+quote.quote_number;
  const text=title+'\nIlianaLift · ilianalift.ir\n'+(quote.customer_name||'')+'\n'+amount(quote.total_amount,fa)+' '+quote.currency;
  if(navigator.share){if(navigator.canShare?.({files:[file]}))await navigator.share({title,text,files:[file]});else await navigator.share({title,text});}
  else downloadQuotationHtml(quote,fa);
}
