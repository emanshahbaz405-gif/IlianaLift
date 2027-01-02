import type { LiftDesignResult } from "./liftDesignEngine";
import type { EngineeringPart, EngineeringProjectModel } from "./engineeringProjectModel";
import type { CadSketch } from "./cadAdvanced";
import type { ManufacturerEvidence } from "./manufacturerEvidence";
import { sampleSketchEntity } from "./cadKernel";

const clean = (value: unknown) => String(value ?? "").replace(/'/g,"''").replace(/[\r\n]/g," ");
const n = (value: number) => Number.isFinite(value) ? Number(value.toFixed(5)).toString() : "0";
const csv = (value: unknown) => '"' + String(value ?? "").replace(/"/g,'""') + '"';

export function exportProjectDxf(parts: EngineeringPart[], view: "plan" | "elevation" = "plan"): string {
  const out: string[] = ["0","SECTION","2","HEADER","9","$ACADVER","1","AC1015","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","TABLES","0","TABLE","2","LAYER","70","3"];
  for (const [name,color] of [["ENVELOPES",7],["ANNOTATION",2],["DIMENSIONS",4]] as Array<[string,number]>) out.push("0","LAYER","2",name,"70","0","62",String(color),"6","CONTINUOUS");
  out.push("0","ENDTAB","0","ENDSEC","0","SECTION","2","ENTITIES");
  for (const part of parts) {
    const bounds=projectedBounds(part,view),{x,y,width:w,height:h}=bounds,points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    out.push("0","LWPOLYLINE","8","ENVELOPES","90","4","70","1");
    for(const [px,py] of points)out.push("10",n(px),"20",n(py));
    out.push("0","TEXT","8","ANNOTATION","10",n(x),"20",n(y+h+25),"30","0","40","18","1",clean(part.name));
    const dimY=y-30,dimX=x-30,midX=x+w/2,midY=y+h/2,arrow=4;
    out.push("0","LINE","8","DIMENSIONS","10",n(x),"20",n(dimY),"11",n(x+w),"21",n(dimY),"0","LINE","8","DIMENSIONS","10",n(x),"20",n(y),"11",n(x),"21",n(dimY+5),"0","LINE","8","DIMENSIONS","10",n(x+w),"20",n(y),"11",n(x+w),"21",n(dimY+5));
    for(const sign of [-1,1]){out.push("0","LINE","8","DIMENSIONS","10",n(x+ (sign<0?0:w)),"20",n(dimY),"11",n(x+(sign<0?arrow: w-arrow)),"21",n(dimY+arrow/2));}
    out.push("0","TEXT","8","DIMENSIONS","10",n(midX),"20",n(dimY-12),"40","12","72","1","1",n(w)+" mm");
    out.push("0","LINE","8","DIMENSIONS","10",n(dimX),"20",n(y),"11",n(dimX),"21",n(y+h),"0","LINE","8","DIMENSIONS","10",n(x),"20",n(y),"11",n(dimX+5),"21",n(y),"0","LINE","8","DIMENSIONS","10",n(x),"20",n(y+h),"11",n(dimX+5),"21",n(y+h));
    out.push("0","TEXT","8","DIMENSIONS","10",n(dimX-12),"20",n(midY),"40","12","50","90","1",n(h)+" mm");
  }
  out.push("0","ENDSEC","0","EOF");
  return out.join("\n");
}

export function exportEngineeringDrawingSheetHtml(project:EngineeringProjectModel,drawings:{plan:string;elevation:string;isometric:string;chainReference?:string;chainLoop?:string}):string {
  const html=(value:unknown)=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const image=(svg:string,label:string)=>"<figure><figcaption>"+html(label)+"</figcaption><img alt=\""+html(label)+"\" src=\"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)+"\"></figure>";
  const equipment=project.equipmentType==="elevator"?"آسانسور":"پله‌برقی";
  return "<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>"+html(project.name)+" · شیت نقشه مهندسی</title><style>@page{size:A3 landscape;margin:12mm}body{font-family:Arial,sans-serif;color:#172033;direction:rtl;margin:20px}header{display:flex;justify-content:space-between;border-bottom:2px solid #12334d;padding-bottom:10px}h1{font-size:22px;margin:0}small{color:#536273}.meta{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}.meta div{border:1px solid #aab4bf;padding:8px;font-size:12px}main{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{border:1px solid #aab4bf;margin:0;padding:8px;min-height:300px;break-inside:avoid}figure:first-child{grid-column:1/-1}figcaption{font-weight:bold;font-size:13px;margin-bottom:8px}img{width:100%;height:100%;max-height:520px;object-fit:contain}.notice{font-size:11px;color:#7a3d00;border-top:1px solid #aaa;margin-top:12px;padding-top:8px}@media print{body{margin:0}figure{break-inside:avoid}}</style></head><body><header><div><h1>شیت نقشه مهندسی · IlianaLift</h1><small>"+html(project.name)+"</small></div><div><b>"+equipment+"</b><br><small>واحد اندازه‌گذاری: mm · نسخه مدل: "+html(project.revision)+"</small></div></header><section class=\"meta\"><div>نام پروژه<br><b>"+html(project.name)+"</b></div><div>نوع تجهیز<br><b>"+equipment+"</b></div><div>نسخه پروژه<br><b>"+html(project.revision)+"</b></div><div>تاریخ خروجی<br><b>"+new Date().toISOString()+"</b></div></section><main>"+image(drawings.plan,"پلان")+" "+image(drawings.elevation,"نمای روبه‌رو")+" "+image(drawings.isometric,"نمای ایزومتریک")+(drawings.chainReference?" "+image(drawings.chainReference,"مرجع ابعادی زنجیر پله‌برقی"):"")+(drawings.chainLoop?" "+image(drawings.chainLoop,"مسیر حلقه و برگشت زنجیر · سینماتیکی"):"")+"</main><p class=\"notice\">این شیت برای بازبینی و مستندسازی طراحی است. ابعاد پاکتی و اندازه‌گذاری‌های نمایش‌داده‌شده، نقشه ساخت نهایی یا تأییدشده برای نصب نیستند؛ تلرانس ساخت، جزئیات اتصالات و اندازه‌های قطعات باید با نقشه و دیتاشیت معتبر سازنده تطبیق داده شوند.</p></body></html>";
}

export function exportCadSketchDxf(sketches:CadSketch[]):string {
  const out=["0","SECTION","2","HEADER","9","$ACADVER","1","AC1015","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","TABLES","0","TABLE","2","LAYER","70",String(Math.max(1,sketches.length))];
  const layerName=(name:string,index:number)=>("SKETCH_"+(index+1)+"_"+name).replace(/[^A-Za-z0-9_-]+/g,"_").slice(0,60)||("SKETCH_"+(index+1));
  sketches.forEach((sketch,index)=>out.push("0","LAYER","2",layerName(sketch.name,index),"70","0","62",String(index%7+1),"6","CONTINUOUS"));
  out.push("0","ENDTAB","0","ENDSEC","0","SECTION","2","ENTITIES");
  sketches.forEach((sketch,index)=>{
    const layer=layerName(sketch.name,index);
    for(const entity of sketch.entities){
      if(entity.kind==="circle"){
        const center=entity.points[0]||{x:0,y:0};
        out.push("0","CIRCLE","8",layer,"10",n(center.x),"20",n(center.y),"30",n(sketch.offsetMm||0),"40",n(Math.max(0,Number(entity.radius)||0)));
      }else if(entity.kind==="ellipse"){
        const center=entity.points[0]||{x:0,y:0},major=Math.max(1e-9,Number(entity.radius)||0),minor=Math.max(0,Math.min(major,Number(entity.minorRadius)||major));
        out.push("0","ELLIPSE","8",layer,"10",n(center.x),"20",n(center.y),"30",n(sketch.offsetMm||0),"11",n(major),"21","0","31","0","210","0","220","0","230","1","40",n(minor/major),"41","0","42",String(Math.PI*2));
      }else if(entity.points.length>=2){
        const points=entity.kind==="arc"||entity.kind==="spline"?sampleSketchEntity(entity,96):entity.points;
        out.push("0","LWPOLYLINE","8",layer,"90",String(points.length),"70",entity.closed?"1":"0");
        for(const point of points)out.push("10",n(point.x),"20",n(point.y));
      }
    }
  });
  out.push("0","ENDSEC","0","EOF");
  return out.join("\n")+"\n";
}

type ImportedDxfEntity = { id?: string; kind: "polyline" | "circle"; points: Array<{x:number;y:number}>; radius?: number; closed?: boolean };

export function importDxfSketches(source: string): CadSketch[] {
  const lines=source.replace(/\r/g,"").split("\n"),pairs:Array<[number,string]>=[];
  for(let i=0;i+1<lines.length;i+=2){const code=Number(lines[i].trim());if(Number.isFinite(code))pairs.push([code,lines[i+1].trim()]);}
  const sketches:CadSketch[]=[];
  const makeSketch=(type:string,entity:ImportedDxfEntity | null)=>{
    if(!entity)return;
    const id=crypto.randomUUID();
    sketches.push({id,name:"DXF "+type+" "+(sketches.length+1),plane:"XY",offsetMm:0,entities:[{...entity,id:crypto.randomUUID()}],constraints:[],dimensions:[]});
  };
  const bulgedPolyline=(vertices:Array<{x:number;y:number;bulge?:number}>,closed:boolean):ImportedDxfEntity | null=>{
    if(vertices.length<2)return null;
    const points:{x:number;y:number}[]=[];
    const segments=closed?vertices.length:vertices.length-1;
    for(let i=0;i<segments;i++){
      const a=vertices[i],b=vertices[(i+1)%vertices.length],bulge=Number(a.bulge)||0;
      if(i===0)points.push({x:a.x,y:a.y});
      if(Math.abs(bulge)<1e-10){points.push({x:b.x,y:b.y});continue;}
      const dx=b.x-a.x,dy=b.y-a.y,chord=Math.hypot(dx,dy);
      if(chord<1e-10){points.push({x:b.x,y:b.y});continue;}
      const sweep=4*Math.atan(bulge),radius=chord*(1+bulge*bulge)/(4*Math.abs(bulge));
      const midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
      const offset=chord*(1-bulge*bulge)/(4*bulge);
      const center={x:midpoint.x-dy/chord*offset,y:midpoint.y+dx/chord*offset};
      const startAngle=Math.atan2(a.y-center.y,a.x-center.x);
      const count=Math.max(2,Math.ceil(Math.abs(sweep)/(Math.PI/24)));
      for(let j=1;j<=count;j++){const angle=startAngle+sweep*j/count;points.push({x:center.x+radius*Math.cos(angle),y:center.y+radius*Math.sin(angle)});}
    }
    if(!closed&&points.length>1){const last=vertices[vertices.length-1];points[points.length-1]={x:last.x,y:last.y};}
    if(closed&&points.length>1)points.pop();
    return {kind:"polyline",points,closed};
  };
  const values=(entity:Array<[number,string]>,code:number)=>entity.filter(p=>p[0]===code).map(p=>Number(p[1]));
  const parseSimple=(type:string,active:Array<[number,string]>)=>{
    const get=(code:number)=>values(active,code);
    const id=crypto.randomUUID();let entity:ImportedDxfEntity | null=null;
    if(type==="LINE"){entity={kind:"polyline",points:[{x:get(10)[0]||0,y:get(20)[0]||0},{x:get(11)[0]||0,y:get(21)[0]||0}],closed:false};}
    else if(type==="CIRCLE"){entity={kind:"circle",points:[{x:get(10)[0]||0,y:get(20)[0]||0}],radius:get(40)[0]||1,closed:true};}
    else if(type==="ARC"){const cx=get(10)[0]||0,cy=get(20)[0]||0,r=get(40)[0]||1,start=(get(50)[0]||0)*Math.PI/180,end=(get(51)[0]||360)*Math.PI/180;let sweep=end-start;if(sweep<=0)sweep+=Math.PI*2;const points=Array.from({length:Math.max(24,Math.ceil(96*sweep/(Math.PI*2)))+1},(_,i)=>{const a=start+sweep*i/(Math.max(24,Math.ceil(96*sweep/(Math.PI*2))));return{x:cx+r*Math.cos(a),y:cy+r*Math.sin(a)}});entity={kind:"polyline",points,closed:false};}
    else if(type==="ELLIPSE"){const cx=get(10)[0]||0,cy=get(20)[0]||0,ax=get(11)[0]||1,ay=get(21)[0]||0,ratio=Math.max(.000001,get(40)[0]||1),start=get(41)[0]??0,end=get(42)[0]??Math.PI*2;let sweep=end-start;if(sweep<=0)sweep+=Math.PI*2;const count=Math.max(24,Math.ceil(96*sweep/(Math.PI*2))),points=Array.from({length:count+1},(_,i)=>{const t=start+sweep*i/count;return{x:cx+ax*Math.cos(t)-ay*ratio*Math.sin(t),y:cy+ay*Math.cos(t)+ax*ratio*Math.sin(t)}});entity={kind:"polyline",points:Math.abs(sweep-Math.PI*2)<1e-5?points.slice(0,-1):points,closed:Math.abs(sweep-Math.PI*2)<1e-5};}
    else if(type==="SPLINE"){const xs=get(10),ys=get(20),control=xs.map((x,i)=>({x,y:ys[i]??0}));if(control.length<2)throw new Error("DXF SPLINE حداقل دو نقطه کنترل لازم دارد.");const degree=Math.max(1,Math.min(5,control.length-1,Math.floor(get(71)[0]||3))),knots=get(40),weights=get(41),closed=((get(70)[0]||0)&1)===1;const evaluate=(u:number)=>{if(knots.length!==control.length+degree+1)return control[Math.min(control.length-1,Math.floor(u*(control.length-1)))];let span=degree;while(span<control.length&&u>=knots[span+1])span++;span=Math.min(control.length-1,span);const d=Array.from({length:degree+1},(_,j)=>{const index=span-degree+j,w=weights[index]||1;return{x:control[index].x*w,y:control[index].y*w,w};});for(let r=1;r<=degree;r++)for(let j=degree;j>=r;j--){const index=span-degree+j,den=knots[index+degree-r+1]-knots[index],alpha=den===0?0:(u-knots[index])/den;d[j]={x:(1-alpha)*d[j-1].x+alpha*d[j].x,y:(1-alpha)*d[j-1].y+alpha*d[j].y,w:(1-alpha)*d[j-1].w+alpha*d[j].w};}const p=d[degree];return{x:p.x/Math.max(1e-12,p.w),y:p.y/Math.max(1e-12,p.w)};};const start=knots.length?knots[degree]:0,end=knots.length?knots[control.length]:1,count=Math.max(48,control.length*16),points=Array.from({length:count+1},(_,i)=>evaluate(start+(end-start)*i/count));entity={kind:"polyline",points:closed?points.slice(0,-1):points,closed};}
    else if(type==="LWPOLYLINE"){const vertices:Array<{x:number;y:number;bulge?:number}>=[];let current:{x:number;y:number;bulge?:number}|null=null;for(const [code,value] of active){if(code===10){if(current)vertices.push(current);current={x:Number(value),y:0};}else if(current&&code===20)current.y=Number(value);else if(current&&code===42)current.bulge=Number(value);}if(current)vertices.push(current);entity=bulgedPolyline(vertices,((get(70)[0]||0)&1)===1);}
    if(entity)makeSketch(type,{...entity,id});
  };
  for(let i=0;i<pairs.length;){
    const [code,value]=pairs[i];
    if(code!==0){i++;continue;}
    if(value==="POLYLINE"){
      const header:Array<[number,string]> = [];i++;
      while(i<pairs.length&&pairs[i][0]!==0){header.push(pairs[i]);i++;}
      const vertices:Array<{x:number;y:number;bulge?:number}>=[];
      while(i<pairs.length&&pairs[i][0]===0&&pairs[i][1]==="VERTEX"){
        i++;const block:Array<[number,string]>=[];
        while(i<pairs.length&&pairs[i][0]!==0){block.push(pairs[i]);i++;}
        vertices.push({x:values(block,10)[0]||0,y:values(block,20)[0]||0,bulge:values(block,42)[0]||0});
      }
      if(i<pairs.length&&pairs[i][0]===0&&pairs[i][1]==="SEQEND"){i++;while(i<pairs.length&&pairs[i][0]!==0)i++;}
      const closed=((values(header,70)[0]||0)&1)===1;
      makeSketch("POLYLINE",bulgedPolyline(vertices,closed));continue;
    }
    if(["LINE","CIRCLE","ARC","ELLIPSE","SPLINE","LWPOLYLINE"].includes(value)){
      const type=value,active:Array<[number,string]> = [];i++;
      while(i<pairs.length&&pairs[i][0]!==0){active.push(pairs[i]);i++;}
      parseSimple(type,active);continue;
    }
    i++;
  }
  if(!sketches.length)throw new Error("در فایل DXF موجودیت دوبعدی پشتیبانی‌شده‌ای پیدا نشد.");
  return sketches;
}

function placedMesh(part:EngineeringPart):{positions:number[];indices:number[];scale:number} {
  const source=part.occtMesh?.positions?.length&&part.occtMesh?.indices?.length
    ?{positions:part.occtMesh.positions,indices:part.occtMesh.indices}
    :boxMesh(part);
  const positions=Array.from(source.positions,Number),indices=Array.from(source.indices,Number);
  if(positions.length<9||positions.length%3!==0||indices.length<3||indices.length%3!==0||positions.some(value=>!Number.isFinite(value))||indices.some(index=>!Number.isInteger(index)||index<0||index>=positions.length/3))throw new Error("مش قطعه برای خروجی مهندسی معتبر نیست: "+part.name);
  const min={x:Infinity,y:Infinity,z:Infinity},max={x:-Infinity,y:-Infinity,z:-Infinity};
  for(let i=0;i<positions.length;i+=3)for(const axis of ["x","y","z"] as const){min[axis]=Math.min(min[axis],positions[i+"xyz".indexOf(axis)]);max[axis]=Math.max(max[axis],positions[i+"xyz".indexOf(axis)]);}
  const base={x:max.x-min.x,y:max.y-min.y,z:max.z-min.z},desired={x:Number(part.width),y:Number(part.depth),z:Number(part.height)};
  if(Object.values(base).some(value=>!Number.isFinite(value)||value<=1e-8)||Object.values(desired).some(value=>!Number.isFinite(value)||value<=0))throw new Error("ابعاد قطعه برای خروجی مهندسی معتبر نیست: "+part.name);
  const factors=[desired.x/base.x,desired.y/base.y,desired.z/base.z];
  if(factors.some(value=>!Number.isFinite(value)||value<=0)||Math.max(...factors)-Math.min(...factors)>1e-4*Math.max(1,...factors))throw new Error("ابعاد B-rep با ابعاد ثبت‌شده قطعه هم‌خوان نیست؛ ابتدا Feature را بازسازی کنید: "+part.name);
  const scale=factors.reduce((sum,value)=>sum+value,0)/3,center={x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:(min.z+max.z)/2};
  const target={x:Number(part.x)+desired.x/2,y:Number(part.y)+desired.y/2,z:Number(part.z)+desired.z/2};
  const angles={x:Number(part.rotationX||0),y:Number(part.rotationY||0),z:Number(part.rotationZ||0)};
  if(!Object.values(angles).every(Number.isFinite)||!Object.values(target).every(Number.isFinite))throw new Error("موقعیت یا چرخش قطعه برای خروجی مهندسی معتبر نیست: "+part.name);
  for(let i=0;i<positions.length;i+=3){
    let x=(positions[i]-center.x)*scale,y=(positions[i+1]-center.y)*scale,z=(positions[i+2]-center.z)*scale;
    let nextY=y*Math.cos(angles.x)-z*Math.sin(angles.x),nextZ=y*Math.sin(angles.x)+z*Math.cos(angles.x);y=nextY;z=nextZ;
    let nextX=x*Math.cos(angles.y)+z*Math.sin(angles.y);nextZ=-x*Math.sin(angles.y)+z*Math.cos(angles.y);x=nextX;z=nextZ;
    nextX=x*Math.cos(angles.z)-y*Math.sin(angles.z);nextY=x*Math.sin(angles.z)+y*Math.cos(angles.z);x=nextX;y=nextY;
    positions[i]=x+target.x;positions[i+1]=y+target.y;positions[i+2]=z+target.z;
  }
  return {positions,indices,scale};
}

function projectedBounds(part:EngineeringPart,view:"plan"|"elevation"){
  const mesh=placedMesh(part),axisY=view==="plan"?1:2,min={x:Infinity,y:Infinity},max={x:-Infinity,y:-Infinity};
  for(let i=0;i<mesh.positions.length;i+=3){const x=mesh.positions[i],y=mesh.positions[i+axisY];min.x=Math.min(min.x,x);max.x=Math.max(max.x,x);min.y=Math.min(min.y,y);max.y=Math.max(max.y,y);}
  return {x:min.x,y:min.y,width:max.x-min.x,height:max.y-min.y};
}

function boxMesh(part:EngineeringPart) {
  const x=part.x,y=part.y,z=part.z,w=part.width,d=part.depth,h=part.height;
  const positions=[x,y,z,x+w,y,z,x+w,y+d,z,x,y+d,z,x,y,z+h,x+w,y,z+h,x+w,y+d,z+h,x,y+d,z+h];
  const indices=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
  const normals=Array.from({length:positions.length},(_,i)=>i%3===2?1:0);
  return {positions,normals,indices};
}

export function exportProjectIfc4(project:EngineeringProjectModel,parts:EngineeringPart[]):string {
  const entities:string[]=[];let next=1;
  const add=(body:string)=>{const id=next++;entities.push("#"+id+"="+body+";");return id;};
  const guid=()=>crypto.randomUUID().replace(/-/g,"").slice(0,22);
  const ownerPerson=add("IFCPERSON($,$,'IlianaLift',$,$,$,$,$)");
  const organization=add("IFCORGANIZATION($,'IlianaLift','Engineering',$,$)");
  const owner=add("IFCPERSONANDORGANIZATION(#"+ownerPerson+",#"+organization+",$)");
  const app=add("IFCAPPLICATION(#"+organization+",'1.0','IlianaLift Engineering','ILIANA-LIFT')");
  const timestamp=Math.floor(Date.now()/1000);
  const history=add("IFCOWNERHISTORY(#"+owner+",#"+app+",$,.ADDED.,$,$,$,"+timestamp+")");
  const origin=add("IFCCARTESIANPOINT((0.,0.,0.))");
  const zDir=add("IFCDIRECTION((0.,0.,1.))"),xDir=add("IFCDIRECTION((1.,0.,0.))");
  const world=add("IFCAXIS2PLACEMENT3D(#"+origin+",#"+zDir+",#"+xDir+")");
  const context=add("IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,#"+world+",$)");
  const lengthUnit=add("IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)");
  const areaUnit=add("IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)");
  const volumeUnit=add("IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)");
  const units=add("IFCUNITASSIGNMENT((#"+lengthUnit+",#"+areaUnit+",#"+volumeUnit+"))");
  const projectId=add("IFCPROJECT('"+guid()+"',#"+history+",'"+clean(project.name)+"',$,$,$,$,(#"+context+"),#"+units+")");
  const sitePlacement=add("IFCLOCALPLACEMENT($,#"+world+")");
  const site=add("IFCSITE('"+guid()+"',#"+history+",'Site',$,$,#"+sitePlacement+",$,$,.ELEMENT.,$,$,$,$,$)");
  const buildingPlacement=add("IFCLOCALPLACEMENT($,#"+world+")");
  const building=add("IFCBUILDING('"+guid()+"',#"+history+",'Building',$,$,#"+buildingPlacement+",$,$,.ELEMENT.,$,$,$)");
  const storeyPlacement=add("IFCLOCALPLACEMENT($,#"+world+")");
  const storey=add("IFCBUILDINGSTOREY('"+guid()+"',#"+history+",'Engineering Level',$,$,#"+storeyPlacement+",$,$,.ELEMENT.,0.)");
  add("IFCRELAGGREGATES('"+guid()+"',#"+history+",$,$,#"+projectId+",(#"+site+"))");
  add("IFCRELAGGREGATES('"+guid()+"',#"+history+",$,$,#"+site+",(#"+building+"))");
  add("IFCRELAGGREGATES('"+guid()+"',#"+history+",$,$,#"+building+",(#"+storey+"))");
  const products:number[]=[];
  for(const part of parts){
    const mesh=placedMesh(part);
    const vertexCount=Math.floor(mesh.positions.length/3);if(vertexCount<3||mesh.indices.length<3)continue;
    const coords=Array.from({length:vertexCount},(_,i)=>"("+n(mesh.positions[i*3])+","+n(mesh.positions[i*3+1])+","+n(mesh.positions[i*3+2])+")").join(",");
    const triangles=Array.from({length:Math.floor(mesh.indices.length/3)},(_,i)=>"("+(mesh.indices[i*3]+1)+","+(mesh.indices[i*3+1]+1)+","+(mesh.indices[i*3+2]+1)+")").join(",");
    const pointList=add("IFCCARTESIANPOINTLIST3D(("+coords+"))");
    const closedFlag=!part.occtMesh||Number(part.occtMesh.volumeMm3)>0?".T.":".F.";
    const faceSet=add("IFCTRIANGULATEDFACESET(#"+pointList+",$,"+closedFlag+",("+triangles+"),$)");
    const representation=add("IFCSHAPEREPRESENTATION(#"+context+",'Body','Tessellation',(#"+faceSet+"))");
    const shape=add("IFCPRODUCTDEFINITIONSHAPE($,$,(#"+representation+"))");
    const placement=add("IFCLOCALPLACEMENT($,#"+world+")");
    const product=add("IFCBUILDINGELEMENTPROXY('"+guid()+"',#"+history+",'"+clean(part.name)+"','"+clean(part.kind)+"','"+clean(part.material)+"',#"+placement+",#"+shape+",'"+clean(part.id)+"',.NOTDEFINED.)");
    products.push(product);
    const materialProp=add("IFCPROPERTYSINGLEVALUE('Material',$,IFCLABEL('"+clean(part.material)+"'),$)");
    const manufacturerProp=add("IFCPROPERTYSINGLEVALUE('Manufacturer',$,IFCLABEL('"+clean(part.manufacturer||"")+"'),$)");
    const partNumberProp=add("IFCPROPERTYSINGLEVALUE('ManufacturerPartNumber',$,IFCLABEL('"+clean(part.manufacturerPartNumber||"")+"'),$)");
    const sourceProp=add("IFCPROPERTYSINGLEVALUE('SourceReference',$,IFCURIREFERENCE('"+clean(part.sourceReference||"")+"'),$)");
    const certificationProp=add("IFCPROPERTYSINGLEVALUE('CertificationReference',$,IFCLABEL('"+clean(part.certificationReference||"")+"'),$)");
    const evidenceStatusProp=add("IFCPROPERTYSINGLEVALUE('ManufacturerEvidenceStatus',$,IFCLABEL('"+clean(part.manufacturerEvidence?.status||"unverified")+"'),$)");
    const evidenceDocumentProp=add("IFCPROPERTYSINGLEVALUE('ManufacturerDocumentTitle',$,IFCLABEL('"+clean(part.manufacturerEvidence?.documentTitle||"")+"'),$)");
    const evidenceRevisionProp=add("IFCPROPERTYSINGLEVALUE('ManufacturerDocumentRevision',$,IFCLABEL('"+clean(part.manufacturerEvidence?.documentRevision||"")+"'),$)");
    const evidenceDateProp=add("IFCPROPERTYSINGLEVALUE('ManufacturerDocumentDate',$,IFCLABEL('"+clean(part.manufacturerEvidence?.documentDate||"")+"'),$)");
    const evidenceReviewProp=add("IFCPROPERTYSINGLEVALUE('ManufacturerEvidenceReviewedBy',$,IFCLABEL('"+clean(part.manufacturerEvidence?.reviewedBy||"")+"'),$)");
    const densityProp=add("IFCPROPERTYSINGLEVALUE('DensityKgPerM3',$,IFCREAL("+n(part.densityKgM3||0)+"),$)");
    const costProp=add("IFCPROPERTYSINGLEVALUE('UnitCost',$,IFCREAL("+n(part.unitCost||0)+"),$)");
    const currencyProp=add("IFCPROPERTYSINGLEVALUE('Currency',$,IFCLABEL('"+clean(part.currency||"")+"'),$)");
    const colorProp=add("IFCPROPERTYSINGLEVALUE('ColorHex',$,IFCLABEL('"+clean(part.color||"")+"'),$)");
    const widthProp=add("IFCPROPERTYSINGLEVALUE('WidthMm',$,IFCLENGTHMEASURE("+n(part.width)+"),$)");
    const depthProp=add("IFCPROPERTYSINGLEVALUE('DepthMm',$,IFCLENGTHMEASURE("+n(part.depth)+"),$)");
    const heightProp=add("IFCPROPERTYSINGLEVALUE('HeightMm',$,IFCLENGTHMEASURE("+n(part.height)+"),$)");
    const pset=add("IFCPROPERTYSET('"+guid()+"',#"+history+",'Pset_IlianaLiftPart',$,(#"+materialProp+",#"+manufacturerProp+",#"+partNumberProp+",#"+sourceProp+",#"+certificationProp+",#"+evidenceStatusProp+",#"+evidenceDocumentProp+",#"+evidenceRevisionProp+",#"+evidenceDateProp+",#"+evidenceReviewProp+",#"+densityProp+",#"+costProp+",#"+currencyProp+",#"+colorProp+",#"+widthProp+",#"+depthProp+",#"+heightProp+"))");
    add("IFCRELDEFINESBYPROPERTIES('"+guid()+"',#"+history+",$,$,(#"+product+"),#"+pset+")");
  }
  if(products.length)add("IFCRELCONTAINEDINSPATIALSTRUCTURE('"+guid()+"',#"+history+",$,$,("+products.map(id=>"#"+id).join(",")+"),#"+storey+")");
  const header=["ISO-10303-21;","HEADER;","FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');","FILE_NAME('"+clean(project.name)+".ifc','"+new Date().toISOString()+"',('IlianaLift'),('IlianaLift'),'IlianaLift Engineering','IlianaLift','');","FILE_SCHEMA(('IFC4'));","ENDSEC;","DATA;"].join("\n");
  return header+"\n"+entities.join("\n")+"\nENDSEC;\nEND-ISO-10303-21;\n";
}

export function exportProjectObj(parts:EngineeringPart[]):string {
  const lines=["# IlianaLift mesh exchange · units: mm"];let offset=1;
  for(const part of parts){
    const mesh=placedMesh(part);
    lines.push("o "+String(part.name).replace(/[^a-zA-Z0-9_]+/g,"_"));
    for(let i=0;i<mesh.positions.length;i+=3)lines.push("v "+n(mesh.positions[i])+" "+n(mesh.positions[i+1])+" "+n(mesh.positions[i+2]));
    for(let i=0;i<mesh.indices.length;i+=3)lines.push("f "+(mesh.indices[i]+offset)+" "+(mesh.indices[i+1]+offset)+" "+(mesh.indices[i+2]+offset));
    offset+=mesh.positions.length/3;
  }
  return lines.join("\n")+"\n";
}

export function exportProjectUrdf(project:EngineeringProjectModel,parts:EngineeringPart[]):string {
  const safe=(value:string)=>value.replace(/[^a-zA-Z0-9_]+/g,"_").replace(/^_+|_+$/g,"")||"link";
  const links=parts.map(part=>{
    const name=safe(part.id),x=(part.x+part.width/2)/1000,y=(part.y+part.depth/2)/1000,z=(part.z+part.height/2)/1000;
    return "  <link name=\""+name+"\">\n    <visual><origin xyz=\""+n(x)+" "+n(y)+" "+n(z)+"\" rpy=\"0 0 0\"/><geometry><box size=\""+n(part.width/1000)+" "+n(part.depth/1000)+" "+n(part.height/1000)+"\"/></geometry><material name=\""+safe(part.material)+"\"/></visual>\n    <collision><origin xyz=\""+n(x)+" "+n(y)+" "+n(z)+"\" rpy=\"0 0 0\"/><geometry><box size=\""+n(part.width/1000)+" "+n(part.depth/1000)+" "+n(part.height/1000)+"\"/></geometry></collision>\n  </link>";
  });
  const joints=(project.joints||[]).filter(j=>parts.some(p=>p.id===j.parentPartId)&&parts.some(p=>p.id===j.childPartId)).map(j=>{
    const type=j.kind==="fixed"?"fixed":j.kind==="slider"||j.kind==="cylindrical"||j.kind==="planar"?"prismatic":j.kind==="ball"?"floating":"revolute";
    const axis=j.axis==="x"?"1 0 0":j.axis==="y"?"0 1 0":"0 0 1",origin=(j.offset.x/1000)+" "+(j.offset.y/1000)+" "+(j.offset.z/1000);
    const mimic=j.kind==="gear"||j.kind==="belt"?"<mimic joint=\"joint_"+safe(j.parentPartId)+"\" multiplier=\""+n(-(j.ratio||1))+"\" offset=\""+n(j.value||0)+"\"/>":"";
    return "  <joint name=\"joint_"+safe(j.childPartId)+"\" type=\""+type+"\"><parent link=\""+safe(j.parentPartId)+"\"/><child link=\""+safe(j.childPartId)+"\"/><origin xyz=\""+origin+"\" rpy=\"0 0 0\"/><axis xyz=\""+axis+"\"/><limit lower=\"-6.283\" upper=\"6.283\" effort=\"10000\" velocity=\"10\"/>"+mimic+"</joint>";
  });
  return "<?xml version=\"1.0\"?>\n<robot name=\""+safe(project.name)+"\">\n"+links.join("\n")+"\n"+joints.join("\n")+"\n</robot>\n";
}

export function exportEngineeringBomCsv(parts:EngineeringPart[],sourceRevision?:number,tractionCalculation?:LiftDesignResult["tractionCalculation"],calculationSourceRevision?:number):string {
  const groups=new Map<string,EngineeringPart[]>();
  for(const part of parts){
    const evidence:ManufacturerEvidence=part.manufacturerEvidence||{status:"unverified"};
    const key=JSON.stringify([part.kind,part.material,part.manufacturer||"",part.manufacturerPartNumber||"",part.width,part.depth,part.height,part.densityKgM3??null,part.unitCost??null,part.currency||"",part.sourceReference||"",part.certificationReference||"",evidence.status||"unverified",evidence.documentTitle||"",evidence.documentRevision||"",evidence.documentDate||"",evidence.reviewedBy||"",part.geometryStatus||"not-configured",part.cadGeometry?.kind||"",Boolean(part.occtMesh?.brep)]);
    const list=groups.get(key)||[];list.push(part);groups.set(key,list);
  }
  const calculationCurrent=sourceRevision!==undefined&&calculationSourceRevision===sourceRevision;
  const calculationStatus=tractionCalculation===null||tractionCalculation===undefined?"not-applicable":!calculationCurrent?"stale":tractionCalculation.status;
  const rows:Array<Array<string|number>>=[["Part IDs","Name","Category","Quantity","Material","Manufacturer","Manufacturer Part Number","Source Reference","Certification Reference","Manufacturer Evidence Status","Manufacturer Document Title","Manufacturer Document Revision","Manufacturer Document Date","Evidence Reviewed By","Density kg/m3","Volume per unit mm3","Volume Basis","Estimated Mass per unit kg","Estimated Total Mass kg","Unit Cost","Extended Cost","Currency","Width mm","Depth mm","Height mm","Geometry Status","Geometry Definition","Description","Source Project Revision","Traction Calculation Source Revision","Traction Calculation Status","Suspension Ratio","Design Rope Tension per Rope kN","Peak Sheave Torque N·m","Peak Sheave Speed rpm","Peak Drive Input Power kW"]];
  for(const group of groups.values()){
    const part=group[0],quantity=group.length,exactVolume=Number(part.occtMesh?.volumeMm3),hasExactVolume=Number.isFinite(exactVolume)&&exactVolume>0,geometry=hasExactVolume?placedMesh(part):null,volume=hasExactVolume?exactVolume*Math.pow(geometry?.scale??1,3):part.width*part.depth*part.height,mass=part.densityKgM3?volume/1e9*part.densityKgM3:null;
    const evidence:ManufacturerEvidence=part.manufacturerEvidence||{status:"unverified"};
    rows.push([group.map(item=>item.id).join(";"),part.name,part.kind,quantity,part.material,part.manufacturer||"",part.manufacturerPartNumber||"",part.sourceReference||"",part.certificationReference||"",evidence.status||"unverified",evidence.documentTitle||"",evidence.documentRevision||"",evidence.documentDate||"",evidence.reviewedBy||"",part.densityKgM3??"",volume,hasExactVolume?"OCCT B-rep volume":"Bounding-box estimate",mass??"",mass===null?"":mass*quantity,part.unitCost??"",part.unitCost===undefined?"":part.unitCost*quantity,part.currency||"",part.width,part.depth,part.height,part.geometryStatus||(hasExactVolume?"current":part.cadGeometry?"layout-envelope-unverified":"not-configured"),part.occtMesh?.brep?"OCCT B-rep":part.cadGeometry?"Parametric CAD profile":"Envelope only",part.description||"",sourceRevision??"",calculationCurrent?calculationSourceRevision??"": "",calculationStatus,calculationCurrent?tractionCalculation?.reevingFactor??"": "",calculationCurrent?tractionCalculation?.dynamicTensionPerRopeKN??"": "",calculationCurrent?tractionCalculation?.peakSheaveTorqueNm??"": "",calculationCurrent?tractionCalculation?.requiredSheaveSpeedRpm??"": "",calculationCurrent?tractionCalculation?.estimatedDriveInputPowerKw??"": ""]);
  }
  return "\uFEFF"+rows.map(row=>row.map(csv).join(",")).join("\r\n");
}

export function exportEngineeringProjectArchive(project:EngineeringProjectModel):string {
  const archive={format:"IlianaLift Engineering Project",formatVersion:1,exportedAt:new Date().toISOString(),units:"mm",project};
  return JSON.stringify(archive,null,2);
}

export function importEngineeringProjectArchive(source:string):EngineeringProjectModel {
  const parsed=JSON.parse(source);
  const project=parsed?.format==="IlianaLift Engineering Project"?parsed.project:parsed;
  if(!project||typeof project!=="object")throw new Error("فایل پروژه معتبر نیست.");
  if(project.schemaVersion!==2)throw new Error("نسخه ساختار پروژه پشتیبانی نمی‌شود؛ فایل باید schemaVersion 2 باشد.");
  if(!["elevator","escalator"].includes(project.equipmentType))throw new Error("نوع تجهیزات پروژه معتبر نیست.");
  if(!project.parameters||typeof project.parameters!=="object"||!Array.isArray(project.additionalParts)||!project.partOverrides||typeof project.partOverrides!=="object")throw new Error("ساختار پارامترها یا قطعات پروژه ناقص است.");
  for(const key of ["constraints","assemblies","sketches","joints","featureHistory","designReviews"]){
    if(project[key]!==undefined&&!Array.isArray(project[key]))throw new Error("ساختار "+key+" در فایل پروژه معتبر نیست.");
  }
  for(const part of project.additionalParts){
    if(!part||typeof part.id!=="string"||typeof part.name!=="string")throw new Error("یکی از قطعات پروژه شناسه یا نام معتبر ندارد.");
    if(part.occtMesh&&(!Array.isArray(part.occtMesh.positions)||!Array.isArray(part.occtMesh.indices)||typeof part.occtMesh.brep!=="string"))throw new Error("داده هندسه دقیق یکی از قطعات ناقص است.");
  }
  return {...project,updatedAt:new Date().toISOString()};
}

export function exportModelicaTemplate(project:EngineeringProjectModel):string {
  const p=project.parameters as Record<string,number|string>;
  const lines=project.equipmentType==="elevator"?[
    "model IlianaLiftElevatorDynamics",
    "  parameter Real ratedMass_kg = "+n(Number(p.carMassKg)||900)+";",
    "  parameter Real travel_m = "+n((Number(p.travelMm)||18000)/1000)+";",
    "  parameter Real ratedSpeed_mps = "+n(Number(p.speedMs)||1)+";",
    "  parameter Real gravity_mps2 = 9.80665;",
    "  parameter Real equivalentMovingMass_kg = ratedMass_kg;",
    "  Real position_m(start=0);",
    "  Real velocity_mps(start=0);",
    "  Real acceleration_mps2;",
    "  input Real driveForce_N;",
    "equation",
    "  der(position_m) = velocity_mps;",
    "  der(velocity_mps) = acceleration_mps2;",
    "  equivalentMovingMass_kg * acceleration_mps2 = driveForce_N;",
    "  assert(position_m >= -0.01 and position_m <= travel_m+0.01, \"Travel envelope exceeded\");",
    "  annotation(experiment(StartTime=0,StopTime=20,Interval=0.01));",
    "end IlianaLiftElevatorDynamics;"
  ]:[
    "model IlianaLiftEscalatorDynamics",
    "  parameter Real rise_m = "+n((Number(p.riseMm)||5000)/1000)+";",
    "  parameter Real stepPitch_m = "+n((Number(p.stepPitchMm)||400)/1000)+";",
    "  parameter Real ratedSpeed_mps = "+n(Number(p.speedMs)||0.5)+";",
    "  Real pathPosition_m(start=0);",
    "  Real stepIndex;",
    "equation",
    "  der(pathPosition_m) = ratedSpeed_mps;",
    "  stepIndex = pathPosition_m / stepPitch_m;",
    "  annotation(experiment(StartTime=0,StopTime=60,Interval=0.01));",
    "end IlianaLiftEscalatorDynamics;"
  ];
  return lines.join("\n")+"\n";
}
