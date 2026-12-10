import React,{useState} from "react";
import type { EngineeringPart, EngineeringProjectModel } from "../helpers/engineeringProjectModel";
import type { CadSketch } from "../helpers/cadAdvanced";
import { exportProjectDxf, exportProjectIfc4, exportEngineeringBomCsv, exportModelicaTemplate, importDxfSketches } from "../helpers/cadInterchange";

type Props={
 project:EngineeringProjectModel;parts:EngineeringPart[];sketches:CadSketch[];
 onImportPart:(part:EngineeringPart)=>void;onImportSketches:(sketches:CadSketch[])=>void;
};
function download(name:string,content:string|Uint8Array,mime:string){
 const blob=new Blob([content as BlobPart],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
async function runWorker(url:string,payload:Record<string,unknown>,expected:string):Promise<any>{
 const response=await fetch(url);if(!response.ok)throw new Error("دریافت ماژول تبادل فایل ناموفق بود.");
 const blobUrl=URL.createObjectURL(new Blob([await response.text()],{type:"text/javascript"})),worker=new Worker(blobUrl,{type:"module"});
 return new Promise((resolve,reject)=>{
  const finish=()=>{worker.terminate();URL.revokeObjectURL(blobUrl);};
  worker.onmessage=(event:MessageEvent)=>{if(event.data?.type===expected){finish();resolve(event.data);}else if(event.data?.type?.endsWith("-error")){finish();reject(new Error(event.data.message||"خطای پردازش فایل"));}};
  worker.onerror=(event:ErrorEvent)=>{finish();reject(new Error(event.message||"خطای Worker"));};
  worker.postMessage(payload);
 });
}
function makePart(name:string,kind:string,result:any,material:string):EngineeringPart{
 const positions=Array.from(result.positions as ArrayLike<number>),normals=Array.from(result.normals as ArrayLike<number>),indices=Array.from(result.indices as ArrayLike<number>);
 let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 for(let i=0;i<positions.length;i+=3){minX=Math.min(minX,positions[i]);maxX=Math.max(maxX,positions[i]);minY=Math.min(minY,positions[i+1]);maxY=Math.max(maxY,positions[i+1]);minZ=Math.min(minZ,positions[i+2]);maxZ=Math.max(maxZ,positions[i+2]);}
 return {id:crypto.randomUUID(),kind,name,featureOperation:kind,x:minX,y:minY,z:minZ,width:Math.max(1,maxX-minX),depth:Math.max(1,maxY-minY),height:Math.max(1,maxZ-minZ),material,editable:true,occtMesh:{positions,normals,indices,brep:String(result.brep||""),volumeMm3:Number(result.volumeMm3||0),faceGroups:result.faceGroups?Array.from(result.faceGroups):undefined,faceGroupsIndexed:result.faceGroupsIndexed?Array.from(result.faceGroupsIndexed):undefined,topologyIdentity:result.topologyIdentity}};
}
export default function CadInterchangePanel({project,parts,sketches,onImportPart,onImportSketches}:Props){
 const [selectedId,setSelectedId]=useState(parts.find(p=>p.occtMesh?.brep)?.id||"");
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const selected=parts.find(p=>p.id===selectedId&&p.occtMesh?.brep);
 const workerUrl="https://cdn.jsdelivr.net/gh/emanshahbaz405-gif/IlianaLift@c27beae6ebb686e9810588bbe4a504a99aad40af/floot-app/workers/occt-cad-worker.js";
 const handleDxf=async(file:File)=>{try{setBusy(true);const imported=importDxfSketches(await file.text());onImportSketches(imported);setMessage(imported.length+" اسکچ از DXF وارد شد.");}catch(e){setMessage(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const handleIfc=async(file:File)=>{try{setBusy(true);setMessage("در حال خواندن هندسه IFC…");const bytes=await file.arrayBuffer();const result=await runWorker("https://cdn.jsdelivr.net/gh/emanshahbaz405-gif/IlianaLift@544579869889a5410a399157ce0466bf623696c0/floot-app/workers/ifc-import-worker.js",{type:"import-ifc",bytes}, "ifc-import-result");for(const item of result.parts||[])onImportPart(makePart(item.name,item.kind,{...item,brep:"",volumeMm3:0},"Imported IFC · "+result.schema));setMessage((result.parts||[]).length+" جزء از "+result.schema+" وارد شد.");}catch(e){setMessage(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const handleStep=async(file:File)=>{try{setBusy(true);setMessage("در حال ورود STEP با OCCT…");const result=await runWorker(workerUrl,{type:"import-step",text:await file.text()},"occt-import-result");onImportPart(makePart(file.name.replace(/\.step?$/i,""),"step-import",result,"Imported STEP · mm"));setMessage("مدل STEP وارد شد.");}catch(e){setMessage(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const exportOcct=async(type:"export-step"|"export-brep"|"export-stl")=>{if(!selected)return;try{setBusy(true);const result=await runWorker(workerUrl,{type,brep:selected.occtMesh!.brep},"occt-"+(type==="export-step"?"step":type==="export-brep"?"brep":"stl")+"-result");if(type==="export-step")download(selected.name+".step",result.step,"model/step");else if(type==="export-brep")download(selected.name+".brep",result.brep,"application/octet-stream");else download(selected.name+".stl",new Uint8Array(result.bytes),"model/stl");setMessage("خروجی "+type.replace("export-","").toUpperCase()+" آماده شد.");}catch(e){setMessage(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <section className="mt-4 rounded-lg border bg-white p-4 text-slate-800">
  <header><span className="text-xs tracking-widest text-amber-700">OPEN CAD EXCHANGE</span><h2 className="font-bold">تبادل فایل مهندسی و خروجی ساخت</h2><p className="text-xs text-slate-500">STEP/BREP دقیق، IFC4، DXF دوبعدی، BOM و قالب شبیه‌سازی Modelica</p></header>
  <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
   <div className="space-y-2 rounded border p-3"><b className="text-sm">ورود فایل</b><label className="block text-xs">DXF · اسکچ دوبعدی<input className="mt-1 block w-full text-xs" type="file" accept=".dxf" disabled={busy} onChange={e=>e.target.files?.[0]&&void handleDxf(e.target.files[0])}/></label><label className="block text-xs">IFC · مدل BIM<input className="mt-1 block w-full text-xs" type="file" accept=".ifc" disabled={busy} onChange={e=>e.target.files?.[0]&&void handleIfc(e.target.files[0])}/></label><label className="block text-xs">STEP · هندسه دقیق<input className="mt-1 block w-full text-xs" type="file" accept=".step,.stp" disabled={busy} onChange={e=>e.target.files?.[0]&&void handleStep(e.target.files[0])}/></label></div>
   <div className="space-y-2 rounded border p-3"><b className="text-sm">خروجی مدل</b><button className="block min-h-9 w-full rounded border text-xs" onClick={()=>download(project.name+"-IFC4.ifc",exportProjectIfc4(project,parts),"application/x-step")}>صادرات IFC4 · BIM</button><button className="block min-h-9 w-full rounded border text-xs" onClick={()=>download(project.name+"-plan.dxf",exportProjectDxf(parts,"plan"),"application/dxf")}>صادرات DXF · پلان</button><button className="block min-h-9 w-full rounded border text-xs" onClick={()=>download(project.name+"-elevation.dxf",exportProjectDxf(parts,"elevation"),"application/dxf")}>صادرات DXF · نما</button><button className="block min-h-9 w-full rounded border text-xs" onClick={()=>download(project.name+"-BOM.csv",exportEngineeringBomCsv(parts),"text/csv;charset=utf-8")}>فهرست قطعات BOM · CSV</button><button className="block min-h-9 w-full rounded border text-xs" onClick={()=>download(project.name+"-simulation.mo",exportModelicaTemplate(project),"text/plain")}>قالب دینامیک Modelica</button></div>
   <div className="space-y-2 rounded border p-3"><b className="text-sm">خروجی هندسه دقیق OCCT</b><select className="min-h-10 w-full rounded border px-2 text-xs" value={selectedId} onChange={e=>setSelectedId(e.target.value)}><option value="">انتخاب قطعه OCCT</option>{parts.filter(p=>p.occtMesh?.brep).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><button className="min-h-9 w-full rounded border text-xs disabled:opacity-40" disabled={!selected||busy} onClick={()=>void exportOcct("export-step")}>خروجی STEP AP242</button><button className="min-h-9 w-full rounded border text-xs disabled:opacity-40" disabled={!selected||busy} onClick={()=>void exportOcct("export-brep")}>خروجی BREP</button><button className="min-h-9 w-full rounded border text-xs disabled:opacity-40" disabled={!selected||busy} onClick={()=>void exportOcct("export-stl")}>خروجی STL</button></div>
  </div>
  {message&&<p className="mt-3 rounded bg-slate-50 p-3 text-xs" role="status">{message}</p>}
  <p className="mt-2 text-xs leading-5 text-slate-500">DXF فعلی از پاکت‌های دوبعدی و برچسب/اندازه‌گذاری متنی تولید می‌شود؛ IFC4 از مش مثلثی مدل‌ها صادر می‌شود و B-rep دقیق در STEP نگهداری می‌شود. فایل Modelica یک نقطه شروع برای شبیه‌سازی است، نه مدل اعتبارسنجی‌شده دینامیک یا ایمنی.</p>
 </section>;
}
