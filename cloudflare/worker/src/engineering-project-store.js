const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const CHUNK_BYTES = 24 * 1024;
const MAX_CHUNKS = 256;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const json = (data, status=200) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const hex = bytes => [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,"0")).join("");
const sha256 = async bytes => hex(await crypto.subtle.digest("SHA-256", bytes));
const toBase64 = bytes => {
  let binary = "";
  for (let i=0;i<bytes.length;i+=0x8000) binary += String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));
  return btoa(binary);
};
const fromBase64 = value => {
  const binary=atob(value), bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  return bytes;
};
async function readJson(request) {
  if (!(request.headers.get("content-type")||"").includes("application/json")) return {error:"invalid_content_type"};
  const maxBytes=MAX_DOCUMENT_BYTES+2*1024*1024;
  const declared=Number(request.headers.get("content-length")||0);
  if(declared>maxBytes)return {error:"payload_too_large"};
  if(!request.body)return {error:"invalid_json"};
  const reader=request.body.getReader(),parts=[];
  let total=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>maxBytes){await reader.cancel();return {error:"payload_too_large"};}
      parts.push(value);
    }
  }catch{return {error:"invalid_json"};}
  const bytes=new Uint8Array(total);
  let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
  try{return {data:JSON.parse(decoder.decode(bytes))};}catch{return {error:"invalid_json"};}
}
function validateDocument(data) {
  if(!data||typeof data!=="object"||Array.isArray(data))return null;
  const name=typeof data.name==="string"?data.name.trim():"";
  const document=data.document;
  if(!name||name.length>120||!document||typeof document!=="object"||Array.isArray(document))return null;
  if(document.schemaVersion!==1||!["elevator","escalator"].includes(document.equipmentType))return null;
  if(!document.project||typeof document.project!=="object"||Array.isArray(document.project))return null;
  if(document.project.equipmentType!==document.equipmentType||document.project.schemaVersion!==2||typeof document.project.id!=="string")return null;
  return {name,document,equipmentType:document.equipmentType,schemaVersion:1};
}
async function encodeDocument(document) {
  const bytes=encoder.encode(JSON.stringify(document));
  if(!bytes.length||bytes.length>MAX_DOCUMENT_BYTES)throw new Error("payload_too_large");
  const chunks=[];
  for(let offset=0;offset<bytes.length;offset+=CHUNK_BYTES) {
    const part=bytes.subarray(offset,Math.min(offset+CHUNK_BYTES,bytes.length));
    chunks.push({payload:toBase64(part),hash:await sha256(part)});
  }
  if(chunks.length>MAX_CHUNKS)throw new Error("payload_too_large");
  return {bytes,chunks,hash:await sha256(bytes)};
}
async function readSnapshot(env,project,snapshotId=project.head_snapshot_id) {
  const snapshot=await env.DB.prepare("SELECT id,revision,parent_revision,document_sha256,byte_length,chunk_count,created_at FROM engineering_project_snapshots WHERE id=? AND project_id=? AND user_id=?").bind(snapshotId,project.id,project.user_id).first();
  if(!snapshot)return null;
  const rows=await env.DB.prepare("SELECT chunk_index,chunk_sha256,payload FROM engineering_project_chunks WHERE snapshot_id=? AND project_id=? AND user_id=? ORDER BY chunk_index").bind(snapshot.id,project.id,project.user_id).all();
  if((rows.results||[]).length!==Number(snapshot.chunk_count))throw new Error("snapshot_incomplete");
  const parts=[];
  for(let i=0;i<rows.results.length;i++){
    const row=rows.results[i];
    if(Number(row.chunk_index)!==i)throw new Error("snapshot_corrupt");
    const bytes=fromBase64(row.payload);
    if(await sha256(bytes)!==row.chunk_sha256)throw new Error("snapshot_corrupt");
    parts.push(bytes);
  }
  const bytes=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
  if(bytes.length!==Number(snapshot.byte_length)||await sha256(bytes)!==snapshot.document_sha256)throw new Error("snapshot_corrupt");
  let document;try{document=JSON.parse(decoder.decode(bytes));}catch{throw new Error("snapshot_corrupt");}
  return {id:snapshot.id,revision:Number(snapshot.revision),parentRevision:snapshot.parent_revision===null?null:Number(snapshot.parent_revision),createdAt:snapshot.created_at,document};
}
function projectSummary(row){return {id:row.id,name:row.name,equipmentType:row.equipment_type,schemaVersion:Number(row.schema_version),revision:Number(row.revision),createdAt:row.created_at,updatedAt:row.updated_at,accessLevel:row.access_level||"owner"};}
async function projectAccess(env,id,user){
  const project=await env.DB.prepare("SELECT id,user_id,name,equipment_type,schema_version,revision,head_snapshot_id,created_at,updated_at FROM engineering_projects WHERE id=?").bind(id).first();
  if(!project)return null;
  if(project.user_id===user.id)return {project,accessLevel:"owner"};
  if(user.role!=="partner")return null;
  const assignment=await env.DB.prepare("SELECT access_level FROM engineering_project_partner_assignments WHERE project_id=? AND partner_user_id=?").bind(id,user.id).first();
  return assignment?{project,accessLevel:assignment.access_level}:null;
}
async function saveSnapshot(env,{projectId,userId,revision,parentRevision,name,equipmentType,encoded,create}) {
  const snapshotId=crypto.randomUUID();
  const statements=[];
  if(create) statements.push(env.DB.prepare("INSERT INTO engineering_projects(id,user_id,name,equipment_type,schema_version,revision,head_snapshot_id) VALUES(?,?,?,?,1,1,NULL)").bind(projectId,userId,name,equipmentType));
  statements.push(env.DB.prepare("INSERT INTO engineering_project_snapshots(id,project_id,user_id,revision,parent_revision,document_sha256,byte_length,chunk_count) VALUES(?,?,?,?,?,?,?,?)").bind(snapshotId,projectId,userId,revision,parentRevision,encoded.hash,encoded.bytes.length,encoded.chunks.length));
  for(let i=0;i<encoded.chunks.length;i++){
    const chunk=encoded.chunks[i];
    statements.push(env.DB.prepare("INSERT INTO engineering_project_chunks(snapshot_id,project_id,user_id,chunk_index,chunk_sha256,payload) VALUES(?,?,?,?,?,?)").bind(snapshotId,projectId,userId,i,chunk.hash,chunk.payload));
  }
  if(create) statements.push(env.DB.prepare("UPDATE engineering_projects SET head_snapshot_id=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND user_id=?").bind(snapshotId,projectId,userId));
  else statements.push(env.DB.prepare("UPDATE engineering_projects SET name=?,equipment_type=?,schema_version=1,revision=?,head_snapshot_id=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=? AND user_id=? AND revision=?").bind(name,equipmentType,revision,snapshotId,projectId,userId,parentRevision));
  let results;try{results=await env.DB.batch(statements);}catch(error){if(!create)return false;throw error;}
  if(!create && Number(results[results.length-1]?.meta?.changes||0)!==1){
    await env.DB.prepare("DELETE FROM engineering_project_snapshots WHERE id=? AND project_id=? AND user_id=?").bind(snapshotId,projectId,userId).run();
    return false;
  }
  return snapshotId;
}
export async function handleEngineeringProjectRoute(request,env,user,path) {
  // Owner-only administrative read access to customers' saved CAD projects.
  // Authorization is enforced here, at the API boundary, never in the client.
  if(path==="/api/admin/engineering-projects") {
    if(!user.is_owner)return json({error:"forbidden"},403);
    if(request.method!=="GET")return json({error:"method_not_allowed"},405);
    const rows=await env.DB.prepare("SELECT p.id,p.user_id,p.name,p.equipment_type,p.schema_version,p.revision,p.created_at,p.updated_at,u.full_name AS owner_name,u.email AS owner_email,u.phone AS owner_phone FROM engineering_projects p JOIN users u ON u.id=p.user_id ORDER BY p.updated_at DESC LIMIT 500").all();
    return json({projects:(rows.results||[]).map(row=>({...projectSummary(row),owner:{userId:row.user_id,fullName:row.owner_name,email:row.owner_email,phone:row.owner_phone}}))});
  }
  const adminProjectPrefix="/api/admin/engineering-projects/";
  const adminProjectId=path.startsWith(adminProjectPrefix)?path.slice(adminProjectPrefix.length):"";
  if(adminProjectId && /^[A-Za-z0-9_-]+$/.test(adminProjectId)) {
    if(!user.is_owner)return json({error:"forbidden"},403);
    if(request.method!=="GET")return json({error:"method_not_allowed"},405);
    const id=adminProjectId;
    const row=await env.DB.prepare("SELECT p.id,p.user_id,p.name,p.equipment_type,p.schema_version,p.revision,p.head_snapshot_id,p.created_at,p.updated_at,u.full_name AS owner_name,u.email AS owner_email,u.phone AS owner_phone FROM engineering_projects p JOIN users u ON u.id=p.user_id WHERE p.id=?").bind(id).first();
    if(!row)return json({error:"not_found"},404);
    try {
      const snapshot=await readSnapshot(env,row);
      if(!snapshot)return json({error:"snapshot_missing"},500);
      return json({...projectSummary(row),owner:{userId:row.user_id,fullName:row.owner_name,email:row.owner_email,phone:row.owner_phone},snapshot});
    } catch { return json({error:"snapshot_corrupt"},500); }
  }
  if(path==="/api/admin/engineering-project-assignments"){
    if(!user.is_owner)return json({error:"forbidden"},403);
    if(request.method!=="GET")return json({error:"method_not_allowed"},405);
    const rows=await env.DB.prepare("SELECT a.project_id,a.partner_user_id,a.access_level,a.created_at,p.name AS project_name,u.full_name,u.email FROM engineering_project_partner_assignments a JOIN engineering_projects p ON p.id=a.project_id JOIN users u ON u.id=a.partner_user_id ORDER BY a.created_at DESC").all();
    return json({assignments:rows.results||[]});
  }
  const assignmentMatch=path.match(/^\\/api\\/admin\\/engineering-projects\\/([A-Za-z0-9_-]+)\\/assignments(?:\\/([A-Za-z0-9_-]+))?$/);
  if(assignmentMatch){
    if(!user.is_owner)return json({error:"forbidden"},403);
    const projectId=assignmentMatch[1],partnerId=assignmentMatch[2];
    if(request.method==="POST"&&!partnerId){
      const parsed=await readJson(request);if(parsed.error)return json({error:parsed.error},400);
      const targetId=String(parsed.data?.partnerUserId||""),accessLevel=String(parsed.data?.accessLevel||"view");
      if(!targetId||targetId===user.id||!["view","edit"].includes(accessLevel))return json({error:"invalid_input"},400);
      const [project,partner]=await Promise.all([
        env.DB.prepare("SELECT id FROM engineering_projects WHERE id=?").bind(projectId).first(),
        env.DB.prepare("SELECT u.id FROM users u JOIN partner_applications pa ON pa.user_id=u.id WHERE u.id=? AND u.role='partner' AND pa.status='approved'").bind(targetId).first()
      ]);
      if(!project||!partner)return json({error:"project_or_approved_partner_not_found"},404);
      await env.DB.prepare("INSERT INTO engineering_project_partner_assignments(project_id,partner_user_id,assigned_by,access_level) VALUES(?,?,?,?) ON CONFLICT(project_id,partner_user_id) DO UPDATE SET assigned_by=excluded.assigned_by,access_level=excluded.access_level").bind(projectId,targetId,user.id,accessLevel).run();
      return json({ok:true,projectId,partnerUserId:targetId,accessLevel});
    }
    if(request.method==="DELETE"&&partnerId){
      const result=await env.DB.prepare("DELETE FROM engineering_project_partner_assignments WHERE project_id=? AND partner_user_id=?").bind(projectId,partnerId).run();
      return json({ok:true,removed:Number(result.meta.changes||0)});
    }
    return json({error:"method_not_allowed"},405);
  }
  if(path==="/api/engineering-projects"&&request.method==="GET"){
    if(user.role==="partner"){
      const rows=await env.DB.prepare("SELECT id,name,equipment_type,schema_version,revision,created_at,updated_at,'owner' AS access_level FROM engineering_projects WHERE user_id=? UNION ALL SELECT p.id,p.name,p.equipment_type,p.schema_version,p.revision,p.created_at,p.updated_at,a.access_level FROM engineering_projects p JOIN engineering_project_partner_assignments a ON a.project_id=p.id WHERE a.partner_user_id=? AND p.user_id<>? ORDER BY updated_at DESC").bind(user.id,user.id,user.id).all();
      return json({projects:(rows.results||[]).map(projectSummary)});
    }
    const rows=await env.DB.prepare("SELECT id,name,equipment_type,schema_version,revision,created_at,updated_at,'owner' AS access_level FROM engineering_projects WHERE user_id=? ORDER BY updated_at DESC").bind(user.id).all();
    return json({projects:(rows.results||[]).map(projectSummary)});
  }
  if(path==="/api/engineering-projects"&&request.method==="POST"){
    const parsed=await readJson(request);if(parsed.error)return json({error:parsed.error},parsed.error==="payload_too_large"?413:400);
    const valid=validateDocument(parsed.data);if(!valid)return json({error:"invalid_engineering_document"},400);
    let encoded;try{encoded=await encodeDocument(valid.document);}catch(e){return json({error:e.message==="payload_too_large"?"payload_too_large":"invalid_document"},e.message==="payload_too_large"?413:400);}
    const id=crypto.randomUUID(),snapshotId=await saveSnapshot(env,{projectId:id,userId:user.id,revision:1,parentRevision:null,name:valid.name,equipmentType:valid.equipmentType,encoded,create:true});
    const row=await env.DB.prepare("SELECT id,name,equipment_type,schema_version,revision,created_at,updated_at FROM engineering_projects WHERE id=?").bind(id).first();
    return json({...projectSummary(row),snapshotId},201);
  }
  const versionMatch=path.match(/^\/api\/engineering-projects\/([\w-]+)\/versions(?:\/(\d+))?$/);
  if(versionMatch&&request.method==="GET"){
    const id=versionMatch[1],revision=versionMatch[2];
    const access=await projectAccess(env,id,user);
    if(!access)return json({error:"not_found"},404);
    const project=access.project;
    if(!revision){
      const rows=await env.DB.prepare("SELECT id,revision,parent_revision,document_sha256,byte_length,chunk_count,created_at FROM engineering_project_snapshots WHERE project_id=? AND user_id=? ORDER BY revision DESC").bind(id,user.id).all();
      return json({versions:(rows.results||[]).map(row=>({id:row.id,revision:Number(row.revision),parentRevision:row.parent_revision===null?null:Number(row.parent_revision),sha256:row.document_sha256,byteLength:Number(row.byte_length),chunkCount:Number(row.chunk_count),createdAt:row.created_at}))});
    }
    const selected=await env.DB.prepare("SELECT id FROM engineering_project_snapshots WHERE project_id=? AND user_id=? AND revision=?").bind(id,user.id,Number(revision)).first();
    if(!selected)return json({error:"version_not_found"},404);
    try{const snapshot=await readSnapshot(env,project,selected.id);if(!snapshot)return json({error:"snapshot_missing"},500);return json({projectId:id,snapshot});}
    catch{return json({error:"snapshot_corrupt"},500);}
  }
  const match=path.match(/^\/api\/engineering-projects\/([\w-]+)$/);
  if(!match)return null;
  const id=match[1];
  if(request.method==="GET"){
    const access=await projectAccess(env,id,user);
    if(!access)return json({error:"not_found"},404);
    const row=access.project;
    try{const snapshot=await readSnapshot(env,row);if(!snapshot)return json({error:"snapshot_missing"},500);return json({...projectSummary({...row,access_level:access.accessLevel}),snapshot});}
    catch{return json({error:"snapshot_corrupt"},500);}
  }
  if(request.method==="PUT"){
    const parsed=await readJson(request);if(parsed.error)return json({error:parsed.error},parsed.error==="payload_too_large"?413:400);
    const valid=validateDocument(parsed.data);
    const expected=parsed.data?.expectedRevision;
    if(!valid||!Number.isInteger(expected)||expected<1)return json({error:"invalid_input"},400);
    const access=await projectAccess(env,id,user);
    if(!access)return json({error:"not_found"},404);
    if(access.accessLevel==="view")return json({error:"forbidden"},403);
    const current=await env.DB.prepare("SELECT id,revision,user_id FROM engineering_projects WHERE id=?").bind(id).first();
    if(!current)return json({error:"not_found"},404);
    if(Number(current.revision)!==expected)return json({error:"revision_conflict",currentRevision:Number(current.revision)},409);
    let encoded;try{encoded=await encodeDocument(valid.document);}catch(e){return json({error:e.message==="payload_too_large"?"payload_too_large":"invalid_document"},e.message==="payload_too_large"?413:400);}
    const snapshotId=await saveSnapshot(env,{projectId:id,userId:current.user_id,revision:expected+1,parentRevision:expected,name:valid.name,equipmentType:valid.equipmentType,encoded,create:false});
    if(!snapshotId){
      const latest=await env.DB.prepare("SELECT revision FROM engineering_projects WHERE id=? AND user_id=?").bind(id,user.id).first();
      return json({error:"revision_conflict",currentRevision:Number(latest?.revision||expected)},409);
    }
    const row=await env.DB.prepare("SELECT id,name,equipment_type,schema_version,revision,created_at,updated_at FROM engineering_projects WHERE id=? AND user_id=?").bind(id,user.id).first();
    return json({...projectSummary({...row,access_level:access.accessLevel}),snapshotId});
  }
  if(request.method==="DELETE"){
    const access=await projectAccess(env,id,user);
    if(!access)return json({error:"not_found"},404);
    if(access.accessLevel!=="owner")return json({error:"forbidden"},403);
    const result=await env.DB.prepare("DELETE FROM engineering_projects WHERE id=? AND user_id=?").bind(id,user.id).run();
    return result.meta.changes?json({ok:true}):json({error:"not_found"},404);
  }
  return json({error:"method_not_allowed"},405);
}
