import { handleEngineeringProjectRoute } from "./engineering-project-store.js";
import { handleSupportMessages } from "./support-messages.js";
import { handleInvoiceRoutes } from "./invoices.js";
import { handlePricingAdminRoute, runPricingAgent } from "./pricing-agent.js";
import { previewSignupPage } from "./preview-signup-page.js";
import { previewLoginPage } from "./preview-login-page.js";
import { scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const scryptAsync = promisify(scryptCallback);
const SESSION_SECONDS = 60 * 60 * 24 * 14;
const PASSWORD_ITERATIONS = 100000;
const PASSWORD_KDF_ROUNDS = 6;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 5;
const SCRYPT_MAXMEM = 32 * 1024 * 1024;
const SCRYPT_PREFIX = "scrypt$16384$8$5$";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
async function notifyAdmin(env,{subject,lines}) {
  const recipient=normalizeEmail(env.ADMIN_NOTIFICATION_EMAIL);
  if(!EMAIL_RE.test(recipient)||!env.EMAIL||typeof env.EMAIL.send!=="function")return {sent:false,reason:"not_configured"};
  const content=(lines||[]).map(line=>String(line??"")).join("\n");
  const htmlLines=(lines||[]).map(line=>"<p style=\"margin:8px 0;line-height:1.8\">"+escapeHtml(line)+"</p>").join("");
  try {
    const result=await env.EMAIL.send({
      from:{email:"info@ilianalift.ir",name:"IlianaLift"},
      to:recipient,
      replyTo:"info@ilianalift.ir",
      subject:String(subject||"اعلان جدید ایلیانا لیفت").replace(/[\r\n\x00-\x1f\x7f]/g," ").slice(0,180),
      text:content+"\n\nپنل مدیریت: https://ilianalift.ir/admin-app.html",
      html:"<div dir=\"rtl\" style=\"font-family:Arial,sans-serif;color:#092b46;max-width:640px;margin:auto\"><h2>ایلیانا لیفت</h2>"+htmlLines+"<p><a href=\"https://ilianalift.ir/admin-app.html\">ورود به پنل مدیریت</a></p></div>"
    });
    const delivered=Array.isArray(result?.delivered)?result.delivered.includes(recipient):true;
    return {sent:delivered,messageId:result?.messageId||null};
  } catch(error) {
    console.error("admin_notification_failed",{name:String(error?.name||"Error"),subject:String(subject||"").slice(0,80)});
    return {sent:false,reason:"send_failed"};
  }
}
const CATEGORIES = new Set(["passenger","freight","hospital","home","car_lift","industrial","escalator"]);
const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
const enc = new TextEncoder();
const hex = bytes => [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,"0")).join("");
const fromHex = value => new Uint8Array((value.match(/.{2}/g)||[]).map(v=>parseInt(v,16)));
const digest = async value => hex(await crypto.subtle.digest("SHA-256", enc.encode(value)));
const randomHex = size => { const bytes=crypto.getRandomValues(new Uint8Array(size)); return hex(bytes); };
const publicIdFor = () => "IL-"+randomHex(6).toUpperCase();
const normalizeEmail = value => String(value||"").trim().toLowerCase();
const normalizePhone = value => {
  let phone=String(value||"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s()-]/g,"");
  phone=phone.replace(/^(?:\+98|0098|98)/,"0");
  if (/^9\d{9}$/.test(phone)) phone="0"+phone;
  return phone;
};
export async function passwordHash(password,salt) {
  const encodedSalt=String(salt);
  if (encodedSalt.startsWith(SCRYPT_PREFIX)) {
    const saltHex=encodedSalt.slice(SCRYPT_PREFIX.length);
    if (!/^[a-f0-9]{32}$/i.test(saltHex)) throw new Error("invalid_password_salt");
    const derived=await scryptAsync(String(password),fromHex(saltHex),32,{N:SCRYPT_N,r:SCRYPT_R,p:SCRYPT_P,maxmem:SCRYPT_MAXMEM});
    return derived.toString("hex");
  }
  if (!encodedSalt.startsWith("p2c6$")) throw new Error("password_reset_required");
  const baseSalt=fromHex(encodedSalt.slice(5));
  if (baseSalt.length!==16) throw new Error("invalid_password_salt");
  let material=enc.encode(password);
  for (let round=0; round<PASSWORD_KDF_ROUNDS; round++) {
    const key=await crypto.subtle.importKey("raw",material,"PBKDF2",false,["deriveBits"]);
    const roundSalt=new Uint8Array(baseSalt.length+1);
    roundSalt.set(baseSalt);
    roundSalt[baseSalt.length]=round;
    material=new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",salt:roundSalt,iterations:PASSWORD_ITERATIONS,hash:"SHA-256"},key,256));
  }
  return hex(material);
}
function cookie(token, maxAge=SESSION_SECONDS) {
  return `iliana_session=${token}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${maxAge}`;
}
function getCookie(request) {
  const raw=request.headers.get("Cookie")||"";
  const item=raw.split(";").map(v=>v.trim()).find(v=>v.startsWith("iliana_session="));
  return item ? item.slice("iliana_session=".length) : "";
}
function isTrustedPreviewOrigin(origin) {
  return /^https:\/\/[a-f0-9]+-ilianalift-site\.ilia-ghasemipor\.workers\.dev$/i.test(origin || "");
}
function corsHeaders(request, env) {
  const origin=request.headers.get("Origin");
  const allowed=new Set([env.APP_ORIGIN,"https://ilianalift.ir","https://www.ilianalift.ir","https://localhost","http://localhost:5173","http://127.0.0.1:5173"].filter(Boolean));
  const sameOrigin = origin === new URL(request.url).origin;
  if (origin && (sameOrigin || allowed.has(origin) || isTrustedPreviewOrigin(origin))) return {"access-control-allow-origin":origin,"access-control-allow-credentials":"true","vary":"Origin"};
  return {};
}
async function verifyTurnstile(request,env,token,expectedAction) {
  const secret=String(env.TURNSTILE_SECRET||"");
  const expectedHosts=new Set(String(env.TURNSTILE_HOSTNAMES||"").split(",").map(v=>v.trim().toLowerCase()).filter(Boolean));
  const origin=request.headers.get("Origin")||"";
  let originHost="";
  try { originHost=new URL(origin).hostname.toLowerCase(); } catch { return false; }
  if(!secret||!expectedHosts.size||!expectedHosts.has(originHost)||typeof token!=="string"||!token||token.length>2048) return false;
  const form=new URLSearchParams({secret,response:token});
  const ip=request.headers.get("CF-Connecting-IP");
  if(ip) form.set("remoteip",ip);
  try {
    const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:form,signal:AbortSignal.timeout(8000)});
    if(!response.ok) return false;
    const result=await response.json();
    return result?.success===true && result?.action===expectedAction && String(result?.hostname||"").toLowerCase()===originHost && expectedHosts.has(String(result.hostname||"").toLowerCase());
  } catch { return false; }
}
async function bodyJson(request) {
  const type=request.headers.get("content-type")||"";
  if (!type.includes("application/json")) return null;
  try { return await request.json(); } catch { return null; }
}
const MAX_PROJECT_BODY_BYTES = 64 * 1024;
async function readProjectBody(request) {
  const type=request.headers.get("content-type")||"";
  if (!type.includes("application/json")) return {error:"invalid_content_type"};
  const declared=Number(request.headers.get("content-length")||0);
  if (declared>MAX_PROJECT_BODY_BYTES) return {error:"payload_too_large"};
  const raw=await request.text();
  if (enc.encode(raw).byteLength>MAX_PROJECT_BODY_BYTES) return {error:"payload_too_large"};
  try { return {data:JSON.parse(raw)}; } catch { return {error:"invalid_json"}; }
}
export function validateProjectPayload(data) {
  if (!data || typeof data!=="object" || Array.isArray(data)) return null;
  const name=typeof data.name==="string" ? data.name.trim() : "";
  const schemaVersion=data.schemaVersion===undefined ? 1 : data.schemaVersion;
  if (!name || name.length>120 || !CATEGORIES.has(data.category) || schemaVersion!==1) return null;
  const specs=data.specs;
  if (!specs || typeof specs!=="object" || Array.isArray(specs)) return null;
  const entries=Object.entries(specs);
  if (entries.length>80) return null;
  for (const [key,value] of entries) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key)) return null;
    if (!(typeof value==="string" && value.length<=128) && !(typeof value==="number" && Number.isFinite(value))) return null;
  }
  return {name,category:data.category,specs,schemaVersion:1};
}
function projectRecord(row) {
  const specs=typeof row.specs==="string" ? JSON.parse(row.specs) : row.specs;
  const schemaVersion=Number(row.schema_version ?? 1);
  return {
    id:row.id,name:row.name,category:row.category,specs,user_id:row.user_id,
    created_at:row.created_at,updated_at:row.updated_at,
    schemaVersion,revision:Number(row.revision ?? 1),
    document:{
      schemaVersion,equipmentType:row.category==="escalator" ? "escalator" : "elevator",
      category:row.category,
      units:{length:"mm",mass:"kg",speed:"m/s",angle:"deg"},
      parameters:specs
    }
  };
}
async function rateLimit(env,key) {
  const now=Math.floor(Date.now()/1000);
  await env.DB.prepare("INSERT INTO auth_attempts (key,window_started_at,attempt_count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET attempt_count=CASE WHEN window_started_at < ? THEN 1 ELSE attempt_count+1 END, window_started_at=CASE WHEN window_started_at < ? THEN excluded.window_started_at ELSE window_started_at END").bind(key,now,now-900,now-900).run();
  const row=await env.DB.prepare("SELECT attempt_count FROM auth_attempts WHERE key=?").bind(key).first();
  return Number(row?.attempt_count||0)<=8;
}
async function currentUser(request,env) {
  const token=getCookie(request);
  if (!token) return null;
  const tokenHash=await digest(token);
  const row=await env.DB.prepare("SELECT u.id,u.email,u.full_name,u.phone,u.is_admin,u.role,u.public_id,u.is_private,s.expires_at,pa.status AS partner_status FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN partner_applications pa ON pa.user_id=u.id WHERE s.token_hash=?").bind(tokenHash).first();
  if (!row || Number(row.expires_at)<=Math.floor(Date.now()/1000)) {
    if (row) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(tokenHash).run();
    return null;
  }
  const role=row.role || (row.is_admin ? "admin" : "customer");
  if(role==="partner" && row.partner_status!=="approved") { await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(tokenHash).run(); return null; }
  return {id:row.id,email:row.email,full_name:row.full_name,phone:row.phone,role,public_id:row.public_id,is_private:Boolean(row.is_private),partner_status:role==="partner" ? (row.partner_status||"pending") : null,is_admin:Boolean(row.is_admin || role==="admin"),is_owner:Boolean(env.ADMIN_OWNER_USER_ID && row.id===String(env.ADMIN_OWNER_USER_ID) && role==="admin")};
}
async function createSession(env,userId) {
  const token=randomHex(32), tokenHash=await digest(token), expires=Math.floor(Date.now()/1000)+SESSION_SECONDS;
  await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(tokenHash,userId,expires).run();
  return token;
}

let googleJwksCache = null;
function namedCookie(request, name) {
  const raw=request.headers.get("Cookie")||"";
  const prefix=name+"=";
  const item=raw.split(";").map(v=>v.trim()).find(v=>v.startsWith(prefix));
  return item ? item.slice(prefix.length) : "";
}
function googleStateCookie(value,maxAge=600) {
  return "iliana_google_state="+value+"; Path=/api/auth/google; HttpOnly; Secure; SameSite=Lax; Max-Age="+maxAge;
}
function base64UrlBytes(value) {
  const normalized=String(value).replace(/-/g,"+").replace(/_/g,"/");
  const padded=normalized+"=".repeat((4-normalized.length%4)%4);
  const raw=atob(padded);
  return Uint8Array.from(raw,char=>char.charCodeAt(0));
}
async function googleJwks() {
  if(googleJwksCache && googleJwksCache.expiresAt>Date.now())return googleJwksCache.keys;
  const response=await fetch("https://www.googleapis.com/oauth2/v3/certs",{headers:{accept:"application/json"}});
  if(!response.ok)throw new Error("google_keys_unavailable");
  const data=await response.json();
  const cacheControl=response.headers.get("cache-control")||"";
  const maxAge=Number((cacheControl.match(/max-age=(\d+)/i)||[])[1]||3600);
  googleJwksCache={keys:Array.isArray(data.keys)?data.keys:[],expiresAt:Date.now()+Math.min(Math.max(maxAge,60),86400)*1000};
  return googleJwksCache.keys;
}
async function verifyGoogleIdToken(token,expectedNonce,clientId) {
  if(typeof token!=="string"||token.length>12000)throw new Error("invalid_google_token");
  const parts=token.split(".");
  if(parts.length!==3)throw new Error("invalid_google_token");
  let header,claims;
  try {
    header=JSON.parse(new TextDecoder().decode(base64UrlBytes(parts[0])));
    claims=JSON.parse(new TextDecoder().decode(base64UrlBytes(parts[1])));
  } catch { throw new Error("invalid_google_token"); }
  if(header.alg!=="RS256"||typeof header.kid!=="string")throw new Error("invalid_google_token");
  const key=(await googleJwks()).find(item=>item.kid===header.kid&&item.kty==="RSA"&&item.use==="sig");
  if(!key)throw new Error("invalid_google_token");
  const publicKey=await crypto.subtle.importKey("jwk",key,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  const signatureValid=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",publicKey,base64UrlBytes(parts[2]),enc.encode(parts[0]+"."+parts[1]));
  const now=Math.floor(Date.now()/1000);
  const audience=Array.isArray(claims.aud)?claims.aud:[claims.aud];
  if(!signatureValid||!["accounts.google.com","https://accounts.google.com"].includes(claims.iss)||!audience.includes(clientId)||(audience.length>1&&claims.azp!==clientId)||!Number.isFinite(Number(claims.exp))||Number(claims.exp)<=now||!Number.isFinite(Number(claims.iat))||Number(claims.iat)>now+60||claims.nonce!==expectedNonce||claims.email_verified!==true||!EMAIL_RE.test(normalizeEmail(claims.email))||typeof claims.sub!=="string"||claims.sub.length<5)throw new Error("invalid_google_token");
  return {...claims,email:normalizeEmail(claims.email)};
}
function googleErrorPage(code) {
  const messages={
    configuration_missing:"تنظیمات ورود با گوگل هنوز کامل نشده است.",
    oauth_state_invalid:"درخواست ورود منقضی یا نامعتبر است. دوباره تلاش کنید.",
    oauth_rate_limited:"تعداد تلاش‌های ورود زیاد است. ۱۵ دقیقه صبر کنید و دوباره تلاش کنید.",
    token_exchange_failed:"ارتباط با سرویس ورود گوگل برقرار نشد. دوباره تلاش کنید.",
    invalid_google_token:"اعتبارسنجی هویت گوگل موفق نبود. دوباره تلاش کنید.",
    google_email_unverified:"ایمیل حساب گوگل تأییدشده نیست.",
    google_account_already_linked:"این حساب گوگل قبلاً به حساب دیگری متصل شده است.",
    account_link_required:"این ایمیل قبلاً در ایلیانا لیفت حساب دارد. ابتدا با روش قبلی وارد شوید و سپس از گزینه اتصال حساب گوگل استفاده کنید.",
    account_link_mismatch:"برای اتصال گوگل باید ایمیل حساب گوگل و حساب فعلی یکسان باشد.",
    account_creation_failed:"ساخت حساب انجام نشد. لطفاً کمی بعد دوباره تلاش کنید.",
    partner_pending:"حساب همکار هنوز تأیید مدیر را دریافت نکرده است."
  };
  const message=messages[code]||"ورود با گوگل انجام نشد. دوباره تلاش کنید.";
  const html="<!doctype html><html lang=\"fa\" dir=\"rtl\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>ورود با گوگل | ایلیانا لیفت</title><body style=\"font-family:Tahoma,Arial,sans-serif;background:#f1f5f9;padding:24px;color:#0f172a\"><main style=\"max-width:480px;margin:8vh auto;background:white;padding:28px;border-radius:16px\"><h2>ورود با گوگل</h2><p style=\"line-height:2\">"+escapeHtml(message)+"</p><a href=\"https://ilianalift.ir/\" style=\"display:inline-block;margin-top:12px;background:#122f40;color:white;padding:12px 18px;border-radius:8px;text-decoration:none\">بازگشت به ایلیانا لیفت</a></main></body></html>";
  return new Response(html,{status:code==="account_link_required"||code==="google_account_already_linked"?409:400,headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-robots-tag":"noindex, nofollow","set-cookie":googleStateCookie("",0)}});
}
async function startGoogleAuth(request,env) {
  const clientId=String(env.GOOGLE_CLIENT_ID||"");
  const redirectUri=String(env.GOOGLE_REDIRECT_URI||"https://api.ilianalift.ir/api/auth/google/callback");
  if(!clientId||!env.GOOGLE_CLIENT_SECRET)return googleErrorPage("configuration_missing");
  const url=new URL(request.url);
  const linking=url.searchParams.get("link")==="1";
  const sessionToken=getCookie(request);
  const user=sessionToken?await currentUser(request,env):null;
  if(linking&&!user)return googleErrorPage("oauth_state_invalid");
  const ip=request.headers.get("CF-Connecting-IP")||"unknown";
  if(!await rateLimit(env,"google-oauth-start:"+await digest(ip)))return googleErrorPage("oauth_rate_limited");
  const requestedNext=String(url.searchParams.get("next")||"/account");
  const allowedNext=new Set(["/","/account","/admin-app.html","/services","/about","/contact","/products"]);
  const returnPath=allowedNext.has(requestedNext)?requestedNext:"/account";
  const nativeReturn=url.searchParams.get("native")==="1";
  // Carry the constrained return path and native-app flag inside the opaque one-time state; D1 stores only its hash.
  const state=randomHex(32)+"."+encodeURIComponent(returnPath)+"~"+(nativeReturn?"n":"w"),nonce=randomHex(32),now=Math.floor(Date.now()/1000);
  await env.DB.prepare("DELETE FROM google_oauth_states WHERE expires_at<=?").bind(now).run();
  await env.DB.prepare("INSERT INTO google_oauth_states(state_hash,nonce,session_token_hash,user_id,expires_at) VALUES(?,?,?,?,?)")
    .bind(await digest(state),nonce,linking&&sessionToken?await digest(sessionToken):null,linking?user?.id||null:null,now+600).run();
  const authorization=new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorization.searchParams.set("client_id",clientId);
  authorization.searchParams.set("redirect_uri",redirectUri);
  authorization.searchParams.set("response_type","code");
  authorization.searchParams.set("scope","openid email profile");
  authorization.searchParams.set("state",state);
  authorization.searchParams.set("nonce",nonce);
  authorization.searchParams.set("prompt","select_account");
  return new Response(null,{status:302,headers:{location:authorization.toString(),"cache-control":"no-store","set-cookie":googleStateCookie(state)}});
}
async function finishGoogleAuth(request,env) {
  const url=new URL(request.url);
  const state=url.searchParams.get("state")||"";
  // The random, one-time state is validated against its hashed D1 record below.
  // Do not require a browser cookie: Android WebViews and external OAuth browsers may not share cookies.
  const now=Math.floor(Date.now()/1000);
  const stateRow=await env.DB.prepare("DELETE FROM google_oauth_states WHERE state_hash=? AND expires_at>? RETURNING nonce,session_token_hash,user_id")
    .bind(await digest(state),now).first();
  if(!stateRow)return googleErrorPage("oauth_state_invalid");
  if(url.searchParams.get("error"))return googleErrorPage("oauth_state_invalid");
  const currentToken=getCookie(request);
  if(stateRow.session_token_hash && (!currentToken||await digest(currentToken)!==stateRow.session_token_hash))return googleErrorPage("oauth_state_invalid");
  const clientId=String(env.GOOGLE_CLIENT_ID||"");
  const clientSecret=String(env.GOOGLE_CLIENT_SECRET||"");
  const redirectUri=String(env.GOOGLE_REDIRECT_URI||"https://api.ilianalift.ir/api/auth/google/callback");
  if(!clientId||!clientSecret)return googleErrorPage("configuration_missing");
  const code=url.searchParams.get("code")||"";
  if(!code||code.length>4096)return googleErrorPage("token_exchange_failed");
  let tokenData;
  try {
    const form=new URLSearchParams({code,client_id:clientId,client_secret:clientSecret,redirect_uri:redirectUri,grant_type:"authorization_code"});
    const response=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:form.toString()});
    if(!response.ok)return googleErrorPage("token_exchange_failed");
    tokenData=await response.json();
  } catch { return googleErrorPage("token_exchange_failed"); }
  let claims;
  try { claims=await verifyGoogleIdToken(tokenData.id_token,stateRow.nonce,clientId); }
  catch { return googleErrorPage("invalid_google_token"); }
  let user=await env.DB.prepare("SELECT u.id,u.email,u.full_name,u.phone,u.is_admin,u.role,u.google_sub,pa.status AS partner_status FROM users u LEFT JOIN partner_applications pa ON pa.user_id=u.id WHERE u.google_sub=?").bind(claims.sub).first();
  if(user) {
    if(stateRow.user_id&&user.id!==stateRow.user_id)return googleErrorPage("google_account_already_linked");
    if(user.email!==claims.email) {
      const collision=await env.DB.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE AND id<>?").bind(claims.email,user.id).first();
      if(collision)return googleErrorPage("google_account_already_linked");
    }
  } else if(stateRow.user_id) {
    user=await env.DB.prepare("SELECT u.id,u.email,u.full_name,u.phone,u.is_admin,u.role,u.google_sub,pa.status AS partner_status FROM users u LEFT JOIN partner_applications pa ON pa.user_id=u.id WHERE u.id=?").bind(stateRow.user_id).first();
    if(!user||user.email!==claims.email)return googleErrorPage("account_link_mismatch");
    if(user.google_sub&&user.google_sub!==claims.sub)return googleErrorPage("google_account_already_linked");
    const attached=await env.DB.prepare("SELECT id FROM users WHERE google_sub=? AND id<>?").bind(claims.sub,user.id).first();
    if(attached)return googleErrorPage("google_account_already_linked");
    await env.DB.prepare("UPDATE users SET google_sub=?,email_verified=1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND (google_sub IS NULL OR google_sub=?)").bind(claims.sub,user.id,claims.sub).run();
  } else {
    user=await env.DB.prepare("SELECT u.id,u.email,u.full_name,u.phone,u.is_admin,u.role,u.google_sub,pa.status AS partner_status FROM users u LEFT JOIN partner_applications pa ON pa.user_id=u.id WHERE u.email=? COLLATE NOCASE").bind(claims.email).first();
    if(user) {
      const authoritative=claims.email.endsWith("@gmail.com")||Boolean(claims.hd);
      if(!authoritative)return googleErrorPage("account_link_required");
      if(user.google_sub&&user.google_sub!==claims.sub)return googleErrorPage("google_account_already_linked");
      const attached=await env.DB.prepare("SELECT id FROM users WHERE google_sub=? AND id<>?").bind(claims.sub,user.id).first();
      if(attached)return googleErrorPage("google_account_already_linked");
      await env.DB.prepare("UPDATE users SET google_sub=?,email_verified=1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND (google_sub IS NULL OR google_sub=?)").bind(claims.sub,user.id,claims.sub).run();
    } else {
      const id=crypto.randomUUID(),salt=SCRYPT_PREFIX+randomHex(16),randomPassword=randomHex(32);
      const fullName=String(claims.name||claims.given_name||claims.email.split("@")[0]||"Google User").trim().slice(0,120);
      let passwordHashValue;
      try { passwordHashValue=await passwordHash(randomPassword,salt); }
      catch { return googleErrorPage("account_creation_failed"); }
      try {
        await env.DB.prepare("INSERT INTO users(id,email,password_hash,password_salt,full_name,phone,is_admin,google_sub,email_verified,public_id) VALUES(?,?,?,?,?,'',0,?,1,?)")
          .bind(id,claims.email,passwordHashValue,salt,fullName.length>=2?fullName:"Google User",claims.sub,publicIdFor()).run();
      } catch {
        return googleErrorPage("account_creation_failed");
      }
      user={id,email:claims.email,full_name:fullName,phone:"",is_admin:0,role:"customer",google_sub:claims.sub,partner_status:null};
    }
  }
  const role=user.role||(user.is_admin?"admin":"customer");
  if(role==="partner"&&user.partner_status!=="approved")return googleErrorPage("partner_pending");
  // Route the owner to management; customers return to their account page.
  let returnPath="/account";
  let nativeReturn=false;
  try {
    const payload=state.slice(state.indexOf(".")+1);
    const marker=payload.lastIndexOf("~");
    const encoded=marker>=0?payload.slice(0,marker):payload;
    nativeReturn=marker>=0&&payload.slice(marker+1)==="n";
    const decoded=decodeURIComponent(encoded);
    const allowedNext=new Set(["/","/account","/admin-app.html","/services","/about","/contact","/products"]);
    if(allowedNext.has(decoded))returnPath=decoded;
  } catch {}
  if(user.id===String(env.ADMIN_OWNER_USER_ID||""))returnPath="/admin-app.html";
  const headers=new Headers({"cache-control":"no-store"});
  headers.append("set-cookie",googleStateCookie("",0));
  if(nativeReturn) {
    // A one-time ticket transfers the authenticated identity to the app WebView.
    // The browser never receives the long-lived session token.
    const ticket=randomHex(32),expiresAt=Math.floor(Date.now()/1000)+120;
    try {
      await env.DB.prepare("DELETE FROM native_auth_handoffs WHERE expires_at<=?").bind(Math.floor(Date.now()/1000)).run();
      await env.DB.prepare("INSERT INTO native_auth_handoffs(ticket_hash,user_id,expires_at) VALUES(?,?,?)").bind(await digest(ticket),user.id,expiresAt).run();
    } catch { return googleErrorPage("account_creation_failed"); }
    const destination=new URL("ilianalift://auth/callback");
    destination.searchParams.set("ticket",ticket);
    destination.searchParams.set("next",returnPath);
    headers.set("location",destination.toString());
    return new Response(null,{status:302,headers});
  }
  let session;
  try { session=await createSession(env,user.id); }
  catch { return googleErrorPage("account_creation_failed"); }
  const destination=new URL(returnPath,String(env.APP_ORIGIN||"https://ilianalift.ir"));
  destination.searchParams.set("google_auth","success");
  destination.searchParams.set("next",returnPath);
  headers.set("location",destination.toString());
  headers.append("set-cookie",cookie(session));
  return new Response(null,{status:302,headers});
}

function profile(user) {
  return {user_id:user.id,email:user.email,full_name:user.full_name,phone:user.phone,public_id:user.public_id,is_private:Boolean(user.is_private),role:user.role || (user.is_admin ? "admin" : "customer"),partner_status:user.role==="partner" ? (user.partner_status||"pending") : null,is_admin:Boolean(user.is_admin || user.role==="admin"),is_owner:Boolean(user.is_owner)};
}
const normalizeOtpPhone = value => {
  const phone=normalizePhone(value);
  return /^09[0-9]{9}$/.test(phone) ? phone : "";
};
async function reserveOtpLimit(env,key,limit,now,cooldownSeconds=0) {
  const result=await env.DB.prepare("INSERT INTO otp_send_limits(limit_key,window_started_at,attempt_count,last_sent_at) VALUES(?,?,1,?) ON CONFLICT(limit_key) DO UPDATE SET attempt_count=otp_send_limits.attempt_count+1,last_sent_at=excluded.last_sent_at WHERE otp_send_limits.attempt_count<? AND (otp_send_limits.last_sent_at IS NULL OR otp_send_limits.last_sent_at<=?) RETURNING attempt_count").bind(key,now,now,limit,now-cooldownSeconds).first();
  if(result)return {ok:true};
  const current=await env.DB.prepare("SELECT attempt_count,last_sent_at FROM otp_send_limits WHERE limit_key=?").bind(key).first();
  if(cooldownSeconds>0 && current?.last_sent_at && now-Number(current.last_sent_at)<cooldownSeconds) {
    return {ok:false,error:"resend_cooldown",retryAfter:cooldownSeconds-(now-Number(current.last_sent_at))};
  }
  return {ok:false,error:"rate_limited"};
}
async function sendContactOtp(request,env) {
  const data=await bodyJson(request);
  const phone=normalizeOtpPhone(data?.phone);
  if(!phone)return json({ok:false,error:"invalid_phone"},400);
  const username=String(env.MELI_USERNAME||""),password=String(env.MELI_PASSWORD||""),bodyId=String(env.MELI_BODY_ID||""),secret=String(env.OTP_SECRET||"");
  if(!username||!password||!bodyId||secret.length<32)return json({ok:false,error:"sms_not_configured"},503);
  const now=Math.floor(Date.now()/1000),phoneHash=await digest(phone);
  const ip=request.headers.get("CF-Connecting-IP")||"unknown",ipHash=await digest(ip);
  const dayKey=new Date(now*1000).toISOString().slice(0,10);
  const hourKey=new Date(now*1000).toISOString().slice(0,13);
  const ipLimit=await reserveOtpLimit(env,"ip:"+ipHash+":"+hourKey,8,now);
  if(!ipLimit.ok)return json({ok:false,error:"rate_limited"},429);
  const phoneLimit=await reserveOtpLimit(env,"phone:"+phoneHash+":"+dayKey,5,now,60);
  if(!phoneLimit.ok)return json({ok:false,error:phoneLimit.error,retryAfter:phoneLimit.retryAfter},429);
  const random=crypto.getRandomValues(new Uint8Array(4));
  const randomValue=new DataView(random.buffer).getUint32(0);
  const code=String(randomValue%1000000).padStart(6,"0");
  const codeHash=await digest(code+phone+secret);
  const smsBody=new URLSearchParams({username,password,text:code,to:phone,bodyId});
  try {
    const smsFetch=typeof env.__SMS_FETCH==="function" ? env.__SMS_FETCH : fetch;
    const smsResponse=await smsFetch("https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:smsBody.toString()});
    const result=await smsResponse.json();
    if(!smsResponse.ok || String(result?.RetStatus)!=="1")return json({ok:false,error:"sms_delivery_failed"},502);
  } catch {
    return json({ok:false,error:"sms_delivery_failed"},502);
  }
  await env.DB.prepare("INSERT INTO otp_challenges(phone_hash,code_hash,expires_at,attempts,created_at) VALUES(?,?,?,?,?) ON CONFLICT(phone_hash) DO UPDATE SET code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0,created_at=excluded.created_at").bind(phoneHash,codeHash,now+120,0,now).run();
  return json({ok:true,expiresIn:120,resendIn:60});
}
async function verifyContactOtp(request,env) {
  const data=await bodyJson(request);
  const phone=normalizeOtpPhone(data?.phone),code=String(data?.code||"").replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if(!phone || !/^[0-9]{6}$/.test(code))return json({ok:false,error:"invalid_input"},400);
  const secret=String(env.OTP_SECRET||"");
  if(secret.length<32)return json({ok:false,error:"otp_not_configured"},503);
  const phoneHash=await digest(phone),now=Math.floor(Date.now()/1000);
  const challenge=await env.DB.prepare("SELECT code_hash,expires_at,attempts FROM otp_challenges WHERE phone_hash=?").bind(phoneHash).first();
  if(!challenge)return json({ok:false,error:"otp_expired"},410);
  if(Number(challenge.expires_at)<=now) {
    await env.DB.prepare("DELETE FROM otp_challenges WHERE phone_hash=?").bind(phoneHash).run();
    return json({ok:false,error:"otp_expired"},410);
  }
  const attempt=await env.DB.prepare("UPDATE otp_challenges SET attempts=attempts+1 WHERE phone_hash=? AND expires_at>? AND attempts<3").bind(phoneHash,now).run();
  if(!attempt.meta.changes)return json({ok:false,error:"rate_limited"},429);
  const candidate=fromHex(await digest(code+phone+secret)),expected=fromHex(String(challenge.code_hash||""));
  const matches=candidate.length===expected.length && timingSafeEqual(candidate,expected);
  if(!matches) {
    if(Number(challenge.attempts)+1>=3) {
      await env.DB.prepare("DELETE FROM otp_challenges WHERE phone_hash=?").bind(phoneHash).run();
      return json({ok:false,error:"rate_limited"},429);
    }
    return json({ok:false,error:"invalid_code"},400);
  }
  const consumed=await env.DB.prepare("DELETE FROM otp_challenges WHERE phone_hash=? AND code_hash=? AND expires_at>?").bind(phoneHash,challenge.code_hash,now).run();
  if(!consumed.meta.changes)return json({ok:false,error:"otp_expired"},410);
  const verificationToken=randomHex(32),tokenHash=await digest(verificationToken);
  await env.DB.prepare("INSERT INTO otp_verifications(token_hash,phone_hash,expires_at,created_at) VALUES(?,?,?,?)").bind(tokenHash,phoneHash,now+300,now).run();
  return json({ok:true,verificationToken,expiresIn:300});
}
async function createConsultation(request,env) {
  const data=await bodyJson(request);
  const name=String(data?.name||"").trim();
  const phone=normalizeOtpPhone(data?.phone);
  const email=normalizeEmail(data?.email);
  const serviceType=String(data?.serviceType||"").trim();
  const message=String(data?.message||"").trim();
  const verificationToken=String(data?.verificationToken||"");
  if(name.length<2||name.length>120||!phone||(email&&!EMAIL_RE.test(email))||serviceType.length<2||serviceType.length>100||message.length<5||message.length>5000||! /^[a-f0-9]{64}$/i.test(verificationToken)) {
    return json({ok:false,error:"invalid_input"},400);
  }
  const tokenHash=await digest(verificationToken),phoneHash=await digest(phone),now=Math.floor(Date.now()/1000);
  const ticket=await env.DB.prepare("SELECT phone_hash,expires_at FROM otp_verifications WHERE token_hash=?").bind(tokenHash).first();
  if(!ticket||Number(ticket.expires_at)<=now)return json({ok:false,error:"verification_expired"},410);
  if(ticket.phone_hash!==phoneHash)return json({ok:false,error:"verification_phone_mismatch"},403);
  const consumed=await env.DB.prepare("DELETE FROM otp_verifications WHERE token_hash=? AND phone_hash=? AND expires_at>?").bind(tokenHash,phoneHash,now).run();
  if(!consumed.meta.changes)return json({ok:false,error:"verification_expired"},410);
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO consultation_requests(id,name,phone,phone_hash,email,service_type,message,status) VALUES(?,?,?,?,?,?,?,'new')").bind(id,name,phone,phoneHash,email||null,serviceType,message).run();
  await notifyAdmin(env,{subject:"درخواست مشاوره جدید · "+name,lines:["درخواست مشاوره جدید ثبت شد.","نام: "+name,"موبایل: "+phone,"ایمیل: "+(email||"ثبت نشده"),"موضوع: "+serviceType,"شرح درخواست: "+message,"شناسه: "+id]});
  return json({ok:true,id},201);
}

async function createPublicMessage(request,env) {
  const data=await bodyJson(request);
  const name=String(data?.name||"").trim(),phone=normalizePhone(data?.phone),email=normalizeEmail(data?.email);
  const subject=String(data?.subject||"").trim(),message=String(data?.message||"").trim();
  if(name.length<2||name.length>120||(phone&&!/^09\d{9}$/.test(phone))||(email&&!EMAIL_RE.test(email))||(!phone&&!email)||subject.length<3||subject.length>160||message.length<5||message.length>5000)return json({ok:false,error:"invalid_input"},400);
  const ip=request.headers.get("CF-Connecting-IP")||"unknown",ipHash=await digest(ip);
  if(!await rateLimit(env,"public-message:"+ipHash))return json({ok:false,error:"rate_limited"},429);
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO public_messages(id,name,phone,email,subject,message,ip_hash,status) VALUES(?,?,?,?,?,?,?,'new')").bind(id,name,phone||null,email||null,subject,message,ipHash).run();
  await notifyAdmin(env,{subject:"پیام جدید مشتری · "+subject,lines:["پیام عمومی جدید در وب‌سایت ثبت شد.","نام: "+name,"موبایل: "+(phone||"ثبت نشده"),"ایمیل: "+(email||"ثبت نشده"),"موضوع: "+subject,"متن پیام: "+message,"شناسه: "+id]});
  return json({ok:true,id},201);
}
async function listAdminPublicMessages(request,env) {
  const url=new URL(request.url),status=url.searchParams.get("status");
  const allowed=["new","read","replied","closed","spam"];
  if(status&&!allowed.includes(status))return json({error:"invalid_status"},400);
  const rows=status
    ? await env.DB.prepare("SELECT id,name,phone,email,subject,message,status,created_at,updated_at FROM public_messages WHERE status=? ORDER BY created_at DESC LIMIT 300").bind(status).all()
    : await env.DB.prepare("SELECT id,name,phone,email,subject,message,status,created_at,updated_at FROM public_messages ORDER BY created_at DESC LIMIT 300").all();
  return json({messages:rows.results||[]});
}
async function getAdminPublicMessage(env,id) {
  if(!/^[a-f0-9-]{16,64}$/i.test(id))return json({error:"invalid_input"},400);
  const message=await env.DB.prepare("SELECT id,name,phone,email,subject,message,status,created_at,updated_at FROM public_messages WHERE id=?").bind(id).first();
  if(!message)return json({error:"not_found"},404);
  const replies=await env.DB.prepare("SELECT id,message_id,admin_user_id,body,email_status,email_message_id,email_error,created_at FROM public_message_replies WHERE message_id=? ORDER BY created_at ASC").bind(id).all();
  return json({message,replies:replies.results||[]});
}
async function replyToAdminPublicMessage(request,env,user,id) {
  if(!/^[a-f0-9-]{16,64}$/i.test(id))return json({error:"invalid_input"},400);
  const data=await bodyJson(request),body=typeof data?.body==="string"?data.body.trim():"";
  if(body.length<1||body.length>10000)return json({error:"invalid_reply"},400);
  const message=await env.DB.prepare("SELECT id,name,email,subject FROM public_messages WHERE id=?").bind(id).first();
  if(!message)return json({error:"not_found"},404);
  const replyId=crypto.randomUUID(),recipient=normalizeEmail(message.email);
  const ready=EMAIL_RE.test(recipient)&&env.EMAIL&&typeof env.EMAIL.send==="function";
  let emailStatus=ready?"pending":"failed",emailError=ready?null:(recipient?"email_service_unavailable":"customer_email_missing"),emailMessageId=null;
  await env.DB.prepare("INSERT INTO public_message_replies(id,message_id,admin_user_id,body,email_status,email_error) VALUES(?,?,?,?,?,?)").bind(replyId,id,user.id,body,emailStatus,emailError).run();
  if(ready) {
    try {
      const subject=("پاسخ ایلیانا لیفت: "+String(message.subject||"پیام شما")).replace(/[\\r\\n\\x00-\\x1f\\x7f]/g," ").slice(0,180);
      const result=await env.EMAIL.send({from:{email:"info@ilianalift.ir",name:"IlianaLift"},to:recipient,replyTo:"info@ilianalift.ir",subject,text:"سلام "+String(message.name||"")+"،\n\nپاسخ ایلیانا لیفت به پیام شما:\n\n"+body+"\n\nبا احترام،\nایلیانا لیفت",html:"<div dir=\"rtl\" style=\"font-family:Arial,sans-serif;color:#092b46;max-width:640px;margin:auto;line-height:2\"><h2>ایلیانا لیفت</h2><p>سلام "+escapeHtml(message.name||"")+"،</p><p>پاسخ ما به پیام شما:</p><div>"+escapeHtml(body).replace(/\n/g,"<br>")+"</div><p>با احترام،<br>تیم ایلیانا لیفت</p><p><a href=\"https://ilianalift.ir\">ilianalift.ir</a></p></div>"});
      const delivered=Array.isArray(result?.delivered)?result.delivered.map(normalizeEmail).includes(recipient):true;
      emailStatus=delivered?"sent":"failed";emailMessageId=result?.messageId||null;emailError=delivered?null:"recipient_not_confirmed";
    } catch(error) { console.error("public_message_reply_email_failed",{replyId,name:String(error?.name||"Error")});emailStatus="failed";emailError="email_send_failed"; }
    await env.DB.prepare("UPDATE public_message_replies SET email_status=?,email_message_id=?,email_error=? WHERE id=?").bind(emailStatus,emailMessageId,emailError,replyId).run();
  }
  await env.DB.prepare("UPDATE public_messages SET status='replied',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(id).run();
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,"public_message",id,"reply_sent",null,emailStatus).run();
  const reply=await env.DB.prepare("SELECT id,message_id,admin_user_id,body,email_status,email_message_id,email_error,created_at FROM public_message_replies WHERE id=?").bind(replyId).first();
  return json({ok:true,reply,email:{status:emailStatus,error:emailError}},201);
}
async function updatePublicMessageStatus(request,env,user,id) {
  if(!/^[a-f0-9-]{16,64}$/i.test(id))return json({error:"invalid_input"},400);
  const data=await bodyJson(request),status=String(data?.status||"");
  if(!["new","read","replied","closed","spam"].includes(status))return json({error:"invalid_status"},400);
  const current=await env.DB.prepare("SELECT status FROM public_messages WHERE id=?").bind(id).first();
  if(!current)return json({error:"not_found"},404);
  const changed=await env.DB.prepare("UPDATE public_messages SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,id).run();
  if(!changed.meta.changes)return json({error:"status_not_updated"},409);
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,"public_message",id,"status_changed",current.status,status).run();
  return json({ok:true,id,status});
}

async function listAdminConsultations(request,env) {
  const url=new URL(request.url),status=url.searchParams.get("status");
  const allowed=["new","contacted","quoted","closed","spam"];
  if(status&&!allowed.includes(status))return json({error:"invalid_status"},400);
  const rows=status
    ? await env.DB.prepare("SELECT id,name,phone,email,service_type,message,status,created_at,updated_at FROM consultation_requests WHERE status=? ORDER BY created_at DESC LIMIT 200").bind(status).all()
    : await env.DB.prepare("SELECT id,name,phone,email,service_type,message,status,created_at,updated_at FROM consultation_requests ORDER BY created_at DESC LIMIT 200").all();
  return json({consultations:rows.results||[]});
}
async function updateConsultationStatus(request,env,user,id) {
  if(!/^[a-f0-9-]{16,64}$/i.test(id))return json({error:"invalid_input"},400);
  const data=await bodyJson(request),status=String(data?.status||"");
  if(!["new","contacted","quoted","closed","spam"].includes(status))return json({error:"invalid_status"},400);
  const current=await env.DB.prepare("SELECT status FROM consultation_requests WHERE id=?").bind(id).first();
  if(!current)return json({error:"not_found"},404);
  const changed=await env.DB.prepare("UPDATE consultation_requests SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,id).run();
  if(!changed.meta.changes)return json({error:"status_not_updated"},409);
  await env.DB.prepare("INSERT INTO consultation_status_history(consultation_id,actor_id,old_status,new_status) VALUES(?,?,?,?)").bind(id,user.id,current.status,status).run();
  return json({ok:true,id,status});
}
async function createPriceInquiry(request,env,user) {
  if(user.role!=="customer")return json({error:"customer_account_required"},403);
  const data=await bodyJson(request),category=String(data?.category||""),message=String(data?.message||"").trim();
  const validated=validateProjectPayload({name:"Price inquiry",category,specs:data?.specs});
  if(!validated||message.length>2000)return json({error:"invalid_input"},400);
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO price_inquiries(id,user_id,category,specs_json,message,status) VALUES(?,?,?,?,?,'new')").bind(id,user.id,category,JSON.stringify(validated.specs),message).run();
  await notifyAdmin(env,{subject:"استعلام قیمت جدید · "+(user.full_name||user.email||"مشتری"),lines:["استعلام قیمت جدید ثبت شد.","مشتری: "+(user.full_name||"—"),"ایمیل: "+(user.email||"—"),"موبایل: "+(user.phone||"—"),"نوع سیستم: "+category,"مشخصات: "+JSON.stringify(validated.specs),"توضیحات: "+(message||"—"),"شناسه: "+id]});
  return json({ok:true,id,status:"new"},201);
}
async function listPriceInquiries(env,user) {
  const admin=Boolean(user.is_owner);
  const rows=admin
    ? await env.DB.prepare("SELECT p.id,p.user_id,u.full_name,u.email,p.category,p.specs_json,p.message,p.status,p.created_at,p.updated_at FROM price_inquiries p JOIN users u ON u.id=p.user_id WHERE COALESCE(p.is_internal,0)=0 ORDER BY p.created_at DESC LIMIT 200").all()
    : await env.DB.prepare("SELECT id,user_id,category,specs_json,message,status,created_at,updated_at FROM price_inquiries WHERE user_id=? AND COALESCE(is_internal,0)=0 ORDER BY created_at DESC LIMIT 200").bind(user.id).all();
  return (rows.results||[]).map(row=>({...row,specs:typeof row.specs_json==="string"?JSON.parse(row.specs_json):row.specs_json}));
}
async function createQuotation(request,env,user,inquiryId) {
  if(!user.is_owner)return json({error:"forbidden"},403);
  if(!/^[a-f0-9-]{16,64}$/i.test(inquiryId))return json({error:"invalid_input"},400);
  const inquiry=await env.DB.prepare("SELECT id,user_id,status FROM price_inquiries WHERE id=?").bind(inquiryId).first();
  if(!inquiry)return json({error:"not_found"},404);
  if(inquiry.status==="closed")return json({error:"inquiry_closed"},409);
  const data=await bodyJson(request),items=Array.isArray(data?.items)?data.items:[];
  if(items.length<1||items.length>100)return json({error:"invalid_items"},400);
  const normalized=[];
  for(const item of items){
    const description=String(item?.description||"").trim(),quantity=Number(item?.quantity),unitPrice=Number(item?.unitPrice);
    if(!description||description.length>200||!Number.isFinite(quantity)||quantity<=0||quantity>100000||!Number.isFinite(unitPrice)||unitPrice<0||unitPrice>1e12)return json({error:"invalid_items"},400);
    normalized.push({description,quantity,unitPrice,lineTotal:Number((quantity*unitPrice).toFixed(2))});
  }
  const currency=String(data?.currency||"IRR").toUpperCase();
  if(!["IRR","USD","EUR"].includes(currency))return json({error:"invalid_currency"},400);
  const notes=String(data?.notes||"").trim();
  if(notes.length>2000)return json({error:"invalid_input"},400);
  let validUntil=null;
  if(data?.validUntil){
    const timestamp=Date.parse(String(data.validUntil));
    if(!Number.isFinite(timestamp)||timestamp<=Date.now()||timestamp>Date.now()+365*86400000)return json({error:"invalid_validity"},400);
    validUntil=new Date(timestamp).toISOString();
  }
  const revisionRow=await env.DB.prepare("SELECT COALESCE(MAX(revision),0) AS revision FROM quotations WHERE inquiry_id=?").bind(inquiryId).first();
  const revision=Number(revisionRow?.revision||0)+1;
  const id=crypto.randomUUID(),quoteNumber="ILQ-"+new Date().getUTCFullYear()+"-"+randomHex(4).toUpperCase();
  const totalAmount=Number(normalized.reduce((sum,item)=>sum+item.lineTotal,0).toFixed(2));
  await env.DB.prepare("INSERT INTO quotations(id,inquiry_id,customer_id,quote_number,revision,items_json,total_amount,currency,valid_until,notes,status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,'sent',?)").bind(id,inquiryId,inquiry.user_id,quoteNumber,revision,JSON.stringify(normalized),totalAmount,currency,validUntil,notes,user.id).run();
  await env.DB.prepare("UPDATE price_inquiries SET status='quoted',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(inquiryId).run();
  await env.DB.prepare("UPDATE equipment_quote_requests SET status='quoted',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(inquiryId).run();
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,"quotation",id,"created",null,"sent").run();
  return json({ok:true,id,quoteNumber,revision,totalAmount,currency,status:"sent"},201);
}
async function createStandaloneQuotation(request,env,user) {
  if(!user.is_owner)return json({error:"forbidden"},403);
  const data=await bodyJson(request),customerId=String(data?.customerId||"");
  if(!customerId.trim()||customerId.length>128)return json({error:"invalid_customer"},400);
  const customer=await env.DB.prepare("SELECT id FROM users WHERE id=? AND role='customer'").bind(customerId).first();
  if(!customer)return json({error:"customer_not_found"},404);
  const inquiryId=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO price_inquiries(id,user_id,category,specs_json,message,status,is_internal) VALUES(?,?,'industrial',?,'','new',1)")
    .bind(inquiryId,customerId,JSON.stringify({source:"admin_standalone_quotation"})).run();
  const delegated=new Request(request.url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({items:data.items,currency:data.currency,validUntil:data.validUntil,notes:data.notes})});
  const response=await createQuotation(delegated,env,user,inquiryId);
  if(!response.ok)await env.DB.prepare("DELETE FROM price_inquiries WHERE id=? AND is_internal=1").bind(inquiryId).run();
  return response;
}
async function listQuotations(env,user) {
  const select="SELECT q.id,q.inquiry_id,q.customer_id,q.quote_number,q.revision,q.items_json,q.total_amount,q.currency,q.valid_until,q.notes,q.status,q.created_at,u.full_name AS customer_name,u.phone AS customer_phone,u.email AS customer_email FROM quotations q JOIN users u ON u.id=q.customer_id";
  const rows=Boolean(user.is_owner)
    ? await env.DB.prepare(select+" ORDER BY q.created_at DESC LIMIT 200").all()
    : await env.DB.prepare(select+" WHERE q.customer_id=? ORDER BY q.created_at DESC LIMIT 200").bind(user.id).all();
  return (rows.results||[]).map(row=>({...row,items:JSON.parse(row.items_json||"[]")}));
}
async function respondToQuotation(request,env,user,quoteId,accept) {
  if(user.role!=="customer")return json({error:"customer_account_required"},403);
  const quote=await env.DB.prepare("SELECT id,customer_id,quote_number,total_amount,currency,valid_until,status FROM quotations WHERE id=? AND customer_id=?").bind(quoteId,user.id).first();
  if(!quote)return json({error:"not_found"},404);
  if(quote.status!=="sent")return json({error:"quotation_not_available"},409);
  if(quote.valid_until&&Date.parse(quote.valid_until)<=Date.now())return json({error:"quotation_expired"},410);
  const nextStatus=accept?"accepted":"rejected";
  const changed=await env.DB.prepare("UPDATE quotations SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND customer_id=? AND status='sent'").bind(nextStatus,quoteId,user.id).run();
  if(!changed.meta.changes)return json({error:"quotation_not_available"},409);
  if(!accept){
    await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,"quotation",quoteId,"status_changed","sent","rejected").run();
    return json({ok:true,status:"rejected"});
  }
  const orderId=crypto.randomUUID(),orderNumber="ILO-"+new Date().getUTCFullYear()+"-"+randomHex(4).toUpperCase();
  try{
    await env.DB.prepare("INSERT INTO orders(id,quotation_id,customer_id,order_number,total_amount,currency,status) VALUES(?,?,?,?,?,?,'pending')").bind(orderId,quoteId,user.id,orderNumber,quote.total_amount,quote.currency).run();
  }catch{
    await env.DB.prepare("UPDATE quotations SET status='sent' WHERE id=? AND status='accepted'").bind(quoteId).run();
    return json({error:"order_creation_failed"},409);
  }
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,"quotation",quoteId,"status_changed","sent","accepted").run();
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,"order",orderId,"created",null,"pending").run();
  return json({ok:true,order:{id:orderId,orderNumber,status:"pending",totalAmount:quote.total_amount,currency:quote.currency}},201);
}
async function listOrders(env,user) {
  const rows=(Boolean(user.is_owner))
    ? await env.DB.prepare("SELECT id,quotation_id,customer_id,order_number,total_amount,currency,status,created_at,updated_at FROM orders ORDER BY created_at DESC LIMIT 200").all()
    : await env.DB.prepare("SELECT id,quotation_id,customer_id,order_number,total_amount,currency,status,created_at,updated_at FROM orders WHERE customer_id=? ORDER BY created_at DESC LIMIT 200").bind(user.id).all();
  return rows.results||[];
}
async function createAfterSalesService(request,env,user) {
  if(user.role!=="customer")return json({error:"customer_account_required"},403);
  const data=await bodyJson(request),projectId=String(data?.projectId||""),serviceType=String(data?.serviceType||""),description=String(data?.description||"").trim();
  if(!/^[a-f0-9-]{16,64}$/i.test(projectId)||!["maintenance","repair","inspection","modernization","other"].includes(serviceType)||description.length<5||description.length>3000)return json({error:"invalid_input"},400);
  const project=await env.DB.prepare("SELECT id FROM elevator_projects WHERE id=? AND user_id=?").bind(projectId,user.id).first();
  if(!project)return json({error:"project_not_found"},404);
  const id=crypto.randomUUID();
  await env.DB.prepare("INSERT INTO after_sales_services(id,project_id,customer_id,service_type,description,status) VALUES(?,?,?,?,?,'new')").bind(id,projectId,user.id,serviceType,description).run();
  return json({ok:true,id,status:"new"},201);
}
async function listAfterSalesServices(env,user) {
  const rows=(user.is_owner)
    ? await env.DB.prepare("SELECT s.id,s.project_id,s.customer_id,u.full_name,s.service_type,s.description,s.status,s.scheduled_at,s.created_at,s.updated_at FROM after_sales_services s JOIN users u ON u.id=s.customer_id ORDER BY s.created_at DESC LIMIT 200").all()
    : await env.DB.prepare("SELECT id,project_id,customer_id,service_type,description,status,scheduled_at,created_at,updated_at FROM after_sales_services WHERE customer_id=? ORDER BY created_at DESC LIMIT 200").bind(user.id).all();
  return rows.results||[];
}
async function updateBusinessStatus(env,user,table,id,status,allowed,entityType) {
  if(!/^[a-f0-9-]{16,64}$/i.test(id)||!allowed.includes(status))return json({error:"invalid_input"},400);
  const current=await env.DB.prepare("SELECT status FROM "+table+" WHERE id=?").bind(id).first();
  if(!current)return json({error:"not_found"},404);
  const changed=await env.DB.prepare("UPDATE "+table+" SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,id).run();
  if(!changed.meta.changes)return json({error:"status_not_updated"},409);
  if(table==="price_inquiries")await env.DB.prepare("UPDATE equipment_quote_requests SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,id).run();
  await env.DB.prepare("INSERT INTO business_audit_log(actor_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)").bind(user.id,entityType,id,"status_changed",current.status,status).run();
  return json({ok:true,id,status});
}
export async function handle(request,env) {
  const url=new URL(request.url), path=url.pathname;
  if (request.method==="GET" && path==="/health") {
    try {
      await env.DB.prepare("SELECT 1 AS ok").first();
      return json({status:"ok",service:"ilianalift-api",database:"ok"});
    } catch {
      return json({status:"degraded",service:"ilianalift-api",database:"unavailable"},503);
    }
  }
  if (request.method==="OPTIONS") return new Response(null,{status:204,headers:{...corsHeaders(request,env),"access-control-allow-methods":"GET,POST,PUT,DELETE,OPTIONS","access-control-allow-headers":"Content-Type","access-control-max-age":"86400"}});
  if (path === "/register") {
    if (request.method === "GET" && env.PREVIEW_SIGNUP_ENABLED === "true") return previewSignupPage();
    return json({error:"not_found"},404);
  }
  if (path === "/login") {
    if (env.PREVIEW_SIGNUP_ENABLED !== "true") return json({error:"not_found"},404);
    if (request.method === "GET") return previewLoginPage();
    if (request.method === "POST") {
      let form;
      try { form = await request.formData(); } catch { return json({error:"invalid_form"},400); }
      const email = String(form.get("email") || "");
      const password = String(form.get("password") || "");
      const apiRequest = new Request(new URL("/api/auth/login", request.url), {
        method: "POST",
        headers: { "content-type": "application/json", "accept": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const apiResponse = await handle(apiRequest, env);
      const result = await apiResponse.json().catch(() => ({}));
      const messages = {
        invalid_credentials: "ایمیل یا رمز عبور صحیح نیست.",
        rate_limited: "تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره امتحان کنید.",
        password_reset_required: "ورود انجام نشد؛ این حساب به بازیابی رمز نیاز دارد."
      };
      const success = apiResponse.ok;
      const message = success
        ? "ورود موفق بود؛ نشست امن ایجاد شد. برای بررسی نشست، صفحه را دوباره بارگذاری کنید."
        : (messages[result.error] || "ورود انجام نشد. لطفاً دوباره تلاش کنید.");
      const html = `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>نتیجه ورود | ایلیانا لیفت</title><body style="font-family:Tahoma,Arial,sans-serif;background:#f1f5f9;padding:24px;color:#0f172a"><main style="max-width:440px;margin:8vh auto;background:white;padding:28px;border-radius:16px"><h2>${success ? "ورود موفق" : "ورود ناموفق"}</h2><p>${message}</p><a href="/login">بازگشت به صفحه ورود</a></main></body></html>`;
      const headers = new Headers({ "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" });
      const setCookie = apiResponse.headers.get("set-cookie");
      if (setCookie) headers.set("set-cookie", setCookie);
      return new Response(html, { status: 200, headers });
    }
    return json({error:"not_found"},404);
  }
  if (!path.startsWith("/api/") && path!=="/send-otp" && path!=="/verify-otp") return json({error:"Not found"},404);
  const requestOrigin=request.headers.get("Origin");
  const allowedOrigins=new Set([env.APP_ORIGIN,"https://ilianalift.ir","https://www.ilianalift.ir","https://localhost","http://localhost:5173","http://127.0.0.1:5173"].filter(Boolean));
  const sameOrigin = requestOrigin === new URL(request.url).origin;
  if (requestOrigin && !sameOrigin && !allowedOrigins.has(requestOrigin) && !isTrustedPreviewOrigin(requestOrigin)) return json({error:"origin_not_allowed"},403);
  if (path==="/send-otp") return request.method==="POST" ? sendContactOtp(request,env) : json({ok:false,error:"method_not_allowed"},405);
  if (path==="/verify-otp") return request.method==="POST" ? verifyContactOtp(request,env) : json({ok:false,error:"method_not_allowed"},405);
  if (path==="/api/consultations") return request.method==="POST" ? createConsultation(request,env) : json({ok:false,error:"method_not_allowed"},405);
  if (path==="/api/public-messages") return request.method==="POST" ? createPublicMessage(request,env) : json({ok:false,error:"method_not_allowed"},405);
  if (path==="/api/equipment/prices") {
    if(request.method!=="GET")return json({error:"method_not_allowed"},405);
    const rows=await env.DB.prepare("SELECT id,category,name_fa,name_en,detail_fa,detail_en,brand,model,price_toman,show_price,sort_order,updated_at,image_url,image_source_url,image_verified,image_kind FROM equipment_prices WHERE active=1 ORDER BY sort_order,category,name_fa").all();
    return json({items:(rows.results||[]).map(row=>({...row,image_url:row.image_verified&&row.image_url&&row.image_source_url?row.image_url:null,image_source_url:row.image_verified&&row.image_url&&row.image_source_url?row.image_source_url:null,image_kind:row.image_kind||'official',price_toman:row.show_price?row.price_toman:null,display_price:row.show_price&&row.price_toman!==null?"priced":"contact"}))});
  }
  if (request.method==="POST" && path==="/api/partners/register") {
    const data=await bodyJson(request);
    if(!await verifyTurnstile(request,env,data?.turnstileToken,"partner_signup")) return json({error:"human_verification_failed"},403);
    const sessionUser=await currentUser(request,env);
    const email=normalizeEmail(data?.email),fullName=String(data?.fullName||sessionUser?.full_name||"").trim(),phone=normalizePhone(data?.phone||sessionUser?.phone),password=String(data?.password||"");
    const companyName=String(data?.companyName||"").trim(),specialty=String(data?.specialty||"").trim(),experience=String(data?.experience||"").trim();
    if(fullName.length<2||fullName.length>120||!/^09\d{9}$/.test(phone)||companyName.length>160||specialty.length<2||specialty.length>120||experience.length>2000)return json({error:"invalid_input"},400);
    if(sessionUser){
      if(sessionUser.role==="admin"||sessionUser.is_admin)return json({error:"admin_cannot_apply"},403);
      const existing=await env.DB.prepare("SELECT status FROM partner_applications WHERE user_id=?").bind(sessionUser.id).first();
      if(existing)return json({error:"application_exists",status:existing.status},409);
      try{await env.DB.prepare("INSERT INTO partner_applications(user_id,company_name,specialty,experience,status) VALUES(?,?,?,?,?)").bind(sessionUser.id,companyName||null,specialty,experience||null,"pending").run();}
      catch(error){console.error("partner_application_storage_failed",String(error?.message||"").slice(0,180));return json({error:"application_storage_failed"},503);}
      return json({ok:true,status:"pending_approval",existing_account:true},201);
    }
    if(!EMAIL_RE.test(email)||password.length<8||password.length>128)return json({error:"invalid_input"},400);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown";
    if(!await rateLimit(env,"partner-signup:"+await digest(ip)))return json({error:"rate_limited"},429);
    if(await env.DB.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").bind(email).first())return json({error:"email_in_use"},409);
    const id=crypto.randomUUID(),salt=SCRYPT_PREFIX+randomHex(16);let hash;
    try{hash=await passwordHash(password,salt);}catch(error){console.error("partner_signup_hash_failed",String(error?.name||"Error"));return json({error:"signup_unavailable"},503);}
    try{await env.DB.batch([
      env.DB.prepare("INSERT INTO users(id,email,password_hash,password_salt,full_name,phone,is_admin,role,public_id) VALUES(?,?,?,?,?,?,0,?,?)").bind(id,email,hash,salt,fullName,phone,"partner",publicIdFor()),
      env.DB.prepare("INSERT INTO partner_applications(user_id,company_name,specialty,experience,status) VALUES(?,?,?,?,?)").bind(id,companyName||null,specialty,experience||null,"pending")
    ]);}
    catch(error){const message=String(error?.message||"");if(message.includes("UNIQUE constraint failed: users.email"))return json({error:"email_in_use"},409);console.error("partner_signup_storage_failed",message.slice(0,180));return json({error:"signup_storage_failed"},503);}
    return json({ok:true,status:"pending_approval"},201);
  }
  if(request.method==="POST" && path==="/api/auth/google/native-exchange") {
    const data=await bodyJson(request),ticket=String(data?.ticket||"");
    if(!/^[a-f0-9]{64}$/i.test(ticket))return json({error:"invalid_handoff"},400);
    const now=Math.floor(Date.now()/1000);
    const handoff=await env.DB.prepare("DELETE FROM native_auth_handoffs WHERE ticket_hash=? AND expires_at>? RETURNING user_id").bind(await digest(ticket),now).first();
    if(!handoff)return json({error:"handoff_expired"},401);
    let session;
    try { session=await createSession(env,handoff.user_id); }
    catch { return json({error:"session_creation_failed"},503); }
    return new Response(JSON.stringify({ok:true}),{status:200,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","set-cookie":cookie(session)}});
  }
  if(request.method==="GET" && path==="/api/auth/google/start") return startGoogleAuth(request,env);
  if(request.method==="GET" && path==="/api/auth/google/callback") return finishGoogleAuth(request,env);
  if (request.method==="POST" && path==="/api/auth/signup") {
    const data=await bodyJson(request);
    if(!await verifyTurnstile(request,env,data?.turnstileToken,"signup")) return json({error:"human_verification_failed"},403);
    const email=normalizeEmail(data?.email), fullName=String(data?.fullName||"").trim(), phone=normalizePhone(data?.phone), password=String(data?.password||"");
    if (!EMAIL_RE.test(email)||fullName.length<2||fullName.length>120||!/^09\d{9}$/.test(phone)||password.length<8||password.length>128) return json({error:"invalid_input"},400);
    const ip=request.headers.get("CF-Connecting-IP")||"unknown";
    const ipKey=await digest(ip);
    if (!await rateLimit(env,"signup:"+ipKey)) return json({error:"rate_limited"},429);
    if (await env.DB.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").bind(email).first()) return json({error:"email_in_use"},409);
    const id=crypto.randomUUID(), salt=SCRYPT_PREFIX+randomHex(16);
    let hash;
    try { hash=await passwordHash(password,salt); }
    catch (error) {
      console.error("signup_password_hash_failed",{name:String(error?.name||"Error"),message:String(error?.message||"").slice(0,240)});
      return json({error:"signup_unavailable"},503);
    }
    try {
      await env.DB.prepare("INSERT INTO users(id,email,password_hash,password_salt,full_name,phone,is_admin,public_id) VALUES(?,?,?,?,?,?,0,?)").bind(id,email,hash,salt,fullName,phone,publicIdFor()).run();
    } catch (error) {
      const message=String(error?.message||"");
      if (message.includes("UNIQUE constraint failed: users.email")) return json({error:"email_in_use"},409);
      console.error("signup_user_insert_failed",{name:String(error?.name||"Error"),message:message.slice(0,240)});
      return json({error:"signup_storage_failed"},503);
    }
    let token;
    try { token=await createSession(env,id); }
    catch (error) {
      console.error("signup_session_create_failed",{name:String(error?.name||"Error"),message:String(error?.message||"").slice(0,240)});
      return json({error:"account_created_session_failed"},503);
    }
    return json({user:{id,email,full_name:fullName,phone,role:"customer",is_admin:false},profile:{user_id:id,full_name:fullName,phone,role:"customer",is_admin:false}},201,{"set-cookie":cookie(token)});
  }
  if (request.method==="POST" && path==="/api/auth/login") {
    const data=await bodyJson(request), rawIdentifier=String(data?.identifier ?? data?.email ?? "").trim(), password=String(data?.password||"");
    const email=normalizeEmail(rawIdentifier);
    const phone=normalizePhone(rawIdentifier);
    const isEmail=EMAIL_RE.test(email);
    const isPhone=/^09\d{9}$/.test(phone);
    if ((!isEmail&&!isPhone)||!password) return json({error:"invalid_credentials"},401);
    const identifier=isEmail ? email : phone;
    const ip=request.headers.get("CF-Connecting-IP")||"unknown";
    const [identifierKey,ipKey]=await Promise.all([digest(identifier),digest(ip)]);
    const [identifierAllowed,ipAllowed]=await Promise.all([rateLimit(env,"login-identifier:"+identifierKey),rateLimit(env,"login-ip:"+ipKey)]);
    if (!identifierAllowed||!ipAllowed) return json({error:"rate_limited"},429);
    const user=isEmail
      ? await env.DB.prepare("SELECT u.id,u.email,u.password_hash,u.password_salt,u.full_name,u.phone,u.is_admin,u.role,pa.status AS partner_status FROM users u LEFT JOIN partner_applications pa ON pa.user_id=u.id WHERE u.email=? COLLATE NOCASE").bind(email).first()
      : await env.DB.prepare("SELECT u.id,u.email,u.password_hash,u.password_salt,u.full_name,u.phone,u.is_admin,u.role,pa.status AS partner_status FROM users u LEFT JOIN partner_applications pa ON pa.user_id=u.id WHERE u.phone=?").bind(phone).first();
    let candidate;
    try {
      candidate=user ? await passwordHash(password,user.password_salt) : await passwordHash(password,SCRYPT_PREFIX+"00112233445566778899aabbccddeeff");
    } catch (error) {
      console.error("login_password_hash_failed",{name:String(error?.name||"Error"),message:String(error?.message||"").slice(0,200)});
      return json({error:"password_reset_required"},503);
    }
    const expected=user ? user.password_hash : "0".repeat(64);
    const candidateBytes=fromHex(candidate), expectedBytes=fromHex(expected);
    const matches=candidateBytes.length===expectedBytes.length && timingSafeEqual(candidateBytes,expectedBytes);
    if (!user || !matches) return json({error:"invalid_credentials"},401);
    const loginRole=user.role || (user.is_admin ? "admin" : "customer");
    if (loginRole==="partner" && user.partner_status!=="approved") return json({error:user.partner_status==="rejected" ? "partner_application_rejected" : "partner_pending_approval"},403);
    if (String(user.password_salt).startsWith("p2c6$")) {
      const upgradedSalt=SCRYPT_PREFIX+randomHex(16);
      const upgradedHash=await passwordHash(password,upgradedSalt);
      await env.DB.prepare("UPDATE users SET password_hash=?,password_salt=? WHERE id=? AND password_salt=?").bind(upgradedHash,upgradedSalt,user.id,user.password_salt).run();
    }
    const token=await createSession(env,user.id);
    const role=user.role || (user.is_admin ? "admin" : "customer");
    const isOwner=Boolean(env.ADMIN_OWNER_USER_ID && user.id===String(env.ADMIN_OWNER_USER_ID) && role==="admin");
    return json({user:{id:user.id,email:user.email,full_name:user.full_name,phone:user.phone,role,partner_status:user.partner_status||null,is_admin:Boolean(user.is_admin || role==="admin"),is_owner:isOwner},profile:profile({...user,role,is_admin:Boolean(user.is_admin || role==="admin"),is_owner:isOwner})},200,{"set-cookie":cookie(token)});
  }
  if (request.method==="POST" && path==="/api/auth/logout") {
    const token=getCookie(request);
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    return json({ok:true},200,{"set-cookie":cookie("",0)});
  }
  if (request.method==="GET" && path==="/api/auth/me") {
    const user=await currentUser(request,env);
    return user ? json({user,profile:profile(user)}) : json({user:null,profile:null},401);
  }
  if (request.method==="POST" && path==="/api/admin/bootstrap") {
    const expected=String(env.ADMIN_BOOTSTRAP_TOKEN||"");
    if (expected.length<32) return json({error:"not_found"},404);
    const authorization=String(request.headers.get("Authorization")||"");
    const supplied=authorization.toLowerCase().startsWith("bearer ") ? authorization.slice(7).trim() : "";
    const suppliedBytes=enc.encode(supplied),expectedBytes=enc.encode(expected);
    if (suppliedBytes.length!==expectedBytes.length || !timingSafeEqual(suppliedBytes,expectedBytes)) return json({error:"forbidden"},403);
    const data=await bodyJson(request),email=normalizeEmail(data?.email);
    if (!EMAIL_RE.test(email)) return json({error:"invalid_input"},400);
    const existingAdmin=await env.DB.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").first();
    if (existingAdmin) return json({error:"bootstrap_already_completed"},409);
    const target=await env.DB.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
    if (!target) return json({error:"not_found"},404);
    const promoted=await env.DB.prepare("UPDATE users SET role='admin',is_admin=1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND NOT EXISTS (SELECT 1 FROM users WHERE role='admin')").bind(target.id).run();
    if (!promoted.meta.changes) return json({error:"bootstrap_already_completed"},409);
    await env.DB.prepare("INSERT INTO admin_audit_log(actor_id,target_user_id,action,old_value,new_value) VALUES(NULL,?,'initial_admin_bootstrap','customer','admin')").bind(target.id).run();
    return json({ok:true,user_id:target.id,role:"admin"});
  }
  const user=await currentUser(request,env);
  if (!user) return json({error:"unauthorized"},401);
  const supportResponse=await handleSupportMessages(request,env,user,path);
  if(supportResponse)return supportResponse;
  const invoiceResponse=await handleInvoiceRoutes(request,env,user,path);
  if(invoiceResponse)return invoiceResponse;
  const pricingResponse=await handlePricingAdminRoute(request,env,user,path);
  if(pricingResponse)return pricingResponse;
  if(request.method==="POST" && path==="/api/admin/email/test") {
    if(!user.is_owner)return json({error:"forbidden"},403);
    const recipient=normalizeEmail(env.ADMIN_NOTIFICATION_EMAIL);
    if(!EMAIL_RE.test(recipient)||!env.EMAIL||typeof env.EMAIL.send!=="function")return json({error:"email_not_configured"},503);
    try {
      const result=await env.EMAIL.send({
        from:{email:"info@ilianalift.ir",name:"IlianaLift"},
        to:recipient,
        replyTo:"info@ilianalift.ir",
        subject:"آزمایش ارسال ایمیل رسمی ایلیانا لیفت",
        text:"این پیام از پنل مدیریت خصوصی ایلیانا لیفت ارسال شده است. ارسال خروجی دامنه info@ilianalift.ir فعال است.",
        html:"<div dir=\"rtl\" style=\"font-family:Arial,sans-serif;color:#092b46\"><h2>ایلیانا لیفت</h2><p>این پیام از پنل مدیریت خصوصی ارسال شده است.</p><p>ارسال خروجی دامنه <b>info@ilianalift.ir</b> فعال است.</p></div>"
      });
      return json({ok:true,from:"info@ilianalift.ir",recipient,messageId:result?.messageId||null});
    } catch(error) {
      console.error("admin_email_test_failed",String(error?.name||"Error"));
      return json({error:"email_send_failed"},502);
    }
  }
  if(path==="/api/equipment/quote-requests") {
    if(request.method==="GET") {
      const rows=await env.DB.prepare("SELECT q.id,q.customer_note,q.items_json,q.status,q.created_at,q.updated_at,(SELECT quote_number FROM quotations qt WHERE qt.inquiry_id=q.id ORDER BY qt.revision DESC LIMIT 1) AS quote_number,(SELECT id FROM quotations qt WHERE qt.inquiry_id=q.id ORDER BY qt.revision DESC LIMIT 1) AS quotation_id FROM equipment_quote_requests q WHERE q.user_id=? ORDER BY q.created_at DESC LIMIT 100").bind(user.id).all();
      return json({requests:(rows.results||[]).map(row=>({...row,items:JSON.parse(row.items_json||"[]")}))});
    }
    if(request.method!=="POST")return json({error:"method_not_allowed"},405);
    const data=await bodyJson(request),items=Array.isArray(data?.items)?data.items:[],note=String(data?.customerNote||"").trim();
    if(items.length<1||items.length>50||note.length>2000)return json({error:"invalid_input"},400);
    const ids=items.map(item=>String(item?.id||""));
    if(new Set(ids).size!==ids.length||ids.some(id=>!/^[a-zA-Z0-9_-]{1,80}$/.test(id)))return json({error:"invalid_items"},400);
    const quantities=new Map(items.map(item=>[String(item.id),Number(item.quantity??1)]));
    if([...quantities.values()].some(quantity=>!Number.isSafeInteger(quantity)||quantity<1||quantity>999))return json({error:"invalid_quantity"},400);
    const placeholders=ids.map(()=>"?").join(",");
    const found=await env.DB.prepare("SELECT id,name_fa,name_en,category,brand,model,detail_fa,detail_en FROM equipment_prices WHERE active=1 AND id IN ("+placeholders+")").bind(...ids).all();
    if((found.results||[]).length!==ids.length)return json({error:"item_unavailable"},409);
    const snapshot=found.results.map(row=>({...row,quantity:quantities.get(row.id)}));
    const id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO equipment_quote_requests(id,user_id,customer_note,items_json) VALUES(?,?,?,?)").bind(id,user.id,note,JSON.stringify(snapshot)).run();
    const inquirySpecs={requestType:"equipment_quote",equipmentItems:snapshot};
    await env.DB.prepare("INSERT INTO price_inquiries(id,user_id,category,specs_json,message,status) VALUES(?,?, 'passenger',?,?, 'new')").bind(id,user.id,JSON.stringify(inquirySpecs),note).run();
    const conversationId=crypto.randomUUID();
    const requestSummary=snapshot.map(item=>"• "+item.name_fa+" × "+item.quantity).join("\\n");
    const requestBody="درخواست پیش‌فاکتور تجهیزات ثبت شد.\\nشماره پیگیری: REQ-"+id.slice(0,8).toUpperCase()+"\\nتاریخ ثبت: "+new Date().toISOString()+"\\nاقلام:\\n"+requestSummary+(note?"\\nتوضیحات مشتری: "+note:"");
    await env.DB.prepare("INSERT INTO support_conversations(id,user_id,subject,category,status,spam_score) VALUES(?,?,?,'sales','waiting_admin',0)").bind(conversationId,user.id,"درخواست پیش‌فاکتور تجهیزات").run();
    await env.DB.prepare("INSERT OR IGNORE INTO support_conversation_members(conversation_id,user_id,member_role) VALUES(?,?,?)").bind(conversationId,user.id,user.role==="partner"?"partner":"customer").run();
    const messageId=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO support_messages(id,conversation_id,sender_user_id,sender_role,body) VALUES(?,?,?,'customer',?)").bind(messageId,conversationId,user.id,requestBody).run();
    await env.DB.prepare("INSERT INTO support_quote_request_conversations(quote_request_id,conversation_id,message_id) VALUES(?,?,?)").bind(id,conversationId,messageId).run();
    await env.DB.prepare("INSERT INTO support_message_quote_request_attachments(id,message_id,quote_request_id,reference_number,document_date,request_status,customer_note,items_json) VALUES(?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),messageId,id,"REQ-"+id.slice(0,8).toUpperCase(),new Date().toISOString(),"new",note,JSON.stringify(snapshot)).run();
    await notifyAdmin(env,{subject:"استعلام تجهیزات جدید · "+(user.full_name||user.email||"مشتری"),lines:["درخواست استعلام تجهیزات جدید ثبت شد.","مشتری: "+(user.full_name||"—"),"ایمیل: "+(user.email||"—"),"موبایل: "+(user.phone||"—"),"اقلام: "+snapshot.map(item=>item.name_fa+" ("+item.id+") × "+item.quantity).join("، "),"توضیحات: "+(note||"—"),"شناسه: "+id]});
    return json({ok:true,id,status:"new"},201);
  }
  if(path==="/api/admin/equipment/prices") {
  if(!user.is_owner)return json({error:"forbidden"},403);
    if(request.method==="GET") {
      const rows=await env.DB.prepare("SELECT * FROM equipment_prices ORDER BY sort_order,category,name_fa").all();
      return json({items:rows.results||[]});
    }
    if(request.method==="POST"||request.method==="PUT") {
      const data=await bodyJson(request),id=String(data?.id||crypto.randomUUID()),category=String(data?.category||"");
      const nameFa=String(data?.name_fa||"").trim(),nameEn=String(data?.name_en||"").trim(),price=data?.price_toman===null||data?.price_toman===""?null:Number(data?.price_toman);
      const imageUrl=String(data?.image_url||"").trim()||null,imageSource=String(data?.image_source_url||"").trim()||null,imageVerified=Boolean(data?.image_verified)&&Boolean(imageUrl&&imageSource),imageKind=data?.image_kind==="sample"?"sample":"official";
      if((imageUrl&&!/^https:\/\//i.test(imageUrl))||(imageSource&&!/^https:\/\//i.test(imageSource)))return json({error:"invalid_image_url"},400);
      if(!["motor","cabin","door","pushbutton","controller","safety","rail","rope","mechanical","electrical","hydraulic","communication","accessories"].includes(category)||nameFa.length<2||nameFa.length>180||nameEn.length<2||nameEn.length>180||!(price===null||(Number.isSafeInteger(price)&&price>=0)))return json({error:"invalid_input"},400);
      const show=Boolean(data?.show_price)&&price!==null,active=(data?.active===false||data?.active===0)?0:1;
      await env.DB.prepare("INSERT INTO equipment_prices(id,category,name_fa,name_en,detail_fa,detail_en,brand,model,price_toman,show_price,active,sort_order,updated_by,image_url,image_source_url,image_verified,image_kind) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category=excluded.category,name_fa=excluded.name_fa,name_en=excluded.name_en,detail_fa=excluded.detail_fa,detail_en=excluded.detail_en,brand=excluded.brand,model=excluded.model,price_toman=excluded.price_toman,show_price=excluded.show_price,active=excluded.active,sort_order=excluded.sort_order,updated_by=excluded.updated_by,image_url=excluded.image_url,image_source_url=excluded.image_source_url,image_verified=excluded.image_verified,image_kind=excluded.image_kind").bind(id,category,nameFa,nameEn,String(data?.detail_fa||""),String(data?.detail_en||""),String(data?.brand||"")||null,String(data?.model||"")||null,price,show?1:0,active,Number.isInteger(data?.sort_order)?data.sort_order:0,user.id,imageUrl,imageSource,imageVerified?1:0,imageKind).run();
      return json({ok:true,id},request.method==="POST"?201:200);
    }
    return json({error:"method_not_allowed"},405);
  }
  if(path==="/api/admin/equipment/quote-requests") {
  if(!user.is_owner)return json({error:"forbidden"},403);
    if(request.method!=="GET")return json({error:"method_not_allowed"},405);
    const rows=await env.DB.prepare("SELECT q.*,u.full_name,u.email,u.phone FROM equipment_quote_requests q JOIN users u ON u.id=q.user_id ORDER BY q.created_at DESC LIMIT 200").all();
    return json({requests:(rows.results||[]).map(row=>({...row,items:JSON.parse(row.items_json)}))});
  }
  const engineeringResponse=await handleEngineeringProjectRoute(request,env,user,path);
  if (engineeringResponse) return engineeringResponse;
  if (request.method==="GET" && path==="/api/projects") {
    const rows=user.is_owner
      ? await env.DB.prepare("SELECT id,name,category,specs,user_id,created_at,updated_at,schema_version,revision FROM elevator_projects ORDER BY updated_at DESC").all()
      : user.role==="partner"
        ? await env.DB.prepare("SELECT p.id,p.name,p.category,p.specs,p.user_id,p.created_at,p.updated_at,p.schema_version,p.revision FROM elevator_projects p JOIN project_partner_assignments a ON a.project_id=p.id WHERE a.partner_user_id=? ORDER BY p.updated_at DESC").bind(user.id).all()
        : await env.DB.prepare("SELECT id,name,category,specs,user_id,created_at,updated_at,schema_version,revision FROM elevator_projects WHERE user_id=? ORDER BY updated_at DESC").bind(user.id).all();
    return json({projects:(rows.results||[]).map(projectRecord)});
  }
  if (request.method==="POST" && path==="/api/projects") {
    if(user.role==="partner")return json({error:"partner_project_creation_forbidden"},403);
    const parsed=await readProjectBody(request);
    if (parsed.error) return json({error:parsed.error},parsed.error==="payload_too_large" ? 413 : 400);
    const data=validateProjectPayload(parsed.data);
    if (!data) return json({error:"invalid_input"},400);
    const id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO elevator_projects(id,user_id,name,category,specs,schema_version,revision) VALUES(?,?,?,?,?,?,1)").bind(id,user.id,data.name,data.category,JSON.stringify(data.specs),data.schemaVersion).run();
    const row=await env.DB.prepare("SELECT id,name,category,specs,user_id,created_at,updated_at,schema_version,revision FROM elevator_projects WHERE id=? AND user_id=?").bind(id,user.id).first();
    return json(projectRecord(row),201);
  }
  const projectMatch=path.match(/^\/api\/projects\/([\w-]+)$/);
  if (projectMatch) {
    const id=projectMatch[1];
    const access=await env.DB.prepare("SELECT p.id,p.name,p.category,p.specs,p.user_id,p.created_at,p.updated_at,p.schema_version,p.revision,CASE WHEN p.user_id=? THEN 'owner' WHEN ?='admin' THEN 'admin' ELSE a.access_level END AS access_level FROM elevator_projects p LEFT JOIN project_partner_assignments a ON a.project_id=p.id AND a.partner_user_id=? WHERE p.id=? AND (p.user_id=? OR ?='admin' OR a.partner_user_id=?)").bind(user.id,user.is_owner?"admin":user.role,user.id,id,user.id,user.is_owner?"admin":user.role,user.id).first();
    if (request.method==="GET") return access ? json(projectRecord(access)) : json({error:"not_found"},404);
    if (request.method==="PUT") {
      if(!access)return json({error:"not_found"},404);
      if(access.access_level==="view")return json({error:"project_read_only"},403);
      const parsed=await readProjectBody(request);
      if (parsed.error) return json({error:parsed.error},parsed.error==="payload_too_large" ? 413 : 400);
      const data=validateProjectPayload(parsed.data);
      if (!data) return json({error:"invalid_input"},400);
      const expectedRevision=parsed.data.expectedRevision;
      if (expectedRevision!==undefined && (!Number.isInteger(expectedRevision) || expectedRevision<1)) return json({error:"invalid_revision"},400);
      const expected=expectedRevision===undefined ? null : expectedRevision;
      const result=await env.DB.prepare("UPDATE elevator_projects SET name=?,category=?,specs=?,schema_version=?,revision=revision+1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND (?='admin' OR user_id=? OR EXISTS(SELECT 1 FROM project_partner_assignments a WHERE a.project_id=elevator_projects.id AND a.partner_user_id=? AND a.access_level='edit')) AND (? IS NULL OR revision=?)").bind(data.name,data.category,JSON.stringify(data.specs),data.schemaVersion,id,user.is_owner?"admin":user.role,user.id,user.id,expected,expected).run();
      if (!result.meta.changes) {
        const current=await env.DB.prepare("SELECT revision FROM elevator_projects WHERE id=?").bind(id).first();
        return current ? json({error:"revision_conflict",currentRevision:Number(current.revision||1)},409) : json({error:"not_found"},404);
      }
      const row=await env.DB.prepare("SELECT id,name,category,specs,user_id,created_at,updated_at,schema_version,revision FROM elevator_projects WHERE id=?").bind(id).first();
      return json(projectRecord(row));
    }
    if (request.method==="DELETE") {
      if(!access)return json({error:"not_found"},404);
      if(access.access_level!=="owner"&&access.access_level!=="admin")return json({error:"forbidden"},403);
      const result=await env.DB.prepare("DELETE FROM elevator_projects WHERE id=? AND (user_id=? OR ?='admin')").bind(id,user.id,user.is_owner?"admin":user.role).run();
      return result.meta.changes ? json({ok:true}) : json({error:"not_found"},404);
    }
  }
  if (request.method==="POST" && path==="/api/price-inquiries") return createPriceInquiry(request,env,user);
  if (request.method==="GET" && path==="/api/price-inquiries") return json({inquiries:await listPriceInquiries(env,user)});
  if (request.method==="GET" && path==="/api/quotations") return json({quotations:await listQuotations(env,user)});
  if (request.method==="GET" && path==="/api/orders") return json({orders:await listOrders(env,user)});
  if (request.method==="POST" && path==="/api/after-sales-services") return createAfterSalesService(request,env,user);
  if (request.method==="GET" && path==="/api/after-sales-services") return json({services:await listAfterSalesServices(env,user)});
  if (request.method==="GET" && path==="/api/admin/price-inquiries") {
  if(!user.is_owner)return json({error:"forbidden"},403);
    return json({inquiries:await listPriceInquiries(env,{...user,role:"admin",is_admin:true})});
  }
  const inquiryStatusPrefix="/api/admin/price-inquiries/";
  if(request.method==="POST"&&path.startsWith(inquiryStatusPrefix)&&path.endsWith("/status")){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const data=await bodyJson(request),id=path.slice(inquiryStatusPrefix.length,-"/status".length);
    return updateBusinessStatus(env,user,"price_inquiries",id,String(data?.status||""),["new","quoted","closed"],"price_inquiry");
  }
  const quoteCreatePrefix="/api/admin/price-inquiries/";
  if(request.method==="POST"&&path.startsWith(quoteCreatePrefix)&&path.endsWith("/quotation")){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const id=path.slice(quoteCreatePrefix.length,-"/quotation".length);
    return createQuotation(request,env,user,id);
  }
  if(request.method==="POST"&&path==="/api/admin/quotations"){
    if(!user.is_owner)return json({error:"forbidden"},403);
    return createStandaloneQuotation(request,env,user);
  }
  const quotationActionParts=path.startsWith("/api/quotations/")?path.slice("/api/quotations/".length).split("/") : [];
  if(request.method==="POST"&&quotationActionParts.length===2&&/^[a-f0-9-]{16,64}$/i.test(quotationActionParts[0])&&["accept","reject"].includes(quotationActionParts[1]))return respondToQuotation(request,env,user,quotationActionParts[0],quotationActionParts[1]==="accept");
  if(request.method==="GET"&&path==="/api/admin/orders"){
  if(!user.is_owner)return json({error:"forbidden"},403);
    return json({orders:await listOrders(env,{...user,role:"admin",is_admin:true})});
  }
  const orderStatusPrefix="/api/admin/orders/";
  if(request.method==="POST"&&path.startsWith(orderStatusPrefix)&&path.endsWith("/status")){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const data=await bodyJson(request),id=path.slice(orderStatusPrefix.length,-"/status".length);
    return updateBusinessStatus(env,user,"orders",id,String(data?.status||""),["pending","confirmed","in_progress","completed","cancelled"],"order");
  }
  if(request.method==="GET"&&path==="/api/admin/after-sales-services"){
  if(!user.is_owner)return json({error:"forbidden"},403);
    return json({services:await listAfterSalesServices(env,{...user,role:"admin",is_admin:true})});
  }
  const serviceStatusPrefix="/api/admin/after-sales-services/";
  if(request.method==="POST"&&path.startsWith(serviceStatusPrefix)&&path.endsWith("/status")){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const data=await bodyJson(request),id=path.slice(serviceStatusPrefix.length,-"/status".length);
    return updateBusinessStatus(env,user,"after_sales_services",id,String(data?.status||""),["new","scheduled","in_progress","completed","closed"],"after_sales_service");
  }
  if (request.method==="GET" && path==="/api/admin/partners") {
  if(!user.is_owner)return json({error:"forbidden"},403);
    const rows=await env.DB.prepare("SELECT pa.user_id,u.email,u.full_name,u.phone,pa.company_name,pa.specialty,pa.experience,pa.status,pa.review_note,pa.created_at,pa.updated_at FROM partner_applications pa JOIN users u ON u.id=pa.user_id ORDER BY CASE pa.status WHEN 'pending' THEN 0 ELSE 1 END,pa.created_at DESC LIMIT 300").all();
    return json({partners:rows.results||[]});
  }
  const partnerStatusMatch=path.match(/^\/api\/admin\/partners\/([a-f0-9-]{16,64})\/status$/i);
  if(request.method==="POST"&&partnerStatusMatch){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const targetId=partnerStatusMatch[1],data=await bodyJson(request),status=String(data?.status||""),reviewNote=String(data?.reviewNote||"").trim().slice(0,1000);
    if(!["approved","rejected"].includes(status))return json({error:"invalid_status"},400);
    const current=await env.DB.prepare("SELECT status FROM partner_applications WHERE user_id=?").bind(targetId).first();
    if(!current)return json({error:"not_found"},404);
    await env.DB.batch([
      env.DB.prepare("UPDATE partner_applications SET status=?,review_note=?,reviewed_by=?,reviewed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE user_id=?").bind(status,reviewNote||null,user.id,targetId),
      env.DB.prepare("UPDATE users SET role=CASE WHEN ?='approved' THEN 'partner' ELSE role END,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status,targetId)
    ]);
    await env.DB.prepare("INSERT INTO admin_audit_log(actor_id,target_user_id,action,old_value,new_value) VALUES(?,?,?,?,?)").bind(user.id,targetId,"partner_application_review",current.status,status).run();
    return json({ok:true,user_id:targetId,status});
  }
  if(request.method==="GET"&&path==="/api/admin/project-assignments"){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const rows=await env.DB.prepare("SELECT a.project_id,a.partner_user_id,a.access_level,a.created_at,u.full_name,u.email FROM project_partner_assignments a JOIN users u ON u.id=a.partner_user_id ORDER BY a.created_at DESC").all();
    return json({assignments:rows.results||[]});
  }
  const projectAssignmentMatch=path.match(/^\/api\/admin\/projects\/([a-f0-9-]{16,64})\/assignments$/i);
  if(request.method==="POST"&&projectAssignmentMatch){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const projectId=projectAssignmentMatch[1],data=await bodyJson(request),partnerId=String(data?.partnerUserId||""),accessLevel=String(data?.accessLevel||"view");
    if(!/^[a-f0-9-]{16,64}$/i.test(partnerId)||!["view","edit"].includes(accessLevel))return json({error:"invalid_input"},400);
    const [project,partner]=await Promise.all([
      env.DB.prepare("SELECT id FROM elevator_projects WHERE id=?").bind(projectId).first(),
      env.DB.prepare("SELECT u.id FROM users u JOIN partner_applications pa ON pa.user_id=u.id WHERE u.id=? AND u.role='partner' AND pa.status='approved'").bind(partnerId).first()
    ]);
    if(!project||!partner)return json({error:"project_or_approved_partner_not_found"},404);
    await env.DB.prepare("INSERT INTO project_partner_assignments(project_id,partner_user_id,assigned_by,access_level) VALUES(?,?,?,?) ON CONFLICT(project_id,partner_user_id) DO UPDATE SET assigned_by=excluded.assigned_by,access_level=excluded.access_level").bind(projectId,partnerId,user.id,accessLevel).run();
    return json({ok:true,project_id:projectId,partner_user_id:partnerId,access_level:accessLevel});
  }
  const assignmentDeleteMatch=path.match(/^\/api\/admin\/projects\/([a-f0-9-]{16,64})\/assignments\/([a-f0-9-]{16,64})$/i);
  if(request.method==="DELETE"&&assignmentDeleteMatch){
  if(!user.is_owner)return json({error:"forbidden"},403);
    const result=await env.DB.prepare("DELETE FROM project_partner_assignments WHERE project_id=? AND partner_user_id=?").bind(assignmentDeleteMatch[1],assignmentDeleteMatch[2]).run();
    return json({ok:true,removed:Number(result.meta.changes||0)});
  }
  if (request.method==="GET" && path==="/api/admin/public-messages") {
    if(!user.is_owner)return json({error:"forbidden"},403);
    return listAdminPublicMessages(request,env);
  }
  const publicMessageDetailMatch=path.match(/^\/api\/admin\/public-messages\/([a-f0-9-]{16,64})$/i);
  if(request.method==="GET"&&publicMessageDetailMatch) {
    if(!user.is_owner)return json({error:"forbidden"},403);
    return getAdminPublicMessage(env,publicMessageDetailMatch[1]);
  }
  const publicMessageReplyMatch=path.match(/^\/api\/admin\/public-messages\/([a-f0-9-]{16,64})\/replies$/i);
  if(request.method==="POST"&&publicMessageReplyMatch) {
    if(!user.is_owner)return json({error:"forbidden"},403);
    return replyToAdminPublicMessage(request,env,user,publicMessageReplyMatch[1]);
  }
  const publicMessagePrefix="/api/admin/public-messages/";
  if(request.method==="POST" && path.startsWith(publicMessagePrefix) && path.endsWith("/status")) {
    if(!user.is_owner)return json({error:"forbidden"},403);
    const id=path.slice(publicMessagePrefix.length,-"/status".length);
    return updatePublicMessageStatus(request,env,user,id);
  }
  if (request.method==="GET" && path==="/api/admin/consultations") {
    if (!user.is_owner) return json({error:"forbidden"},403);
    return listAdminConsultations(request,env);
  }
  const consultationStatusPrefix="/api/admin/consultations/";
  if (request.method==="POST" && path.startsWith(consultationStatusPrefix) && path.endsWith("/status")) {
    if (!user.is_owner) return json({error:"forbidden"},403);
    const id=path.slice(consultationStatusPrefix.length,-"/status".length);
    return updateConsultationStatus(request,env,user,id);
  }
  if (request.method==="GET" && path==="/api/admin/customers") {
    if (!user.is_owner) return json({error:"forbidden"},403);
    const rows=await env.DB.prepare("SELECT id AS user_id,full_name,email,phone,created_at FROM users WHERE role='customer' ORDER BY full_name COLLATE NOCASE,email LIMIT 1000").all();
    return json({customers:rows.results||[]});
  }
  if (request.method==="GET" && path==="/api/admin/users") {
    if (!user.is_owner) return json({error:"forbidden"},403);
    const rows=await env.DB.prepare("SELECT u.id AS user_id,u.email,u.full_name,u.phone,u.role,u.is_admin,u.created_at,pa.status AS partner_status FROM users u LEFT JOIN partner_applications pa ON pa.user_id=u.id ORDER BY u.created_at DESC").all();
    return json({users:rows.results||[]});
  }
  const roleMatch=path.startsWith("/api/admin/users/") && path.endsWith("/role") ? path.slice("/api/admin/users/".length,-"/role".length) : "";
  if (request.method==="POST" && roleMatch) {
    if (!user.is_owner) return json({error:"forbidden"},403);
    const data=await bodyJson(request);
    const role=String(data?.role||"");
    if (!["customer","partner","admin"].includes(role)) return json({error:"invalid_role"},400);
    const targetId=roleMatch;
    if(targetId===user.id)return json({error:"self_role_change_forbidden"},409);
    const target=await env.DB.prepare("SELECT id,role FROM users WHERE id=?").bind(targetId).first();
    if (!target) return json({error:"not_found"},404);
    if(role==="admin" && targetId!==String(env.ADMIN_OWNER_USER_ID||"")) return json({error:"forbidden"},403);
    const changed=await env.DB.prepare("UPDATE users SET role=?,is_admin=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND (?='admin' OR role!='admin' OR (SELECT COUNT(*) FROM users WHERE role='admin')>1)").bind(role,role==="admin"?1:0,targetId,role).run();
    if(role==="partner") await env.DB.prepare("INSERT INTO partner_applications(user_id,specialty,status) VALUES(?,?,?) ON CONFLICT(user_id) DO NOTHING").bind(targetId,"General elevator services","pending").run();
    if (!changed.meta.changes) return json({error:"last_admin_required"},409);
    await env.DB.prepare("INSERT INTO admin_audit_log(actor_id,target_user_id,action,old_value,new_value) VALUES(?,?,?,?,?)").bind(user.id,targetId,"role_changed",target.role||"customer",role).run();
    return json({ok:true,user_id:targetId,role,is_admin:role==="admin"});
  }
  return json({error:"not_found"},404);
}
export default {
  async scheduled(controller,env,ctx) {
    ctx.waitUntil(runPricingAgent(env,{trigger:"scheduled"}));
  },
  async fetch(request,env) {
    try {
      const response=await handle(request,env);
      const headers=new Headers(response.headers);
      for (const [key,value] of Object.entries(corsHeaders(request,env))) headers.set(key,value);
      headers.set("x-content-type-options","nosniff");
      headers.set("referrer-policy","same-origin");
      headers.set("x-frame-options","DENY");
      headers.set("strict-transport-security","max-age=31536000; includeSubDomains");
      return new Response(response.body,{status:response.status,headers});
    } catch (error) {
      console.error("API request failed",error);
      return json({error:"internal_error"},500);
    }
  }
};