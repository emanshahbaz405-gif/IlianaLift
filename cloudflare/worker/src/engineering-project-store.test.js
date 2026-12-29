/* global describe, expect, it */
import { handleEngineeringProjectRoute } from './engineering-project-store.js';

function fakeD1(){
  const projects=new Map(),snapshots=new Map(),chunks=new Map(),assignments=new Map();
  const first=(sql,args)=>{
      if(sql.includes('FROM engineering_projects p JOIN users u ON u.id=p.user_id WHERE p.id=?')){const row=projects.get(args[0]);return row?{...row,owner_name:'Customer A',owner_email:'customer@example.test',owner_phone:'09120000000'}:null;}

      if(sql.includes('FROM engineering_projects WHERE id=? AND user_id=?')){const row=projects.get(args[0]);return row&&row.user_id===args[1]?{...row}:null;}
      if(sql.includes('FROM engineering_projects WHERE id=?')){const row=projects.get(args[0]);return row?{...row}:null;}
      if(sql.includes('FROM engineering_project_partner_assignments WHERE project_id=? AND partner_user_id=?')){const row=assignments.get(args[0]+'|'+args[1]);return row?{...row}:null;}
      if(sql.includes("FROM users u JOIN partner_applications pa"))return args[0]==='partner-a'?{id:'partner-a'}:null;
      if(sql.includes('FROM engineering_project_snapshots WHERE id=?')){const row=snapshots.get(args[0]);return row&&row.project_id===args[1]&&row.user_id===args[2]?{...row}:null;}
      if(sql.includes('FROM engineering_project_snapshots WHERE project_id=? AND user_id=? AND revision=?')){const row=[...snapshots.values()].find(x=>x.project_id===args[0]&&x.user_id===args[1]&&x.revision===args[2]);return row?{...row}:null;}
      return null;
  };
  const all=(sql,args)=>{
      if(sql.includes('FROM engineering_projects p JOIN users u'))return {results:[...projects.values()].map(row=>({...row,owner_name:'Customer A',owner_email:'customer@example.test',owner_phone:'09120000000'}))};

      if(sql.includes('UNION ALL SELECT p.id,p.name,p.equipment_type')){const [ownerId,partnerId]=args;const owned=[...projects.values()].filter(x=>x.user_id===ownerId).map(x=>({...x,access_level:'owner'}));const shared=[...assignments.values()].filter(x=>x.partner_user_id===partnerId).map(x=>({...projects.get(x.project_id),access_level:x.access_level})).filter(x=>x.id&&x.user_id!==partnerId);return {results:[...owned,...shared]};}
      if(sql.includes('FROM engineering_project_partner_assignments a JOIN engineering_projects'))return {results:[...assignments.values()].map(x=>({...x,project_name:projects.get(x.project_id)?.name,full_name:'Partner A',email:'partner@example.test'}))};
      if(sql.includes('FROM engineering_projects WHERE user_id=?'))return {results:[...projects.values()].filter(x=>x.user_id===args[0]).map(x=>({...x,access_level:'owner'}))};
      if(sql.includes('FROM engineering_project_chunks WHERE snapshot_id=?'))return {results:[...(chunks.get(args[0])||[])].sort((a,b)=>a.chunk_index-b.chunk_index).map(x=>({...x}))};
      if(sql.includes('FROM engineering_project_snapshots WHERE project_id=? AND user_id=?'))return {results:[...snapshots.values()].filter(x=>x.project_id===args[0]&&x.user_id===args[1]).sort((a,b)=>b.revision-a.revision).map(x=>({...x}))};
      return {results:[]};
  };

  function execute(sql,args){
    if(sql.startsWith('INSERT INTO engineering_projects')){
      const [id,user_id,name,equipment_type]=args;
      if(projects.has(id))throw new Error('duplicate project');
      projects.set(id,{id,user_id,name,equipment_type,schema_version:1,revision:1,head_snapshot_id:null,created_at:'now',updated_at:'now'});
      return {meta:{changes:1}};
    }
    if(sql.startsWith('INSERT INTO engineering_project_snapshots')){
      const [id,project_id,user_id,revision,parent_revision,document_sha256,byte_length,chunk_count]=args;
      if([...snapshots.values()].some(x=>x.project_id===project_id&&x.revision===revision))throw new Error('duplicate revision');
      snapshots.set(id,{id,project_id,user_id,revision,parent_revision,document_sha256,byte_length,chunk_count,created_at:'now'});
      return {meta:{changes:1}};
    }
    if(sql.startsWith('INSERT INTO engineering_project_chunks')){
      const [snapshot_id,project_id,user_id,chunk_index,chunk_sha256,payload]=args;
      const list=chunks.get(snapshot_id)||[];list.push({snapshot_id,project_id,user_id,chunk_index,chunk_sha256,payload});chunks.set(snapshot_id,list);
      return {meta:{changes:1}};
    }
    if(sql.startsWith('UPDATE engineering_projects SET head_snapshot_id')){
      const [head_snapshot_id,id,user_id]=args,row=projects.get(id);
      if(!row||row.user_id!==user_id)return {meta:{changes:0}};
      row.head_snapshot_id=head_snapshot_id;return {meta:{changes:1}};
    }
    if(sql.startsWith('UPDATE engineering_projects SET name=')){
      const [name,equipment_type,revision,head_snapshot_id,id,user_id,expected]=args,row=projects.get(id);
      if(!row||row.user_id!==user_id||row.revision!==expected)return {meta:{changes:0}};
      Object.assign(row,{name,equipment_type,revision,head_snapshot_id,updated_at:'now'});return {meta:{changes:1}};
    }
    if(sql.startsWith('DELETE FROM engineering_project_snapshots')){
      const [id]=args,s=snapshots.get(id);if(s){snapshots.delete(id);chunks.delete(id);return {meta:{changes:1}};}return {meta:{changes:0}};
    }
    if(sql.startsWith('INSERT INTO engineering_project_partner_assignments')){const [project_id,partner_user_id,assigned_by,access_level]=args;assignments.set(project_id+'|'+partner_user_id,{project_id,partner_user_id,assigned_by,access_level,created_at:'now'});return {meta:{changes:1}};}
    if(sql.startsWith('DELETE FROM engineering_project_partner_assignments')){const [project_id,partner_user_id]=args;const key=project_id+'|'+partner_user_id;const found=assignments.delete(key);return {meta:{changes:found?1:0}};}
    if(sql.startsWith('DELETE FROM engineering_projects')){
      const [id,user_id]=args,row=projects.get(id);if(!row||row.user_id!==user_id)return {meta:{changes:0}};
      projects.delete(id);return {meta:{changes:1}};
    }
    return {meta:{changes:0}};
  }
  return {
    projects,snapshots,chunks,assignments,
    prepare(sql){let args=[];const item={sql,get args(){return args;},bind(...values){args=values;return this;},first:()=>first(sql,args),all:()=>all(sql,args),run:()=>execute(sql,args)};return item;},
    async batch(items){return Promise.all(items.map(item=>execute(item.sql,item.args)));}
  };
}
const makeModel=()=>({schemaVersion:2,id:'cad-model-1',name:'Lift A',equipmentType:'elevator',revision:4,units:'mm',parameters:{floors:6},partOverrides:{},additionalParts:[{id:'car',occtMesh:{positions:[0,1,2],normals:[0,0,1],indices:[0,1,2],brep:'brep-data',volumeMm3:3}}],assemblies:[{id:'assembly-1'}],sketches:[{id:'sketch-1'}],joints:[],featureHistory:[{id:'feature-1',operation:'extrude'}],updatedAt:'now'});
const call=(db,path,user,method='GET',body)=>handleEngineeringProjectRoute(new Request('https://api.test'+path,{method,headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined}),{DB:db},typeof user==='string'?{id:user}:user,path);

describe('full engineering D1 snapshots',()=>{
  it('allows only administrators to list and inspect every saved CAD project',async()=>{
    const db=fakeD1(),document={schemaVersion:1,equipmentType:'elevator',project:makeModel()};
    const created=await (await call(db,'/api/engineering-projects','customer-a','POST',{name:'Customer Lift',document})).json();
    const customer={id:'customer-a',role:'customer',is_admin:false};
    const admin={id:'owner-admin',role:'admin',is_admin:true,is_owner:true};
    const otherAdmin={id:'other-admin',role:'admin',is_admin:true,is_owner:false};
    expect((await call(db,'/api/admin/engineering-projects',customer)).status).toBe(403);
    expect((await call(db,'/api/admin/engineering-projects',otherAdmin)).status).toBe(403);
    const list=await call(db,'/api/admin/engineering-projects',admin);
    expect(list.status).toBe(200);
    const listed=(await list.json()).projects;
    expect(listed).toHaveLength(1);
    expect(listed[0].owner.email).toBe('customer@example.test');
    const detail=await call(db,'/api/admin/engineering-projects/'+created.id,admin);
    expect(detail.status).toBe(200);
    const data=await detail.json();
    expect(data.owner.userId).toBe('customer-a');
    expect(data.snapshot.document.project.id).toBe('cad-model-1');
    expect((await call(db,'/api/admin/engineering-projects/'+created.id,customer)).status).toBe(403);
    expect((await call(db,'/api/admin/engineering-projects/'+created.id,otherAdmin)).status).toBe(403);
  });

  it('stores and restores legacy source identity and all original specifications through versioned D1 snapshots',async()=>{
    const db=fakeD1();
    const legacyModel={
      ...makeModel(),
      legacySourceProjectId:'legacy-project-42',
      legacySourceRevision:7,
      legacyDesign:{category:'passenger',specs:{persons:6,stops:8,cabinWidthMm:1200,ropeCount:6,manufacturerNote:'source-only'}},
    };
    const document={schemaVersion:1,equipmentType:'elevator',project:legacyModel};
    const created=await call(db,'/api/engineering-projects','user-a','POST',{name:'Lift A',document});
    const result=await created.json();
    expect(created.status).toBe(201);
    const restored=await call(db,'/api/engineering-projects/'+result.id,'user-a');
    const data=await restored.json();
    expect(restored.status).toBe(200);
    expect(data.snapshot.document.project.additionalParts[0].occtMesh.brep).toBe('brep-data');
    expect(data.snapshot.document.project.assemblies[0].id).toBe('assembly-1');
    expect(data.snapshot.document.project.featureHistory[0].id).toBe('feature-1');
    expect(data.snapshot.document.project.legacySourceProjectId).toBe('legacy-project-42');
    expect(data.snapshot.document.project.legacySourceRevision).toBe(7);
    expect(data.snapshot.document.project.legacyDesign).toEqual(legacyModel.legacyDesign);
    expect((await call(db,'/api/engineering-projects/'+result.id,'user-b')).status).toBe(404);
    expect((await call(db,'/api/engineering-projects','user-b')).status).toBe(200);
    expect((await (await call(db,'/api/engineering-projects','user-b')).json()).projects).toHaveLength(0);
    expect((await call(db,'/api/engineering-projects/'+result.id,'user-b','PUT',{name:'Hijack',document,expectedRevision:1})).status).toBe(404);
    expect((await call(db,'/api/engineering-projects/'+result.id,'user-b','DELETE')).status).toBe(404);
  });
  it('creates immutable revisions and rejects stale multi-device writes',async()=>{
    const db=fakeD1(),document={schemaVersion:1,equipmentType:'elevator',project:makeModel()};
    const created=await (await call(db,'/api/engineering-projects','user-a','POST',{name:'Lift A',document})).json();
    const updated=await call(db,'/api/engineering-projects/'+created.id,'user-a','PUT',{name:'Lift A v2',document,expectedRevision:1});
    expect(updated.status).toBe(200);
    expect((await updated.json()).revision).toBe(2);
    const stale=await call(db,'/api/engineering-projects/'+created.id,'user-a','PUT',{name:'Lost update',document,expectedRevision:1});
    expect(stale.status).toBe(409);
    expect(db.snapshots.size).toBe(2);
    expect(db.projects.get(created.id).name).toBe('Lift A v2');
    const versions=await (await call(db,'/api/engineering-projects/'+created.id+'/versions','user-a')).json();
    expect(versions.versions.map(item=>item.revision)).toEqual([2,1]);
    const prior=await call(db,'/api/engineering-projects/'+created.id+'/versions/1','user-a');
    expect(prior.status).toBe(200);
    expect((await prior.json()).snapshot.revision).toBe(1);
    expect((await call(db,'/api/engineering-projects/'+created.id+'/versions','user-b')).status).toBe(404);
    expect((await call(db,'/api/engineering-projects/'+created.id+'/versions/99','user-a')).status).toBe(404);
  });
  it('rejects a corrupted or incomplete snapshot instead of returning partial CAD',async()=>{
    const db=fakeD1(),document={schemaVersion:1,equipmentType:'elevator',project:makeModel()};
    const created=await (await call(db,'/api/engineering-projects','user-a','POST',{name:'Lift A',document})).json();
    const snapshotId=db.projects.get(created.id).head_snapshot_id;
    db.chunks.get(snapshotId)[0].payload='corrupted';
    const response=await call(db,'/api/engineering-projects/'+created.id,'user-a');
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('snapshot_corrupt');
  });

  it('grants approved partners only their assigned CAD projects and enforces view/edit permissions',async()=>{
    const db=fakeD1(),document={schemaVersion:1,equipmentType:'elevator',project:makeModel()};
    const created=await (await call(db,'/api/engineering-projects','customer-owner','POST',{name:'Shared CAD',document})).json();
    const owner={id:'customer-owner',role:'customer',is_admin:false};
    const partner={id:'partner-a',role:'partner',is_admin:false,partner_status:'approved'};
    const outsider={id:'partner-b',role:'partner',is_admin:false,partner_status:'approved'};
    const admin={id:'site-owner',role:'admin',is_admin:true,is_owner:true};
    const assigned=await call(db,'/api/admin/engineering-projects/'+created.id+'/assignments',admin,'POST',{partnerUserId:'partner-a',accessLevel:'view'});
    expect(assigned.status).toBe(200);
    expect((await assigned.json()).accessLevel).toBe('view');
    expect((await call(db,'/api/engineering-projects',partner)).status).toBe(200);
    const listed=(await (await call(db,'/api/engineering-projects',partner)).json()).projects;
    expect(listed.map(item=>item.id)).toContain(created.id);
    expect(listed.find(item=>item.id===created.id).accessLevel).toBe('view');
    expect((await call(db,'/api/engineering-projects/'+created.id,partner)).status).toBe(200);
    const partnerVersions=await call(db,'/api/engineering-projects/'+created.id+'/versions',partner);
    expect(partnerVersions.status).toBe(200);
    expect((await partnerVersions.json()).versions.map(item=>item.revision)).toEqual([1]);
    expect((await call(db,'/api/engineering-projects/'+created.id+'/versions/1',partner)).status).toBe(200);
    expect((await call(db,'/api/engineering-projects/'+created.id,outsider)).status).toBe(404);
    expect((await call(db,'/api/engineering-projects/'+created.id,partner,'PUT',{name:'Denied edit',document,expectedRevision:1})).status).toBe(403);
    const upgraded=await call(db,'/api/admin/engineering-projects/'+created.id+'/assignments',admin,'POST',{partnerUserId:'partner-a',accessLevel:'edit'});
    expect(upgraded.status).toBe(200);
    const edited=await call(db,'/api/engineering-projects/'+created.id,partner,'PUT',{name:'Partner edit',document,expectedRevision:1});
    expect(edited.status).toBe(200);
    expect((await edited.json()).revision).toBe(2);
    expect(db.projects.get(created.id).user_id).toBe('customer-owner');
    expect((await call(db,'/api/engineering-projects/'+created.id,partner,'DELETE')).status).toBe(403);
    expect((await call(db,'/api/engineering-projects/'+created.id,owner)).status).toBe(200);
    expect((await call(db,'/api/admin/engineering-projects/'+created.id+'/assignments/partner-a',admin,'DELETE')).status).toBe(200);
    expect((await call(db,'/api/engineering-projects/'+created.id,partner)).status).toBe(404);
  });

});
