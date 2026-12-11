import { IfcAPI } from "https://cdn.jsdelivr.net/npm/web-ifc@0.0.71/web-ifc-api.js";
self.addEventListener("message",async({data})=>{
 if(data?.type!=="import-ifc")return;
 let api,modelID=-1;
 try{
  api=new IfcAPI();
  api.SetWasmPath("https://cdn.jsdelivr.net/npm/web-ifc@0.0.71/");
  await api.Init();
  modelID=api.OpenModel(new Uint8Array(data.bytes));
  if(modelID<0)throw new Error("فایل IFC باز نشد یا Schema آن پشتیبانی نمی‌شود.");
  const parts=[];
  api.StreamAllMeshes(modelID,(flat)=>{
   const positions=[],normals=[],indices=[];
   for(let i=0;i<flat.geometries.size();i++){
    const placed=flat.geometries.get(i),geometry=api.GetGeometry(modelID,placed.geometryExpressID);
    try{
     const raw=api.GetVertexArray(geometry.GetVertexData(),geometry.GetVertexDataSize());
     const rawIndices=api.GetIndexArray(geometry.GetIndexData(),geometry.GetIndexDataSize());
     const m=placed.flatTransformation||[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
     const base=positions.length/3;
     for(let j=0;j+5<raw.length;j+=6){
      const x=raw[j],y=raw[j+1],z=raw[j+2],nx=raw[j+3],ny=raw[j+4],nz=raw[j+5];
      positions.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
      const tx=m[0]*nx+m[4]*ny+m[8]*nz,ty=m[1]*nx+m[5]*ny+m[9]*nz,tz=m[2]*nx+m[6]*ny+m[10]*nz,len=Math.hypot(tx,ty,tz)||1;
      normals.push(tx/len,ty/len,tz/len);
     }
     for(let j=0;j<rawIndices.length;j++)indices.push(base+rawIndices[j]);
    }finally{try{geometry.delete()}catch{}}
   }
   if(indices.length){
    let line={};try{line=api.GetLine(modelID,flat.expressID,true)||{}}catch{}
    const name=line.Name?.value||line.ObjectType?.value||("IFC element "+flat.expressID);
    parts.push({id:"ifc-"+flat.expressID,name,kind:line.ObjectType?.value||"ifc-element",positions,normals,indices,expressId:flat.expressID});
   }
  });
  const transfers=[];for(const p of parts){transfers.push(p.positions.buffer,p.normals.buffer,p.indices.buffer);}
  self.postMessage({type:"ifc-import-result",parts,schema:api.GetModelSchema(modelID),count:parts.length},transfers);
 }catch(error){self.postMessage({type:"ifc-import-error",message:error instanceof Error?error.message:String(error)});}
 finally{if(api&&modelID>=0)try{api.CloseModel(modelID)}catch{}}
});
