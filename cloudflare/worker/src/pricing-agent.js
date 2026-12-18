const GROUPS = new Set(["steel","copper_cables","motors_drives","controls_electrical","doors_cabins_rails","currency_imports","labor_service","transport_overhead_profit"]);
const CURRENCIES = new Set(["IRT","IRR","USD","EUR"]);
const APPROVED_SOURCE_HOSTS = new Set(["iranfelez.net","arznab.com","persianapi.com","ahanjan.com","nabzemes.com","alanchand.com","barghsan.com","noorcable.com","ef-delta.com","marketban.com","ime.co.ir","ice.ir","nerkhara.com","cbi.ir"]);
const json = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const nowIso=()=>new Date().toISOString();
const uuid=()=>crypto.randomUUID();
function validSourceUrl(value) {
  try {
    const url=new URL(String(value||""));
    return url.protocol==="https:" && !url.username && !url.password && (url.port===""||url.port==="443") && [...APPROVED_SOURCE_HOSTS].some(host=>url.hostname===host||url.hostname.endsWith("."+host)) ? url.toString() : "";
  } catch { return ""; }
}
function readPath(value,path) {
  if(typeof path!=="string"||!path||path.length>180||! /^[A-Za-z0-9_.$\[\]-]+$/.test(path))return undefined;
  return path.replace(/\[(\d+)\]/g,".$1").split(".").filter(Boolean).reduce((current,key)=>current==null?undefined:current[key],value);
}
function validateMapping(mapping) {
  if(!mapping||typeof mapping!=="object"||Array.isArray(mapping))return false;
  return ["itemsPath","itemKeyPath","namePath","pricePath","unitPath","currencyPath"].every(key=>typeof mapping[key]==="string"&&mapping[key].length<=180) && (mapping.includeItemKeys===undefined || (Array.isArray(mapping.includeItemKeys)&&mapping.includeItemKeys.length<=200&&mapping.includeItemKeys.every(key=>typeof key==="string"&&/^[a-zA-Z0-9._:-]{1,100}$/.test(key))));
}
function normalizeCandidate(raw,mapping,source,runId,observedAt) {
  if(mapping.stalePath && readPath(raw,mapping.stalePath)===true)return null;
  const itemKey=String(readPath(raw,mapping.itemKeyPath)||"").trim();
  const itemName=String(readPath(raw,mapping.namePath)||"").trim();
  const price=Number(readPath(raw,mapping.pricePath));
  const unit=String(readPath(raw,mapping.unitPath)||"").trim();
  const currency=String(readPath(raw,mapping.currencyPath)||"").trim().toUpperCase();
  const publishedRaw=mapping.publishedAtPath?readPath(raw,mapping.publishedAtPath):null;
  const published=publishedRaw?new Date(publishedRaw):null;
  if(!/^[a-zA-Z0-9._:-]{1,100}$/.test(itemKey)||!itemName||itemName.length>240||!Number.isFinite(price)||price<=0||price>1e15||!unit||unit.length>40||!CURRENCIES.has(currency))return null;
  if(published&&Number.isNaN(published.getTime()))return null;
  if(published&&Date.now()-published.getTime()>72*60*60*1000)return null;
  return {id:uuid(),runId,sourceId:source.id,itemKey,itemName,price,currency,unit,publishedAt:published?published.toISOString():null,observedAt,sourceUrl:source.endpoint_url};
}
async function collectFromSource(source,env,runId) {
  const endpoint=validSourceUrl(source.endpoint_url);
  const mapping=JSON.parse(source.mapping_json);
  if(!endpoint||!validateMapping(mapping))throw new Error("invalid_source_configuration");
  const headers={accept:"application/json"};
  if(source.auth_secret_name) {
    if(!/^[A-Z][A-Z0-9_]{2,63}$/.test(source.auth_secret_name))throw new Error("invalid_secret_binding_name");
    const token=String(env[source.auth_secret_name]||"");
    if(!token)throw new Error("source_secret_not_configured");
    headers.authorization="Bearer "+token;
  }
  const response=await fetch(endpoint,{headers,redirect:"manual",signal:AbortSignal.timeout(10000)});
  // Workers fetch supports only follow/manual here. Reject redirects explicitly so an approved
  // HTTPS source cannot redirect the agent to an unapproved host or downgrade transport.
  if(response.status>=300&&response.status<400)throw new Error("source_redirect_rejected");
  if(!response.ok)throw new Error("source_http_"+response.status);
  const type=response.headers.get("content-type")||"";
  if(!type.toLowerCase().includes("json"))throw new Error("source_not_json");
  const raw=await response.text();
  if(new TextEncoder().encode(raw).byteLength>1024*1024)throw new Error("source_payload_too_large");
  let payload;
  try { payload=JSON.parse(raw); } catch { throw new Error("source_invalid_json"); }
  const rows=readPath(payload,mapping.itemsPath);
  if(!Array.isArray(rows)||rows.length>2000)throw new Error("source_items_invalid");
  const observedAt=nowIso();
  return rows.filter(row=>!Array.isArray(mapping.includeItemKeys)||mapping.includeItemKeys.includes(String(readPath(row,mapping.itemKeyPath)||""))).map(row=>normalizeCandidate(row,mapping,source,runId,observedAt)).filter(Boolean);
}
async function finalizeConsensus(env,runId) {
  const result=await env.DB.prepare("SELECT o.*,s.reliability_score,s.auto_accept,s.group_key AS source_group_key FROM pricing_observations o JOIN pricing_sources s ON s.id=o.source_id WHERE o.run_id=? AND o.status='pending'").bind(runId).all();
  const byKey=new Map();
  for(const row of result.results||[]) {
    const key=row.item_key+"|"+row.currency+"|"+row.unit;
    if(!byKey.has(key))byKey.set(key,[]);
    byKey.get(key).push(row);
  }
  let accepted=0,pending=0;
  for(const rows of byKey.values()) {
    const sources=new Set(rows.map(row=>row.source_id));
    const prices=rows.map(row=>Number(row.price)).sort((a,b)=>a-b);
    const spread=prices.length>1?(prices[prices.length-1]-prices[0])/prices[0]*100:Infinity;
    const item=await env.DB.prepare("SELECT * FROM pricing_items WHERE item_key=?").bind(rows[0].item_key).first();
    const eligible=Boolean(item?.auto_update_enabled)&&sources.size>=2&&rows.every(row=>Number(row.reliability_score)>=80&&Boolean(row.auto_accept)&&Boolean(row.source_published_at)&&row.source_group_key===item.group_key)&&spread<=5&&rows.every(row=>row.currency===item.currency&&row.unit===item.unit);
    const median=prices.length%2?prices[(prices.length-1)/2]:(prices[prices.length/2-1]+prices[prices.length/2])/2;
    const change=item?.accepted_price?Math.abs(median-Number(item.accepted_price))/Number(item.accepted_price)*100:0;
    if(eligible&&change<=Number(item.max_change_percent||20)) {
      const sourceIds=[...sources];
      await env.DB.batch([
        env.DB.prepare("UPDATE pricing_items SET accepted_price=?,last_updated_at=?,updated_at=? WHERE item_key=?").bind(median,nowIso(),nowIso(),item.item_key),
        env.DB.prepare("INSERT INTO pricing_price_history(id,item_key,price,currency,unit,source_ids_json,accepted_by,accepted_at) VALUES(?,?,?,?,?,?,NULL,?)").bind(uuid(),item.item_key,median,item.currency,item.unit,JSON.stringify(sourceIds),nowIso()),
        env.DB.prepare("UPDATE pricing_observations SET status='accepted',review_note='automatic_consensus' WHERE run_id=? AND item_key=? AND status='pending'").bind(runId,item.item_key)
      ]);
      if(item.equipment_price_id&&item.currency==="IRT") {
        await env.DB.prepare("UPDATE equipment_prices SET price_toman=?,updated_at=? WHERE id=? AND auto_price_item_key=?").bind(Math.round(median),nowIso(),item.equipment_price_id,item.item_key).run();
      }
      accepted+=rows.length;
    } else {
      pending+=rows.length;
      if(eligible&&change>Number(item.max_change_percent||20)) {
        await env.DB.prepare("UPDATE pricing_observations SET review_note='change_exceeds_guardrail' WHERE run_id=? AND item_key=? AND status='pending'").bind(runId,item.item_key).run();
      }
    }
  }
  return {accepted,pending};
}
export async function runPricingAgent(env,{trigger="scheduled"}={}) {
  const runId=uuid(),startedAt=nowIso();
  await env.DB.prepare("INSERT INTO pricing_runs(id,trigger_type,status,started_at) VALUES(?,?,?,?)").bind(runId,trigger,"running",startedAt).run();
  const sources=await env.DB.prepare("SELECT * FROM pricing_sources WHERE enabled=1 ORDER BY group_key,provider_name LIMIT 40").all();
  let fetched=0,errors=0,checked=0;
  const sourceResults=[];
  for(const source of sources.results||[]) {
    checked++;
    try {
      const candidates=await collectFromSource(source,env,runId);
      if(candidates.length) {
        const statements=candidates.map(item=>env.DB.prepare("INSERT INTO pricing_observations(id,run_id,source_id,item_key,item_name,price,currency,unit,source_published_at,observed_at,source_url,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'pending')").bind(item.id,item.runId,item.sourceId,item.itemKey,item.itemName,item.price,item.currency,item.unit,item.publishedAt,item.observedAt,item.sourceUrl));
        for(let i=0;i<statements.length;i+=50)await env.DB.batch(statements.slice(i,i+50));
      }
      fetched+=candidates.length;
      await env.DB.prepare("UPDATE pricing_sources SET last_checked_at=?,last_success_at=?,last_error=NULL,updated_at=? WHERE id=?").bind(nowIso(),nowIso(),nowIso(),source.id).run();
      sourceResults.push({source_id:source.id,provider:source.provider_name,status:"ok",items:candidates.length});
    } catch(error) {
      errors++;
      const reason=String(error?.message||"source_error").slice(0,160);
      await env.DB.prepare("UPDATE pricing_sources SET last_checked_at=?,last_error=?,updated_at=? WHERE id=?").bind(nowIso(),reason,nowIso(),source.id).run();
      sourceResults.push({source_id:source.id,provider:source.provider_name,status:"error",reason});
    }
  }
  const consensus=await finalizeConsensus(env,runId);
  const status=errors?(checked===errors?"failed":"partial"):"completed";
  const summary={sources:sourceResults,groups:[...GROUPS],note:checked?"Only exact item-key, currency and unit matches can be auto-accepted; two independent high-reliability sources must agree within 5%.":"No verified source has been enabled yet. No market prices were changed."};
  await env.DB.prepare("UPDATE pricing_runs SET status=?,completed_at=?,checked_sources=?,fetched_count=?,accepted_count=?,pending_count=?,error_count=?,summary_json=? WHERE id=?").bind(status,nowIso(),checked,fetched,consensus.accepted,consensus.pending,errors,JSON.stringify(summary),runId).run();
  return {run_id:runId,status,checked_sources:checked,fetched_count:fetched,...consensus,error_count:errors,summary};
}
export async function handlePricingAdminRoute(request,env,user,path) {
  if(!path.startsWith("/api/admin/pricing"))return null;
  if(!user?.is_owner)return json({error:"forbidden"},403);
  if(path==="/api/admin/pricing"&&request.method==="GET") {
    const [items,sources,runs,pending]=await Promise.all([
      env.DB.prepare("SELECT group_key,COUNT(*) AS items,SUM(CASE WHEN auto_update_enabled=1 THEN 1 ELSE 0 END) AS automatic, SUM(CASE WHEN accepted_price IS NOT NULL THEN 1 ELSE 0 END) AS priced FROM pricing_items GROUP BY group_key").all(),
      env.DB.prepare("SELECT COUNT(*) AS total,SUM(enabled) AS enabled FROM pricing_sources").first(),
      env.DB.prepare("SELECT * FROM pricing_runs ORDER BY started_at DESC LIMIT 10").all(),
      env.DB.prepare("SELECT COUNT(*) AS total FROM pricing_observations WHERE status='pending'").first()
    ]);
    return json({groups:[...GROUPS],items:items.results||[],sources:sources||{total:0,enabled:0},runs:runs.results||[],pending:pending?.total||0,schedule:"daily 07:30 UTC (11:00 Asia/Tehran)"});
  }
  if(path==="/api/admin/pricing/items"&&request.method==="GET") {
    const rows=await env.DB.prepare("SELECT * FROM pricing_items ORDER BY group_key,name_fa").all();
    return json({items:rows.results||[]});
  }
  if(path==="/api/admin/pricing/items"&&(request.method==="POST"||request.method==="PUT")) {
    const data=await request.json().catch(()=>null);
    const itemKey=String(data?.item_key||"").trim(),group=String(data?.group_key||""),name=String(data?.name_fa||"").trim(),unit=String(data?.unit||"").trim(),currency=String(data?.currency||"IRT").toUpperCase();
    const price=data?.accepted_price===null||data?.accepted_price===""||data?.accepted_price===undefined?null:Number(data.accepted_price);
    const linked=String(data?.equipment_price_id||"").trim()||null;
    if(!/^[a-zA-Z0-9._:-]{1,100}$/.test(itemKey)||!GROUPS.has(group)||name.length<2||name.length>240||!unit||unit.length>40||!CURRENCIES.has(currency)||!(price===null||(Number.isFinite(price)&&price>=0))||!(data?.max_change_percent===undefined||(Number.isFinite(Number(data.max_change_percent))&&Number(data.max_change_percent)>=0&&Number(data.max_change_percent)<=500)))return json({error:"invalid_input"},400);
    if(linked)await env.DB.prepare("UPDATE equipment_prices SET auto_price_item_key=? WHERE id=?").bind(itemKey,linked).run();
    else await env.DB.prepare("UPDATE equipment_prices SET auto_price_item_key=NULL WHERE auto_price_item_key=?").bind(itemKey).run();
    await env.DB.prepare("INSERT INTO pricing_items(item_key,group_key,name_fa,brand,model,unit,currency,accepted_price,equipment_price_id,auto_update_enabled,max_change_percent,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(item_key) DO UPDATE SET group_key=excluded.group_key,name_fa=excluded.name_fa,brand=excluded.brand,model=excluded.model,unit=excluded.unit,currency=excluded.currency,accepted_price=excluded.accepted_price,equipment_price_id=excluded.equipment_price_id,auto_update_enabled=excluded.auto_update_enabled,max_change_percent=excluded.max_change_percent,updated_at=excluded.updated_at").bind(itemKey,group,name,String(data?.brand||"")||null,String(data?.model||"")||null,unit,currency,price,linked, data?.auto_update_enabled?1:0,Number(data?.max_change_percent??20),nowIso()).run();
    return json({ok:true,item_key:itemKey},request.method==="POST"?201:200);
  }
  if(path==="/api/admin/pricing/sources"&&request.method==="GET") {
    const rows=await env.DB.prepare("SELECT id,provider_name,group_key,adapter_key,endpoint_url,mapping_json,reliability_score,enabled,auto_accept,auth_secret_name,last_checked_at,last_success_at,last_error,created_at,updated_at FROM pricing_sources ORDER BY group_key,provider_name").all();
    return json({sources:rows.results||[]});
  }
  if(path==="/api/admin/pricing/sources"&&(request.method==="POST"||request.method==="PUT")) {
    const data=await request.json().catch(()=>null),id=String(data?.id||uuid()),provider=String(data?.provider_name||"").trim(),group=String(data?.group_key||""),endpoint=validSourceUrl(data?.endpoint_url),mapping=data?.mapping,secretName=String(data?.auth_secret_name||"").trim()||null;
    if(provider.length<2||provider.length>160||!GROUPS.has(group)||!endpoint||!validateMapping(mapping)||(secretName&&!/^[A-Z][A-Z0-9_]{2,63}$/.test(secretName)))return json({error:"invalid_source_configuration"},400);
    const score=Math.max(0,Math.min(100,Math.trunc(Number(data?.reliability_score??50))));
    await env.DB.prepare("INSERT INTO pricing_sources(id,provider_name,group_key,adapter_key,endpoint_url,mapping_json,reliability_score,enabled,auto_accept,auth_secret_name,updated_at) VALUES(?,?,?,'json_api',?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET provider_name=excluded.provider_name,group_key=excluded.group_key,endpoint_url=excluded.endpoint_url,mapping_json=excluded.mapping_json,reliability_score=excluded.reliability_score,enabled=excluded.enabled,auto_accept=excluded.auto_accept,auth_secret_name=excluded.auth_secret_name,updated_at=excluded.updated_at").bind(id,provider,group,endpoint,JSON.stringify(mapping),score,data?.enabled?1:0,data?.auto_accept?1:0,secretName,nowIso()).run();
    return json({ok:true,id},request.method==="POST"?201:200);
  }
  if(path==="/api/admin/pricing/runs"&&request.method==="GET") {
    const rows=await env.DB.prepare("SELECT * FROM pricing_runs ORDER BY started_at DESC LIMIT 50").all();
    return json({runs:rows.results||[]});
  }
  if(path==="/api/admin/pricing/observations"&&request.method==="GET") {
    const status=new URL(request.url).searchParams.get("status")||"pending";
    if(!["pending","accepted","rejected"].includes(status))return json({error:"invalid_status"},400);
    const rows=await env.DB.prepare("SELECT o.*,s.provider_name FROM pricing_observations o JOIN pricing_sources s ON s.id=o.source_id WHERE o.status=? ORDER BY o.observed_at DESC LIMIT 300").bind(status).all();
    return json({observations:rows.results||[]});
  }
  const review=path.match(/^\/api\/admin\/pricing\/observations\/([a-f0-9-]{36})\/review$/i);
  if(review&&request.method==="POST") {
    const data=await request.json().catch(()=>null),decision=String(data?.decision||""),note=String(data?.note||"").slice(0,500);
    if(!["accept","reject"].includes(decision))return json({error:"invalid_decision"},400);
    const observation=await env.DB.prepare("SELECT * FROM pricing_observations WHERE id=? AND status='pending'").bind(review[1]).first();
    if(!observation)return json({error:"not_found_or_reviewed"},404);
    if(decision==="accept") {
      const item=await env.DB.prepare("SELECT * FROM pricing_items WHERE item_key=?").bind(observation.item_key).first();
      if(!item||item.currency!==observation.currency||item.unit!==observation.unit)return json({error:"catalog_item_mismatch"},409);
      await env.DB.batch([
        env.DB.prepare("UPDATE pricing_items SET accepted_price=?,last_updated_at=?,updated_at=? WHERE item_key=?").bind(observation.price,nowIso(),nowIso(),item.item_key),
        env.DB.prepare("INSERT INTO pricing_price_history(id,item_key,price,currency,unit,source_ids_json,accepted_by,accepted_at) VALUES(?,?,?,?,?,?,?,?)").bind(uuid(),item.item_key,observation.price,observation.currency,observation.unit,JSON.stringify([observation.source_id]),user.id,nowIso()),
        env.DB.prepare("UPDATE pricing_observations SET status='accepted',review_note=?,reviewed_by=?,reviewed_at=? WHERE id=?").bind(note||"admin_approved",user.id,nowIso(),observation.id)
      ]);
      if(item.equipment_price_id&&observation.currency==="IRT")await env.DB.prepare("UPDATE equipment_prices SET price_toman=?,updated_at=? WHERE id=? AND auto_price_item_key=?").bind(Math.round(observation.price),nowIso(),item.equipment_price_id,item.item_key).run();
    } else {
      await env.DB.prepare("UPDATE pricing_observations SET status='rejected',review_note=?,reviewed_by=?,reviewed_at=? WHERE id=?").bind(note||"admin_rejected",user.id,nowIso(),observation.id).run();
    }
    return json({ok:true,id:observation.id,status:decision==="accept"?"accepted":"rejected"});
  }
  if(path==="/api/admin/pricing/run"&&request.method==="POST")return json(await runPricingAgent(env,{trigger:"manual"}));
  return json({error:"not_found"},404);
}
