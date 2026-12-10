import type { EngineeringPart } from "./engineeringProjectModel";

export type CadAssembly = { id: string; name: string; partIds: string[]; parentAssemblyId?: string };
export type SketchEntity = { id: string; kind: "polyline" | "circle"; points: Array<{ x: number; y: number }>; radius?: number; dimensionMm?: number };
export type SketchConstraintKind = "horizontal" | "vertical" | "parallel" | "perpendicular" | "coincident" | "equal" | "concentric" | "tangent" | "distance" | "radius";
export type SketchConstraint = { id: string; kind: SketchConstraintKind; entityIds: string[]; value?: number };
export type CadSketch = { id: string; name: string; plane: "XY" | "XZ" | "YZ"; entities: SketchEntity[]; constraints: SketchConstraint[]; solverStatus?: { converged: boolean; residual: number; iterations: number; message: string } };
export type Interference = { first: EngineeringPart; second: EngineeringPart; penetrationMm: number; method: "oriented-box-sat" };

type V3 = [number, number, number];
const dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=(a:V3)=>Math.hypot(...a);
const unit=(a:V3):V3=>{const n=norm(a)||1;return [a[0]/n,a[1]/n,a[2]/n];};
const add=(a:V3,b:V3):V3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a:V3,s:number):V3=>[a[0]*s,a[1]*s,a[2]*s];
function orientedBox(part:EngineeringPart){
 const rx=(part.rotationX||0)*Math.PI/180,ry=(part.rotationY||0)*Math.PI/180,rz=(part.rotationZ||0)*Math.PI/180;
 const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
 const rotate=(v:V3):V3=>{const x1=v[0],y1=v[1]*cx-v[2]*sx,z1=v[1]*sx+v[2]*cx;const x2=x1*cy+z1*sy,y2=y1,z2=-x1*sy+z1*cy;return [x2*cz-y2*sz,x2*sz+y2*cz,z2];};
 return {center:[part.x+part.width/2,part.y+part.depth/2,part.z+part.height/2] as V3,axes:[rotate([1,0,0]),rotate([0,1,0]),rotate([0,0,1])] as V3[],half:[Math.abs(part.width)/2,Math.abs(part.depth)/2,Math.abs(part.height)/2] as V3};
}
function projectionRadius(box:ReturnType<typeof orientedBox>,axis:V3){return box.half.reduce((sum,h,i)=>sum+h*Math.abs(dot(box.axes[i],axis)),0);}
export function detectOrientedBoxInterferences(parts:EngineeringPart[],toleranceMm=0.5):Interference[]{
 const result:Interference[]=[];
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
  const a=parts[i],b=parts[j];
  if(a.kind==="shaft"||b.kind==="shaft")continue;
  const A=orientedBox(a),B=orientedBox(b),delta=sub(B.center,A.center);
  const axes:V3[]=[...A.axes,...B.axes];
  for(const aa of A.axes)for(const bb of B.axes){const c=cross(aa,bb);if(norm(c)>1e-8)axes.push(unit(c));}
  let minOverlap=Infinity,collides=true;
  for(const raw of axes){const axis=unit(raw),overlap=projectionRadius(A,axis)+projectionRadius(B,axis)-Math.abs(dot(delta,axis));if(overlap<=toleranceMm){collides=false;break;}minOverlap=Math.min(minOverlap,overlap);}
  if(collides)result.push({first:a,second:b,penetrationMm:minOverlap,method:"oriented-box-sat"});
 }
 return result;
}
export function translateEngineeringParts(parts:EngineeringPart[],ids:string[],delta:{x:number;y:number;z:number}):EngineeringPart[]{
 const selected=new Set(ids);return parts.map(part=>selected.has(part.id)&&part.editable?{...part,x:part.x+delta.x,y:part.y+delta.y,z:part.z+delta.z}:part);
}
export function getAssemblyPartIds(assemblies:CadAssembly[],assemblyId:string):string[]{
 const byId=new Map(assemblies.map(a=>[a.id,a])),result=new Set<string>(),visited=new Set<string>();
 const visit=(id:string)=>{if(visited.has(id))return;visited.add(id);const a=byId.get(id);if(!a)return;a.partIds.forEach(p=>result.add(p));assemblies.filter(child=>child.parentAssemblyId===id).forEach(child=>visit(child.id));};
 visit(assemblyId);return [...result];
}
export function moveAssemblyTree(parts:EngineeringPart[],assemblies:CadAssembly[],assemblyId:string,delta:{x:number;y:number;z:number}):EngineeringPart[]{
 return translateEngineeringParts(parts,getAssemblyPartIds(assemblies,assemblyId),delta);
}
const dist=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(b.x-a.x,b.y-a.y);
const midpoint=(a:{x:number;y:number},b:{x:number;y:number})=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function rotateSegment(entity:SketchEntity,angle:number){
 if(entity.kind!=="polyline"||entity.points.length<2)return;
 const a=entity.points[0],b=entity.points[entity.points.length-1],m=midpoint(a,b),length=dist(a,b),half=length/2;
 entity.points[entity.points.length-1]={x:m.x+Math.cos(angle)*half,y:m.y+Math.sin(angle)*half};
 entity.points[0]={x:m.x-Math.cos(angle)*half,y:m.y-Math.sin(angle)*half};
}
export function solveSketchConstraints(sketch:CadSketch,maxIterations=120,tolerance=1e-4):CadSketch{
 const entities=sketch.entities.map(e=>({...e,points:e.points.map(p=>({...p}))}));
 const byId=new Map(entities.map(e=>[e.id,e]));
 let residual=Infinity,iteration=0;
 const setPoint=(entity:SketchEntity,index:number,p:{x:number;y:number})=>{if(entity.points[index])entity.points[index]=p;};
 for(iteration=1;iteration<=maxIterations;iteration++){
  residual=0;
  for(const c of sketch.constraints){
   const a=byId.get(c.entityIds[0]),b=byId.get(c.entityIds[1]);if(!a)continue;
   const lastA=a.points.length-1,firstB=0;
   if(c.kind==="horizontal"&&a.kind==="polyline"&&lastA>0){const p=a.points[lastA],q=a.points[lastA-1],err=p.y-q.y;residual=Math.max(residual,Math.abs(err));p.y=q.y;}
   else if(c.kind==="vertical"&&a.kind==="polyline"&&lastA>0){const p=a.points[lastA],q=a.points[lastA-1],err=p.x-q.x;residual=Math.max(residual,Math.abs(err));p.x=q.x;}
   else if(c.kind==="coincident"&&b&&a.points.length&&b.points.length){const p=a.points[lastA],q=b.points[firstB],m=midpoint(p,q);residual=Math.max(residual,dist(p,q));setPoint(a,lastA,m);setPoint(b,firstB,m);}
   else if(c.kind==="concentric"&&b?.kind==="circle"&&a.kind==="circle"){const p=a.points[0],q=b.points[0],m=midpoint(p,q);residual=Math.max(residual,dist(p,q));a.points[0]=m;b.points[0]=m;}
   else if((c.kind==="parallel"||c.kind==="perpendicular")&&b&&a.kind==="polyline"&&b.kind==="polyline"&&a.points.length>1&&b.points.length>1){
    const av=a.points[a.points.length-1],ap=a.points[0],bv=b.points[b.points.length-1],bp=b.points[0],aa=Math.atan2(av.y-ap.y,av.x-ap.x),bb=Math.atan2(bv.y-bp.y,bv.x-bp.x),target=aa+(c.kind==="parallel"?0:Math.PI/2),err=Math.atan2(Math.sin(bb-target),Math.cos(bb-target));residual=Math.max(residual,Math.abs(err));rotateSegment(b,target);
   }
   else if(c.kind==="equal"&&b&&a.kind==="circle"&&b.kind==="circle"){const err=Math.abs((a.radius||0)-(b.radius||0));residual=Math.max(residual,err);b.radius=a.radius;}
   else if(c.kind==="equal"&&b&&a.kind==="polyline"&&b.kind==="polyline"&&a.points.length>1&&b.points.length>1){const la=dist(a.points[0],a.points[a.points.length-1]),lb=dist(b.points[0],b.points[b.points.length-1]),err=Math.abs(la-lb);residual=Math.max(residual,err);const angle=Math.atan2(b.points[b.points.length-1].y-b.points[0].y,b.points[b.points.length-1].x-b.points[0].x);rotateSegment(b,angle);const p=b.points[0],q=b.points[b.points.length-1],m=midpoint(p,q),half=la/2;b.points[0]={x:m.x-Math.cos(angle)*half,y:m.y-Math.sin(angle)*half};b.points[b.points.length-1]={x:m.x+Math.cos(angle)*half,y:m.y+Math.sin(angle)*half};}
   else if(c.kind==="distance"&&a.kind==="polyline"&&a.points.length>1&&typeof c.value==="number"){const p=a.points[0],q=a.points[a.points.length-1],len=dist(p,q)||1,err=Math.abs(len-c.value),angle=Math.atan2(q.y-p.y,q.x-p.x);residual=Math.max(residual,err);a.points[a.points.length-1]={x:p.x+Math.cos(angle)*c.value,y:p.y+Math.sin(angle)*c.value};}\n   else if(c.kind==="radius"&&a.kind==="circle"&&typeof c.value==="number"){const err=Math.abs((a.radius||0)-c.value);residual=Math.max(residual,err);a.radius=c.value;}\n   else if(c.kind==="tangent"&&b&&a.kind==="circle"&&b.kind==="polyline"&&b.points.length>1){const center=a.points[0],p=b.points[0],q=b.points[b.points.length-1],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1,d=Math.abs(dx*(p.y-center.y)-(p.x-center.x)*dy)/len,err=Math.abs(d-(a.radius||0));residual=Math.max(residual,err);const signed=(dx*(p.y-center.y)-(p.x-center.x)*dy)>=0?1:-1;a.points[0]={x:(p.x+q.x)/2-dy/len*(a.radius||0)*signed,y:(p.y+q.y)/2+dx/len*(a.radius||0)*signed};}
  }
  if(residual<=tolerance)break;
 }
 return {...sketch,entities,solverStatus:{converged:residual<=tolerance,residual,iterations:Math.min(iteration,maxIterations),message:residual<=tolerance?"قیود با تلرانس حل‌گر برآورده شدند.":"حل‌گر به همگرایی نرسید؛ قیود یا هندسه نیازمند بازبینی هستند."}};
}
export function createCadId():string{return crypto.randomUUID();}
