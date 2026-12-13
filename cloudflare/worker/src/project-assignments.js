const json = (data, status=200) => new Response(JSON.stringify(data), {status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});

// Owners always have access; partners also get the projects assigned to them.
// The role is checked on every request, so demoting a partner revokes access.
export function projectAccess(user) {
  if (user.role!=="partner") return {sql:"user_id=?",args:[user.id]};
  return {sql:"(user_id=? OR id IN (SELECT project_id FROM project_assignments WHERE partner_id=?))",args:[user.id,user.id]};
}

async function audit(env,actorId,partnerId,action,projectId) {
  await env.DB.prepare("INSERT INTO admin_audit_log(actor_id,target_user_id,action,old_value,new_value) VALUES(?,?,?,?,?)").bind(actorId,partnerId,action,null,projectId).run();
}

export async function handleProjectAssignmentRoute(request,env,user,path) {
  const match=path.match(/^\/api\/admin\/projects(?:\/([\w-]+)\/partners(?:\/([\w-]+))?)?$/);
  if (!match) return null;
  if (user.role!=="admin" && !user.is_admin) return json({error:"forbidden"},403);
  const [,projectId,partnerId]=match;
  if (request.method==="GET" && !projectId) {
    const projects=await env.DB.prepare("SELECT id,name,user_id FROM elevator_projects ORDER BY updated_at DESC").all();
    const links=await env.DB.prepare("SELECT project_id,partner_id FROM project_assignments").all();
    return json({projects:(projects.results||[]).map(p=>({...p,partner_ids:(links.results||[]).filter(l=>l.project_id===p.id).map(l=>l.partner_id)}))});
  }
  if (request.method==="POST" && projectId && !partnerId) {
    let data;
    try { data=await request.json(); } catch { return json({error:"invalid_input"},400); }
    const id=String(data?.partnerId||"");
    const project=await env.DB.prepare("SELECT id FROM elevator_projects WHERE id=?").bind(projectId).first();
    if (!project) return json({error:"not_found"},404);
    const partner=await env.DB.prepare("SELECT id FROM users WHERE id=? AND role='partner'").bind(id).first();
    if (!partner) return json({error:"partner_required"},400);
    const result=await env.DB.prepare("INSERT OR IGNORE INTO project_assignments(project_id,partner_id,assigned_by) VALUES(?,?,?)").bind(projectId,id,user.id).run();
    if (result.meta.changes) await audit(env,user.id,id,"project_assigned",projectId);
    return json({ok:true});
  }
  if (request.method==="DELETE" && partnerId) {
    const result=await env.DB.prepare("DELETE FROM project_assignments WHERE project_id=? AND partner_id=?").bind(projectId,partnerId).run();
    if (!result.meta.changes) return json({error:"not_found"},404);
    await audit(env,user.id,partnerId,"project_unassigned",projectId);
    return json({ok:true});
  }
  return json({error:"method_not_allowed"},405);
}
