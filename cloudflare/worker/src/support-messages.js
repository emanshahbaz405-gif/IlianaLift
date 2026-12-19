import { normalizeEmail } from "./support-utils.js";
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const clean=value=>String(value??"").trim();
async function body(request){try{if(!(request.headers.get("content-type")||"").includes("application/json"))return null;return await request.json();}catch{return null;}}
function spamScore(message,ipCount=0){let score=0;const text=String(message||"");if((text.match(/https?:\/\//gi)||[]).length>=3)score+=35;if(/(casino|crypto giveaway|buy followers|seo backlinks)/i.test(text))score+=35;if(/(.)\1{11,}/.test(text))score+=20;if(ipCount>5)score+=25;return Math.min(100,score);}
async function emailReply(env,{to,subject,body,messageId}) {
  if(!EMAIL_RE.test(to)||!env.EMAIL||typeof env.EMAIL.send!=="function")return {status:"failed",error:"email_not_configured"};
  try {
    const result=await env.EMAIL.send({from:{email:"info@ilianalift.ir",name:"IlianaLift"},to,replyTo:"info@ilianalift.ir",subject:String(subject).replace(/[\r\n\x00-\x1f\x7f]/g," ").slice(0,180),text:body+"\n\nبرای مشاهده و ادامه مکاتبه وارد حساب خود در https://ilianalift.ir شوید.",html:"<div dir=\"rtl\" style=\"font-family:Arial,sans-serif;line-height:2;color:#092b46\"><h2>ایلیانا لیفت</h2><p>"+String(body).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+"</p><p><a href=\"https://ilianalift.ir/\">ورود به سایت</a></p></div>"});
    return {status:"sent",providerMessageId:result?.messageId||null};
  } catch(error) {
    const providerCode=String(error?.code||"");
    const errorCode=providerCode==="E_RECIPIENT_PLAN_RESTRICTED"?"recipient_plan_restricted":"provider_send_failed";
    console.error("support_email_failed",{messageId,name:String(error?.name||"Error"),code:providerCode||"unknown"});
    return {status:"failed",error:errorCode};
  }
}
async function recordEmail(env,messageId,to,result){
  await env.DB.prepare("INSERT INTO support_email_logs(id,message_id,recipient,status,provider_message_id,error_code) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),messageId,to,result.status,result.providerMessageId||null,result.error||null).run();
  await env.DB.prepare("UPDATE support_messages SET email_status=? WHERE id=?").bind(result.status,messageId).run();
}
async function addMessage(env,conversationId,userId,role,text,emailStatus="not_required"){
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO support_messages(id,conversation_id,sender_user_id,sender_role,body,email_status) VALUES(?,?,?,?,?,?)").bind(id,conversationId,userId,role,text,emailStatus).run();
  await env.DB.prepare("UPDATE support_conversations SET updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),status=? WHERE id=?").bind(role==="admin"?"waiting_customer":"waiting_admin",conversationId).run();
  return id;
}
async function ownedQuotations(env,userId,ids){
  if(!Array.isArray(ids)||ids.length>10||ids.some(id=>typeof id!=="string"||!/^[a-f0-9-]{16,64}$/i.test(id)))return null;
  if(!ids.length)return [];
  const unique=[...new Set(ids)];
  const placeholders=unique.map(()=>"?").join(",");
  const rows=await env.DB.prepare("SELECT id,quote_number,created_at,total_amount,currency,status FROM quotations WHERE customer_id=? AND id IN ("+placeholders+")").bind(userId,...unique).all();
  if((rows.results||[]).length!==unique.length)return null;
  return rows.results||[];
}
async function saveQuotationAttachments(env,messageId,quotes){
  if(!quotes.length)return;
  await env.DB.batch(quotes.map(quote=>env.DB.prepare("INSERT INTO support_message_attachments(id,message_id,attachment_type,quotation_id,reference_number,document_date,total_amount,currency,document_status) VALUES(?,?,'quotation',?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),messageId,quote.id,quote.quote_number,quote.created_at,quote.total_amount,quote.currency,quote.status)));
}
async function ownedQuoteRequests(env,userId,ids){
  if(!Array.isArray(ids)||ids.length>10||ids.some(id=>typeof id!=="string"||!/^[a-f0-9-]{16,64}$/i.test(id)))return null;
  if(!ids.length)return [];
  const unique=[...new Set(ids)],placeholders=unique.map(()=>"?").join(",");
  const rows=await env.DB.prepare("SELECT id,status,created_at,customer_note,items_json FROM equipment_quote_requests WHERE user_id=? AND id IN ("+placeholders+")").bind(userId,...unique).all();
  if((rows.results||[]).length!==unique.length)return null;
  return rows.results||[];
}
async function saveQuoteRequestAttachments(env,messageId,requests){
  if(!requests.length)return;
  await env.DB.batch(requests.map(request=>env.DB.prepare("INSERT INTO support_message_quote_request_attachments(id,message_id,quote_request_id,reference_number,document_date,request_status,customer_note,items_json) VALUES(?,?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),messageId,request.id,"REQ-"+request.id.slice(0,8).toUpperCase(),request.created_at,request.status,request.customer_note||"",request.items_json||"[]")));
}
async function ownedParts(env,items){
  if(!Array.isArray(items)||items.length>20||items.some(item=>!item||typeof item.id!=="string"||!/^[a-zA-Z0-9._-]{1,120}$/.test(item.id)||!Number.isInteger(Number(item.quantity))||Number(item.quantity)<1||Number(item.quantity)>999))return null;
  if(!items.length)return [];
  const unique=[...new Set(items.map(item=>item.id))];
  if(unique.length!==items.length)return null;
  const placeholders=unique.map(()=>"?").join(",");
  const rows=await env.DB.prepare("SELECT id,category,name_fa,name_en,detail_fa,detail_en,brand,model FROM equipment_prices WHERE active=1 AND id IN ("+placeholders+")").bind(...unique).all();
  if((rows.results||[]).length!==unique.length)return null;
  const byId=new Map(rows.results.map(row=>[row.id,row]));
  return items.map(item=>({...byId.get(item.id),quantity:Number(item.quantity)}));
}
async function savePartAttachments(env,messageId,parts){
  if(!parts.length)return;
  await env.DB.batch(parts.map(part=>env.DB.prepare("INSERT INTO support_message_part_attachments(id,message_id,part_id,part_name,category,brand,model,quantity,specifications_json) VALUES(?,?,?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),messageId,part.id,part.name_fa,part.category,part.brand||null,part.model||null,part.quantity,JSON.stringify({name_en:part.name_en,detail_fa:part.detail_fa,detail_en:part.detail_en}))));
}
async function conversationMessages(env,id,viewerId,canViewAll=false){
  const rows=await env.DB.prepare("SELECT id,conversation_id,sender_user_id,sender_role,body,email_status,created_at FROM support_messages WHERE conversation_id=? ORDER BY created_at ASC LIMIT 500").bind(id).all();
  const messages=rows.results||[];
  if(!messages.length)return messages;
  const placeholders=messages.map(()=>"?").join(",");
  const [attachments,requestRows,partRows]=await Promise.all([
    env.DB.prepare("SELECT a.id,a.message_id,a.attachment_type,a.quotation_id,a.reference_number,a.document_date,a.total_amount,a.currency,a.document_status FROM support_message_attachments a WHERE a.message_id IN ("+placeholders+") AND (?=1 OR a.quotation_id IN (SELECT q.id FROM quotations q WHERE q.customer_id=?)) ORDER BY a.document_date ASC").bind(...messages.map(m=>m.id),canViewAll?1:0,viewerId).all(),
    env.DB.prepare("SELECT id,message_id,quote_request_id,reference_number,document_date,request_status,customer_note,items_json FROM support_message_quote_request_attachments WHERE message_id IN ("+placeholders+") AND (?=1 OR quote_request_id IN (SELECT id FROM equipment_quote_requests WHERE user_id=?)) ORDER BY document_date ASC").bind(...messages.map(m=>m.id),canViewAll?1:0,viewerId).all(),
    env.DB.prepare("SELECT id,message_id,part_id,part_name,category,brand,model,quantity,specifications_json FROM support_message_part_attachments WHERE message_id IN ("+placeholders+") ORDER BY part_name ASC").bind(...messages.map(m=>m.id)).all()
  ]);
  const grouped=new Map(),requestsGrouped=new Map(),partsGrouped=new Map();
  for(const attachment of attachments.results||[]){
    const list=grouped.get(attachment.message_id)||[];
    list.push(attachment);grouped.set(attachment.message_id,list);
  }
  for(const request of requestRows.results||[]){
    const list=requestsGrouped.get(request.message_id)||[];
    list.push({...request,items:JSON.parse(request.items_json||"[]")});requestsGrouped.set(request.message_id,list);
  }
  for(const part of partRows.results||[]){
    const list=partsGrouped.get(part.message_id)||[];
    list.push({...part,specifications:JSON.parse(part.specifications_json||"{}")});partsGrouped.set(part.message_id,list);
  }
  return messages.map(message=>({...message,is_mine:message.sender_user_id===viewerId,attachments:grouped.get(message.id)||[],quoteRequestAttachments:requestsGrouped.get(message.id)||[],partAttachments:partsGrouped.get(message.id)||[]}));
}
async function userList(env,user){
  const rows=await env.DB.prepare("SELECT c.id,c.subject,c.category,c.priority,c.status,c.created_at,c.updated_at,(SELECT COUNT(*) FROM support_messages m WHERE m.conversation_id=c.id AND m.sender_role='admin') AS admin_replies,(SELECT body FROM support_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,(SELECT u.full_name FROM support_conversation_members peer JOIN users u ON u.id=peer.user_id WHERE peer.conversation_id=c.id AND peer.user_id<>? LIMIT 1) AS peer_name,(SELECT u.public_id FROM support_conversation_members peer JOIN users u ON u.id=peer.user_id WHERE peer.conversation_id=c.id AND peer.user_id<>? LIMIT 1) AS peer_public_id FROM support_conversations c JOIN support_conversation_members cm ON cm.conversation_id=c.id WHERE cm.user_id=? ORDER BY c.updated_at DESC LIMIT 100").bind(user.id,user.id,user.id).all();
  return json({conversations:rows.results||[]});
}
export async function handleSupportMessages(request,env,user,path){
  if(path==="/api/users/search"&&request.method==="GET"){
    const publicId=clean(new URL(request.url).searchParams.get("publicId")).toUpperCase();
    if(!/^IL-[A-F0-9]{12}$/.test(publicId))return json({error:"invalid_public_id"},400);
    const row=await env.DB.prepare("SELECT public_id,full_name,role FROM users WHERE public_id=? AND is_private=0 AND id<>? AND role IN ('customer','partner')").bind(publicId,user.id).first();
    return json({user:row?{public_id:row.public_id,full_name:row.full_name,role:row.role}:null});
  }
  if(path==="/api/account/privacy"&&request.method==="POST"){
    const data=await body(request);
    if(typeof data?.isPrivate!=="boolean")return json({error:"invalid_input"},400);
    await env.DB.prepare("UPDATE users SET is_private=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(data.isPrivate?1:0,user.id).run();
    return json({ok:true,is_private:data.isPrivate});
  }
  if(path==="/api/messages"&&request.method==="GET")return userList(env,user);
  if(path==="/api/messages"&&request.method==="POST"){
    const data=await body(request),subject=clean(data?.subject),message=clean(data?.message),category=clean(data?.category||"general");
    if(subject.length<3||subject.length>160||message.length<5||message.length>10000||!["general","sales","technical","service","billing","other"].includes(category))return json({error:"invalid_input"},400);
    const recipientPublicId=clean(data?.recipientPublicId).toUpperCase();
    let recipient=null;
    if(recipientPublicId){
      if(!/^IL-[A-F0-9]{12}$/.test(recipientPublicId))return json({error:"invalid_recipient"},400);
      recipient=await env.DB.prepare("SELECT id,role FROM users WHERE public_id=? AND is_private=0 AND id<>? AND role IN ('customer','partner')").bind(recipientPublicId,user.id).first();
      if(!recipient)return json({error:"recipient_not_found"},404);
    }
    const quotes=await ownedQuotations(env,user.id,data?.quotationIds||[]);
    const quoteRequests=await ownedQuoteRequests(env,user.id,data?.quoteRequestIds||[]);
    const parts=await ownedParts(env,data?.parts||[]);
    if(!quotes)return json({error:"invalid_quotation_attachment"},400);
    if(!quoteRequests)return json({error:"invalid_quote_request_attachment"},400);
    if(recipient&&quoteRequests.length)return json({error:"quote_request_attachment_requires_management_conversation"},400);
    if(recipient&&quotes.length)return json({error:"quotation_attachment_requires_management_conversation"},400);
    if(!parts)return json({error:"invalid_part_attachment"},400);
    const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM support_conversations WHERE user_id=? AND created_at>=datetime('now','-1 hour')").bind(user.id).first();
    if(Number(count?.n||0)>=5)return json({error:"rate_limited"},429);
    const id=crypto.randomUUID(),score=spamScore(message,Number(count?.n||0));
    const status=score>=70?"spam":"open";
    await env.DB.prepare("INSERT INTO support_conversations(id,user_id,subject,category,status,spam_score) VALUES(?,?,?,?,?,?)").bind(id,user.id,subject,category,status,score).run();
    const memberRole=user.role==="partner"?"partner":"customer";
    const memberStatements=[env.DB.prepare("INSERT INTO support_conversation_members(conversation_id,user_id,member_role) VALUES(?,?,?)").bind(id,user.id,memberRole)];
    if(recipient)memberStatements.push(env.DB.prepare("INSERT INTO support_conversation_members(conversation_id,user_id,member_role) VALUES(?,?,?)").bind(id,recipient.id,recipient.role==="partner"?"partner":"customer"));
    await env.DB.batch(memberStatements);
    const messageId=await addMessage(env,id,user.id,"customer",message);
    await saveQuotationAttachments(env,messageId,quotes);
    await saveQuoteRequestAttachments(env,messageId,quoteRequests);
    await savePartAttachments(env,messageId,parts);
    if(status==="spam")await env.DB.prepare("UPDATE support_conversations SET status='spam' WHERE id=?").bind(id).run();
    return json({ok:true,id,status},201);
  }
  const attachedQuotationMatch=path.match(new RegExp("^/api/messages/([a-f0-9-]{16,64})/quotations/([a-f0-9-]{16,64})$","i"));
  if(attachedQuotationMatch&&request.method==="GET"){
    const canViewAll=Boolean(user.is_owner||user.is_admin);
    const row=await env.DB.prepare("SELECT q.id,q.inquiry_id,q.customer_id,q.quote_number,q.revision,q.items_json,q.total_amount,q.currency,q.valid_until,q.notes,q.status,q.created_at,u.full_name AS customer_name,u.phone AS customer_phone,u.email AS customer_email FROM quotations q JOIN users u ON u.id=q.customer_id WHERE q.id=? AND (?=1 OR q.customer_id=?) AND EXISTS (SELECT 1 FROM support_message_attachments a JOIN support_messages m ON m.id=a.message_id WHERE m.conversation_id=? AND a.quotation_id=q.id) AND (?=1 OR EXISTS (SELECT 1 FROM support_conversation_members cm WHERE cm.conversation_id=? AND cm.user_id=?))")
      .bind(attachedQuotationMatch[2],canViewAll?1:0,user.id,attachedQuotationMatch[1],canViewAll?1:0,attachedQuotationMatch[1],user.id).first();
    if(!row)return json({error:"not_found"},404);
    return json({quotation:{...row,items:JSON.parse(row.items_json||"[]")}});
  }
  const userMatch=path.match(/^\/api\/messages\/([a-f0-9-]{16,64})$/i);
  if(userMatch&&request.method==="GET"){
    const row=await env.DB.prepare("SELECT c.id,c.user_id,c.subject,c.category,c.priority,c.status,c.created_at,c.updated_at,(SELECT COUNT(*) FROM support_conversation_members cm2 WHERE cm2.conversation_id=c.id) AS member_count FROM support_conversations c WHERE c.id=? AND EXISTS (SELECT 1 FROM support_conversation_members cm WHERE cm.conversation_id=c.id AND cm.user_id=?)").bind(userMatch[1],user.id).first();
    if(!row)return json({error:"not_found"},404);
    return json({conversation:row,messages:await conversationMessages(env,row.id,user.id,false)});
  }
  const userReply=path.match(/^\/api\/messages\/([a-f0-9-]{16,64})\/replies$/i);
  if(userReply&&request.method==="POST"){
    const row=await env.DB.prepare("SELECT c.id,(SELECT COUNT(*) FROM support_conversation_members cm2 WHERE cm2.conversation_id=c.id) AS member_count FROM support_conversations c WHERE c.id=? AND c.status!='spam' AND EXISTS (SELECT 1 FROM support_conversation_members cm WHERE cm.conversation_id=c.id AND cm.user_id=?)").bind(userReply[1],user.id).first();
    if(!row)return json({error:"not_found"},404);
    const data=await body(request),text=clean(data?.message);
    if(text.length<1||text.length>10000)return json({error:"invalid_input"},400);
    const quotes=await ownedQuotations(env,user.id,data?.quotationIds||[]);
    const quoteRequests=await ownedQuoteRequests(env,user.id,data?.quoteRequestIds||[]);
    const parts=await ownedParts(env,data?.parts||[]);
    if(!quotes)return json({error:"invalid_quotation_attachment"},400);
    if(!quoteRequests)return json({error:"invalid_quote_request_attachment"},400);
    if(Number(row.member_count||0)>1&&(quotes.length||quoteRequests.length))return json({error:"quotation_attachment_requires_management_conversation"},400);
    if(!parts)return json({error:"invalid_part_attachment"},400);
    const id=await addMessage(env,row.id,user.id,"customer",text);
    await saveQuotationAttachments(env,id,quotes);
    await saveQuoteRequestAttachments(env,id,quoteRequests);
    await savePartAttachments(env,id,parts);
    return json({ok:true,id},201);
  }
  if(path==="/api/admin/conversations"&&request.method==="POST"){
    if(!user.is_owner&&!user.is_admin)return json({error:"forbidden"},403);
    const data=await body(request);
    const customerId=clean(data?.customerId),subject=clean(data?.subject),text=clean(data?.message),category=clean(data?.category||"general");
    if(!/^[a-f0-9-]{16,64}$/i.test(customerId)||subject.length<3||subject.length>160||text.length<1||text.length>10000||!["general","sales","technical","service","billing","other"].includes(category))return json({error:"invalid_input"},400);
    const customer=await env.DB.prepare("SELECT id,email FROM users WHERE id=? AND role='customer'").bind(customerId).first();
    if(!customer)return json({error:"customer_not_found"},404);
    const id=crypto.randomUUID();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO support_conversations(id,user_id,subject,category,status,priority,spam_score) VALUES(?,?,?,?,?,?,0)").bind(id,customer.id,subject,category,"open","normal"),
      env.DB.prepare("INSERT INTO support_conversation_members(conversation_id,user_id,member_role) VALUES(?,?,?)").bind(id,customer.id,"customer")
    ]);
    const messageId=await addMessage(env,id,user.id,"admin",text,"pending");
    const recipient=normalizeEmail(customer.email);
    const result=EMAIL_RE.test(recipient)?await emailReply(env,{to:recipient,subject:"پیام ایلیانا لیفت: "+subject,body:text,messageId}):{status:"failed",error:recipient?"invalid_customer_email":"customer_email_missing"};
    await recordEmail(env,messageId,recipient,result);
    return json({ok:true,id,messageId,emailStatus:result.status,emailError:result.error||null},201);
  }
  if(path==="/api/admin/conversations"&&request.method==="GET"){
    if(!user.is_owner&&!user.is_admin)return json({error:"forbidden"},403);
    const status=new URL(request.url).searchParams.get("status");
    const allowed=["open","waiting_customer","waiting_admin","closed","spam"];
    if(status&&!allowed.includes(status))return json({error:"invalid_status"},400);
    const rows=status?await env.DB.prepare("SELECT c.id,c.user_id,c.subject,c.category,c.priority,c.status,c.spam_score,c.created_at,c.updated_at,u.full_name,u.email,u.phone,(SELECT body FROM support_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message FROM support_conversations c JOIN users u ON u.id=c.user_id WHERE c.status=? ORDER BY CASE c.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,c.updated_at DESC LIMIT 300").bind(status).all():await env.DB.prepare("SELECT c.id,c.user_id,c.subject,c.category,c.priority,c.status,c.spam_score,c.created_at,c.updated_at,u.full_name,u.email,u.phone,(SELECT body FROM support_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message FROM support_conversations c JOIN users u ON u.id=c.user_id ORDER BY CASE c.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,c.updated_at DESC LIMIT 300").all();
    return json({conversations:rows.results||[]});
  }
  const adminDetail=path.match(/^\/api\/admin\/conversations\/([a-f0-9-]{16,64})$/i);
  if(adminDetail&&request.method==="GET"){
    if(!user.is_owner&&!user.is_admin)return json({error:"forbidden"},403);
    const row=await env.DB.prepare("SELECT c.*,u.full_name,u.email,u.phone FROM support_conversations c JOIN users u ON u.id=c.user_id WHERE c.id=?").bind(adminDetail[1]).first();
    if(!row)return json({error:"not_found"},404);
    const messages=await conversationMessages(env,row.id,user.id,true);
    const logs=await env.DB.prepare("SELECT l.id,l.message_id,l.recipient,l.status,l.provider_message_id,l.error_code,l.attempt_count,l.attempted_at FROM support_email_logs l JOIN support_messages m ON m.id=l.message_id WHERE m.conversation_id=? ORDER BY l.attempted_at DESC LIMIT 100").bind(row.id).all();
    return json({conversation:row,messages,emailLogs:logs.results||[]});
  }
  const adminReply=path.match(/^\/api\/admin\/conversations\/([a-f0-9-]{16,64})\/replies$/i);
  if(adminReply&&request.method==="POST"){
    if(!user.is_owner&&!user.is_admin)return json({error:"forbidden"},403);
    const row=await env.DB.prepare("SELECT c.id,c.subject,u.email FROM support_conversations c JOIN users u ON u.id=c.user_id WHERE c.id=?").bind(adminReply[1]).first();
    if(!row)return json({error:"not_found"},404);
    const data=await body(request),text=clean(data?.message);
    if(text.length<1||text.length>10000)return json({error:"invalid_input"},400);
    const parts=await ownedParts(env,data?.parts||[]);
    if(!parts)return json({error:"invalid_part_attachment"},400);
    const id=await addMessage(env,row.id,user.id,"admin",text,"pending");
    await savePartAttachments(env,id,parts);
    const result=await emailReply(env,{to:normalizeEmail(row.email),subject:"پاسخ ایلیانا لیفت: "+row.subject,body:text,messageId:id});
    await recordEmail(env,id,normalizeEmail(row.email),result);
    return json({ok:true,id,emailStatus:result.status,emailError:result.error||null},201);
  }
  const adminUpdate=path.match(/^\/api\/admin\/conversations\/([a-f0-9-]{16,64})\/settings$/i);
  if(adminUpdate&&request.method==="POST"){
    if(!user.is_owner&&!user.is_admin)return json({error:"forbidden"},403);
    const data=await body(request),status=clean(data?.status),priority=clean(data?.priority),category=clean(data?.category);
    const allowedStatus=["open","waiting_customer","waiting_admin","closed","spam"],allowedPriority=["low","normal","high","urgent"],allowedCategory=["general","sales","technical","service","billing","other"];
    if((status&&!allowedStatus.includes(status))||(priority&&!allowedPriority.includes(priority))||(category&&!allowedCategory.includes(category)))return json({error:"invalid_input"},400);
    const row=await env.DB.prepare("SELECT id FROM support_conversations WHERE id=?").bind(adminUpdate[1]).first();
    if(!row)return json({error:"not_found"},404);
    await env.DB.prepare("UPDATE support_conversations SET status=COALESCE(NULLIF(?,''),status),priority=COALESCE(NULLIF(?,''),priority),category=COALESCE(NULLIF(?,''),category),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,priority,category,row.id).run();
    await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,new_value) VALUES(?,?,?,?,?)").bind(user.id,"support_conversation",row.id,"settings_updated",JSON.stringify({status,priority,category})).run().catch(()=>{});
    return json({ok:true});
  }
  return null;
}
