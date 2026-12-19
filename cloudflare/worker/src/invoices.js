const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const clean=value=>String(value??"").trim();
const currencies=new Set(["IRR","USD","EUR"]);
const statuses=new Set(["unpaid","partial","paid","void"]);
function validDate(value,optional=false){
  if(optional&&!value)return null;
  const text=clean(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(text)&&!Number.isNaN(Date.parse(text+"T00:00:00Z"))?text:null;
}
async function listInvoices(env,user){
  const admin=Boolean(user.is_owner);
  const base="SELECT i.*,u.full_name AS account_name,u.email AS account_email,u.phone AS account_phone FROM invoices i LEFT JOIN users u ON u.id=i.customer_id";
  const rows=admin?await env.DB.prepare(base+" ORDER BY i.created_at DESC LIMIT 300").all():await env.DB.prepare(base+" WHERE i.customer_id=? ORDER BY i.created_at DESC LIMIT 100").bind(user.id).all();
  return (rows.results||[]).map(row=>({...row,items:JSON.parse(row.items_json||"[]")}));
}
async function createInvoice(request,env,user){
  if(!user.is_owner)return json({error:"forbidden"},403);
  let data;try{data=await request.json();}catch{return json({error:"invalid_json"},400);}
  const customerId=clean(data?.customerId);
  let customer=null;
  if(customerId){
    if(customerId.length>128)return json({error:"invalid_customer"},400);
    customer=await env.DB.prepare("SELECT id,full_name,email,phone FROM users WHERE id=? AND role='customer'").bind(customerId).first();
    if(!customer)return json({error:"customer_not_found"},404);
  }
  const recipientName=clean(data?.recipientName||customer?.full_name);
  const recipientPhone=clean(data?.recipientPhone||customer?.phone);
  const recipientEmail=clean(data?.recipientEmail||customer?.email);
  if(!recipientName||recipientName.length>180||recipientPhone.length>40||recipientEmail.length>180)return json({error:"invalid_customer_details"},400);
  if(!customerId&&!recipientPhone&&!recipientEmail)return json({error:"customer_contact_required"},400);
  const source=Array.isArray(data?.items)?data.items:[];
  if(source.length<1||source.length>100)return json({error:"invalid_items"},400);
  const items=[];
  for(const item of source){
    const description=clean(item?.description),unit=clean(item?.unit||"عدد"),quantity=Number(item?.quantity),unitPrice=Number(item?.unitPrice);
    if(!description||description.length>240||unit.length>30||!Number.isFinite(quantity)||quantity<=0||quantity>100000||!Number.isFinite(unitPrice)||unitPrice<0||unitPrice>1e12)return json({error:"invalid_items"},400);
    items.push({description,unit,quantity,unitPrice,lineTotal:Number((quantity*unitPrice).toFixed(2))});
  }
  const currency=clean(data?.currency||"IRR").toUpperCase();
  if(!currencies.has(currency))return json({error:"invalid_currency"},400);
  const subtotal=Number(items.reduce((sum,item)=>sum+item.lineTotal,0).toFixed(2));
  const discount=Number(data?.discountAmount||0),taxRate=Number(data?.taxRate||0);
  if(!Number.isFinite(discount)||discount<0||discount>subtotal||!Number.isFinite(taxRate)||taxRate<0||taxRate>100)return json({error:"invalid_totals"},400);
  const taxAmount=Number(((subtotal-discount)*taxRate/100).toFixed(2));
  const totalAmount=Number((subtotal-discount+taxAmount).toFixed(2));
  const issueDate=validDate(data?.issueDate)||new Date().toISOString().slice(0,10);
  const dueDate=validDate(data?.dueDate,true);
  if(data?.dueDate&&!dueDate)return json({error:"invalid_due_date"},400);
  const notes=clean(data?.notes),paymentMethod=clean(data?.paymentMethod);
  if(notes.length>3000||paymentMethod.length>80)return json({error:"invalid_input"},400);
  const id=crypto.randomUUID(),dateKey=issueDate.replace(/-/g,""),invoiceNumber="ILF-"+dateKey+"-"+crypto.randomUUID().slice(0,6).toUpperCase();
  await env.DB.prepare("INSERT INTO invoices(id,invoice_number,customer_id,customer_name,customer_phone,customer_email,items_json,subtotal,discount_amount,tax_rate,tax_amount,total_amount,amount_paid,currency,issue_date,due_date,payment_status,payment_method,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,?,'unpaid',?,?,?)")
    .bind(id,invoiceNumber,customer?.id||null,recipientName,recipientPhone,recipientEmail,JSON.stringify(items),subtotal,discount,taxRate,taxAmount,totalAmount,currency,issueDate,dueDate,paymentMethod,notes,user.id).run();
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,new_value) VALUES(?,?,?,?,?)").bind(user.id,"invoice",id,"issued",JSON.stringify({invoiceNumber,totalAmount,currency})).run().catch(()=>{});
  return json({ok:true,id,invoiceNumber,totalAmount,currency,paymentStatus:"unpaid"},201);
}
async function updateInvoicePayment(request,env,user,id){
  if(!user.is_owner)return json({error:"forbidden"},403);
  if(!/^[a-f0-9-]{16,64}$/i.test(id))return json({error:"invalid_input"},400);
  let data;try{data=await request.json();}catch{return json({error:"invalid_json"},400);}
  const invoice=await env.DB.prepare("SELECT total_amount,amount_paid,payment_status FROM invoices WHERE id=?").bind(id).first();
  if(!invoice)return json({error:"not_found"},404);
  const amountPaid=Number(data?.amountPaid);
  if(!Number.isFinite(amountPaid)||amountPaid<0||amountPaid>Number(invoice.total_amount)||data?.paymentStatus&&!statuses.has(data.paymentStatus))return json({error:"invalid_payment"},400);
  let status=amountPaid>=Number(invoice.total_amount)&&Number(invoice.total_amount)>0?"paid":amountPaid>0?"partial":"unpaid";
  if(data?.paymentStatus==="void"){if(amountPaid>0)return json({error:"paid_invoice_cannot_be_voided"},409);status="void";}
  if(data?.paymentStatus==="unpaid"&&amountPaid===0)status="unpaid";
  const method=clean(data?.paymentMethod).slice(0,80);
  await env.DB.prepare("UPDATE invoices SET amount_paid=?,payment_status=?,payment_method=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(amountPaid,status,method,id).run();
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,"invoice",id,"payment_updated",JSON.stringify({amountPaid:invoice.amount_paid,status:invoice.payment_status}),JSON.stringify({amountPaid,paymentStatus:status,paymentMethod:method})).run().catch(()=>{});
  return json({ok:true,id,amountPaid,paymentStatus:status});
}
export async function handleInvoiceRoutes(request,env,user,path){
  if(path==="/api/invoices"&&request.method==="GET")return json({invoices:await listInvoices(env,user)});
  if(path==="/api/admin/invoices"&&request.method==="POST")return createInvoice(request,env,user);
  const paymentMatch=path.match(/^\/api\/admin\/invoices\/([a-f0-9-]{16,64})\/payment$/i);
  if(paymentMatch&&request.method==="POST")return updateInvoicePayment(request,env,user,paymentMatch[1]);
  return null;
}
