import { OcctKernel, JoinType, renderMultiviewSVG } from "https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/+esm";
const WASM_URL="https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/dist/occt-wasm.wasm";
const TYPES=["build-sketch-solid","hole-solid","loft-solid","sweep-solid","primitive-solid","boolean-op","edge-modifier","shell-solid","pattern-solid","offset-solid","transform-solid","import-step","import-brep","mesh-brep","export-step","export-brep","export-stl","inspect-brep","section-brep","render-drawing","export-assembly-step","export-glb","import-xcaf-step","interference-check"];
const v=p=>({x:Number(p?.x)||0,y:Number(p?.y)||0,z:Number(p?.z)||0});
const point=(p,plane,offset)=>plane==="XY"?{x:p.x,y:p.y,z:offset}:plane==="XZ"?{x:p.x,y:-offset,z:p.y}:{x:offset,y:p.x,z:p.y};
self.addEventListener("message",async({data})=>{
 if(!data||!TYPES.includes(data.type))return;
 const started=performance.now(),handles=[];let kernel,topologyEvolution=null;
 const keep=h=>(handles.push(h),h);
 const counts=shape=>{const out={};for(const kind of ["solid","shell","face","wire","edge","vertex"]){const list=kernel.getSubShapes(shape,kind);out[kind]=list.length;for(const h of list)try{kernel.release(h)}catch{}}return out};
 const indexedHashes=(shape,kind)=>{let subShapes=[];try{subShapes=kernel.getSubShapes(shape,kind);return subShapes.map(item=>kernel.hashCode(item,2147483647));}catch{return[];}finally{for(const item of subShapes)try{kernel.release(item)}catch{}}};
 const faceHashes=shape=>indexedHashes(shape,"face");
 const withHistory=(e,inputShapes=[])=>{const fields=["modified","generated","deleted","edgeModified","edgeGenerated","edgeDeleted","firstShape","lastShape","spineGenerated","inputShapes","resultCounts","modifiedIndexed","generatedIndexed","deletedIndexed","edgeModifiedIndexed","edgeGeneratedIndexed","edgeDeletedIndexed","firstShapeIndexed","lastShapeIndexed","spineGeneratedIndexed"];const unchangedIndexed={faces:inputShapes.map(input=>kernel.subShapesIndexed(e.result,input,"face")),edges:inputShapes.map(input=>kernel.subShapesIndexed(e.result,input,"edge")),vertices:inputShapes.map(input=>kernel.subShapesIndexed(e.result,input,"vertex"))};topologyEvolution=[...(topologyEvolution||[]),{...Object.fromEntries(fields.map(key=>[key,Array.from(e[key]||[])])),unchangedIndexed}];return keep(e.result)};
 const withHistoryFallback=(history,fallback,inputShapes=[])=>{try{return withHistory(history(),inputShapes)}catch{topologyEvolution=null;return keep(fallback())}};
 const info=shape=>{const b=kernel.getBoundingBox(shape),c=kernel.getCenterOfMass(shape),topology=counts(shape);let faceHashes=[],edgeHashes=[],vertexHashes=[],edgeFaceAdjacency=null,vertexEdgeAdjacency=null;try{if(typeof kernel.subShapeHashes==="function"){faceHashes=kernel.subShapeHashes(shape,"face",2147483647);edgeHashes=kernel.subShapeHashes(shape,"edge",2147483647);vertexHashes=kernel.subShapeHashes(shape,"vertex",2147483647);}}catch{}try{if(typeof kernel.ancestorsIndexed==="function"){edgeFaceAdjacency=kernel.ancestorsIndexed(shape,"edge","face");vertexEdgeAdjacency=kernel.ancestorsIndexed(shape,"vertex","edge");}}catch{}return{valid:kernel.isValid(shape),shapeType:kernel.getShapeType(shape),volumeMm3:kernel.getVolume(shape),surfaceAreaMm2:kernel.getSurfaceArea(shape),centerOfMass:v(c),inertiaTensor:kernel.getInertia(shape),boundingBoxMm:b,topology,topologyIdentity:{faceHashes,edgeHashes,vertexHashes,edgeFaceAdjacency,vertexEdgeAdjacency}}};
 const wire=(points,closed,plane="XY",offset=0)=>{const pts=[...points];if(closed&&pts.length>2&&Math.hypot(pts[0].x-pts.at(-1).x,pts[0].y-pts.at(-1).y)<1e-6)pts.pop();if(pts.length<(closed?3:2))throw Error("نقاط هندسه کافی نیست.");const edges=[];for(let i=0;i<(closed?pts.length:pts.length-1);i++){const a=point(pts[i],plane,offset),b=point(pts[(i+1)%pts.length],plane,offset);if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-7)throw Error("ضلع با طول صفر وجود دارد.");edges.push(keep(kernel.makeLineEdge(a,b)));}return keep(kernel.makeWire(edges));};
 const profile=(entity,plane="XY",offset=0)=>{
  const center=point(entity.points?.[0]||{x:0,y:0},plane,offset),normal=plane==="XY"?{x:0,y:0,z:1}:plane==="XZ"?{x:0,y:-1,z:0}:{x:1,y:0,z:0};
  if(entity.kind==="circle"||entity.kind==="ellipse"){
   const edge=entity.kind==="circle"?kernel.makeCircleEdge(center,normal,Number(entity.radius)):kernel.makeEllipseEdge(center,normal,Math.max(Number(entity.radius||1),Number(entity.minorRadius||entity.radius||1)),Math.min(Number(entity.radius||1),Number(entity.minorRadius||entity.radius||1)));
   return keep(kernel.makeWire([keep(edge)]));
  }
  if(entity.kind==="arc"){
   const radius=Number(entity.radius),start=Number(entity.startAngleRad||0),end=Number(entity.endAngleRad??Math.PI),sweep=end-start;
   if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(start)||!Number.isFinite(end)||Math.abs(sweep)<1e-9)throw Error("تعریف Arc برای ساخت پروفیل معتبر نیست.");
   const edge=keep(Math.abs(Math.abs(sweep)-Math.PI*2)<1e-6?kernel.makeCircleEdge(center,normal,radius):kernel.makeCircleArc(center,normal,radius,start,end));
   const edges=[edge];
   if(Math.abs(Math.abs(sweep)-Math.PI*2)>=1e-6){
    const origin2d=entity.points?.[0]||{x:0,y:0};
    const startPoint=point({x:origin2d.x+Math.cos(start)*radius,y:origin2d.y+Math.sin(start)*radius},plane,offset);
    const endPoint=point({x:origin2d.x+Math.cos(end)*radius,y:origin2d.y+Math.sin(end)*radius},plane,offset);
    if(Math.hypot(startPoint.x-endPoint.x,startPoint.y-endPoint.y,startPoint.z-endPoint.z)>1e-7)edges.push(keep(kernel.makeLineEdge(endPoint,startPoint)));
   }
   return keep(kernel.makeWire(edges));
  }
  if(entity.kind==="spline"){
   const poles=(entity.points||[]).map(p=>point(p,plane,offset));
   if(poles.length<2)throw Error("Spline حداقل به دو نقطه کنترل نیاز دارد.");
   const degree=Math.max(1,Math.min(poles.length-1,Math.floor(Number(entity.degree||3))));
   const knots=Array.isArray(entity.knots)?entity.knots.map(Number):[];
   let edges;
   if(knots.length){
    if(knots.length!==poles.length+degree+1||!knots.every(Number.isFinite)||!knots.every((v,i)=>i===0||v>=knots[i-1])||!(knots[degree]<knots[poles.length]))throw Error("بردار گره‌های NURBS با درجه و نقاط کنترل سازگار نیست.");
    const unique=[],multiplicities=[];
    for(const knot of knots){if(unique.length&&Math.abs(knot-unique[unique.length-1])<1e-12)multiplicities[multiplicities.length-1]++;else{unique.push(knot);multiplicities.push(1);}}
    for(const multiplicity of multiplicities)if(multiplicity>degree+1)throw Error("تکرار گره NURBS از درجه منحنی بیشتر است.");
    const weights=Array.isArray(entity.weights)?entity.weights.map(Number):poles.map(()=>1);
    if(weights.length!==poles.length||weights.some(w=>!Number.isFinite(w)||w<=0))throw Error("وزن‌های NURBS نامعتبر هستند.");
    edges=[keep(kernel.makeBSplineEdge(poles.flatMap(p=>[p.x,p.y,p.z]),weights,unique,multiplicities,degree,false))];
   }else{
    if(Array.isArray(entity.weights)&&entity.weights.length)throw Error("وزن‌های NURBS بدون بردار گره قابل استفاده نیستند.");
    edges=[keep(kernel.interpolatePoints(poles,false))];
   }
   const parameters=kernel.curveParameters(edges[0]),first=kernel.curvePointAtParam(edges[0],parameters.first),last=kernel.curvePointAtParam(edges[0],parameters.last);
   if(Math.hypot(first.x-last.x,first.y-last.y,first.z-last.z)>1e-7)edges.push(keep(kernel.makeLineEdge(last,first)));
   return keep(kernel.makeWire(edges));
  }
  return wire(entity.points||[],true,plane,offset);
 };
 const PROFILE_BOUNDARY_TOLERANCE_MM=0.01;
 const project2d=(p,plane)=>plane==="XY"?{x:p.x,y:p.y}:plane==="XZ"?{x:p.x,y:p.z}:{x:p.y,y:p.z};
 const PROFILE_CURVE_CHORD_TOLERANCE_MM=0.0025;
 const PROFILE_CURVE_MAX_SUBDIVISION_DEPTH=18;
 const sampleWire2d=(sourceWire,plane,curveKind)=>{
  const edges=kernel.getSubShapes(sourceWire,"edge"),points=[];
  const distanceToChord=(point,start,end)=>{
   const dx=end.x-start.x,dy=end.y-start.y,length2=dx*dx+dy*dy;
   if(length2<=1e-18)return Math.hypot(point.x-start.x,point.y-start.y);
   const t=Math.max(0,Math.min(1,((point.x-start.x)*dx+(point.y-start.y)*dy)/length2));
   return Math.hypot(point.x-(start.x+t*dx),point.y-(start.y+t*dy));
  };
  try{
   for(let edgeIndex=0;edgeIndex<edges.length;edgeIndex++){
    const edge=edges[edgeIndex],parameters=kernel.curveParameters(edge),first=Number(parameters.first),last=Number(parameters.last);
    if(!Number.isFinite(first)||!Number.isFinite(last)||Math.abs(last-first)<1e-12)throw Error("پارامترهای منحنی پروفیل معتبر نیستند.");
    const at=t=>project2d(kernel.curvePointAtParam(edge,t),plane);
    const start=at(first),end=at(last);
    if(edgeIndex===0)points.push(start);
    if(curveKind==="polyline"){points.push(end);continue;}
    const subdivide=(t0,p0,t1,p1,depth)=>{
     const span=t1-t0,q1=at(t0+span*.25),mid=at(t0+span*.5),q3=at(t0+span*.75);
     const error=Math.max(distanceToChord(q1,p0,p1),distanceToChord(mid,p0,p1),distanceToChord(q3,p0,p1));
     if(error<=PROFILE_CURVE_CHORD_TOLERANCE_MM){points.push(p1);return;}
     if(depth>=PROFILE_CURVE_MAX_SUBDIVISION_DEPTH)throw Error("نمونه‌برداری تطبیقی منحنی به تلرانس ۰٫۰۰۲۵ میلی‌متر همگرا نشد؛ پروفیل را ساده‌تر یا بازبینی کنید.");
     const tm=t0+span*.5;
     subdivide(t0,p0,tm,mid,depth+1);
     subdivide(tm,mid,t1,p1,depth+1);
    };
    subdivide(first,start,last,end,0);
    if(points.length>65536)throw Error("تعداد نقاط نمونه‌برداری پروفیل از سقف ۶۵۵۳۶ عبور کرد؛ ساخت حجم متوقف شد.");
   }
  }finally{for(const edge of edges)try{kernel.release(edge)}catch{}}
  if(points.length>1&&Math.hypot(points[0].x-points.at(-1).x,points[0].y-points.at(-1).y)<=1e-7)points.pop();
  if(points.length<3)throw Error("پروفیل بسته باید حداقل سه نقطه مرزی متمایز داشته باشد.");
  return points;
 };
 const orient2d=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const onSegment=(p,a,b,tol=1e-8)=>Math.abs(orient2d(a,b,p))<=tol&&p.x>=Math.min(a.x,b.x)-tol&&p.x<=Math.max(a.x,b.x)+tol&&p.y>=Math.min(a.y,b.y)-tol&&p.y<=Math.max(a.y,b.y)+tol;
 const segmentsIntersect=(a,b,c,d)=>{
  const o1=orient2d(a,b,c),o2=orient2d(a,b,d),o3=orient2d(c,d,a),o4=orient2d(c,d,b),tol=1e-8;
  if(((o1>tol&&o2< -tol)||(o1< -tol&&o2>tol))&&((o3>tol&&o4< -tol)||(o3< -tol&&o4>tol)))return true;
  return onSegment(c,a,b,tol)||onSegment(d,a,b,tol)||onSegment(a,c,d,tol)||onSegment(b,c,d,tol);
 };
 const selfIntersection=(points)=>{
  const count=points.length;
  for(let i=0;i<count;i++){
   const a=points[i],b=points[(i+1)%count];
   if(Math.hypot(a.x-b.x,a.y-b.y)<=1e-8)return {first:i,second:i};
   for(let j=i+1;j<count;j++){
    if(j===i||j===(i+1)%count||i===(j+1)%count)continue;
    const c=points[j],d=points[(j+1)%count];
    if(segmentsIntersect(a,b,c,d))return {first:i,second:j};
   }
  }
  return null;
 };
 const pointSegmentDistance=(p,a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy;
  if(length2<=1e-16)return Math.hypot(p.x-a.x,p.y-a.y);
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/length2));
  return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));
 };
 const boundaryDistance=(first,second)=>{
  let minimum=Infinity;
  for(let i=0;i<first.length;i++)for(let j=0;j<second.length;j++){
   const a=first[i],b=first[(i+1)%first.length],c=second[j],d=second[(j+1)%second.length];
   if(segmentsIntersect(a,b,c,d))return 0;
   minimum=Math.min(minimum,pointSegmentDistance(a,c,d),pointSegmentDistance(b,c,d),pointSegmentDistance(c,a,b),pointSegmentDistance(d,a,b));
  }
  return minimum;
 };
 const validateLoftSection=(section,sectionIndex)=>{
  const plane=section?.plane||"XY",offset=Number(section?.offsetMm||0),entities=(section?.entities||[]).filter(entity=>entity.closed);
  if(!["XY","XZ","YZ"].includes(plane)||!Number.isFinite(offset))throw Error("صفحه یا آفست مقطع Loft شماره "+(sectionIndex+1)+" معتبر نیست.");
  if(!entities.length)throw Error("مقطع Loft شماره "+(sectionIndex+1)+" پروفیل بسته ندارد.");
  const ids=entities.map(entity=>String(entity.id||""));
  if(ids.some(id=>!id)||new Set(ids).size!==ids.length)throw Error("شناسه پروفیل‌های مقطع Loft باید یکتا و غیرخالی باشد.");
  const ranked=entities.map((entity,index)=>{
   if(!Array.isArray(entity.points)||entity.points.some(point=>!Number.isFinite(Number(point?.x))||!Number.isFinite(Number(point?.y))))throw Error("مختصات پروفیل مقطع Loft باید متناهی باشد.");
   if(["circle","ellipse","arc"].includes(entity.kind)&&(!Number.isFinite(Number(entity.radius))||Number(entity.radius)<=0))throw Error("شعاع پروفیل مقطع Loft باید مثبت باشد.");
   if(entity.kind==="ellipse"&&(!Number.isFinite(Number(entity.minorRadius||entity.radius))||Number(entity.minorRadius||entity.radius)<=0))throw Error("نیم‌محور کوچک بیضی در مقطع Loft معتبر نیست.");
   const wire=profile(entity,plane,offset),samples=sampleWire2d(wire,plane,entity.kind),crossing=selfIntersection(samples);
   if(crossing)throw Error("پروفیل مقطع Loft شماره "+(sectionIndex+1)+" خودمتقاطع یا دارای ضلع تکراری است.");
   const face=keep(kernel.makeFace(wire)),area=Number(kernel.getSurfaceArea(face));
   if(!kernel.isValid(face)||!Number.isFinite(area)||area<=1e-8)throw Error("پروفیل مقطع Loft شماره "+(sectionIndex+1)+" سطح معتبر با مساحت مثبت ندارد.");
   return {entity,wire,face,samples,area,index};
  }).sort((a,b)=>b.area-a.area);
  const overlapArea=(first,second)=>{
   const common=kernel.common(first,second);
   try{return Math.max(0,Number(kernel.getSurfaceArea(common)||0));}
   finally{try{kernel.release(common)}catch{}}
  };
  const areaTolerance=area=>Math.max(1e-6,area*1e-7);
  const outer=ranked[0],holes=ranked.slice(1);
  for(const hole of holes){
   if(Math.abs(overlapArea(outer.face,hole.face)-hole.area)>areaTolerance(hole.area))throw Error("حفره مقطع Loft شماره "+(sectionIndex+1)+" خارج از پروفیل بیرونی یا جدا از آن است.");
   if(boundaryDistance(outer.samples,hole.samples)<=PROFILE_BOUNDARY_TOLERANCE_MM)throw Error("فاصله حفره از مرز بیرونی مقطع Loft شماره "+(sectionIndex+1)+" کمتر از تلرانس ۰٫۰۱ میلی‌متر است.");
  }
  for(let i=0;i<holes.length;i++)for(let j=i+1;j<holes.length;j++){
   if(overlapArea(holes[i].face,holes[j].face)>Math.max(areaTolerance(holes[i].area),areaTolerance(holes[j].area)))throw Error("حفره‌های مقطع Loft شماره "+(sectionIndex+1)+" هم‌پوشان هستند.");
   if(boundaryDistance(holes[i].samples,holes[j].samples)<=PROFILE_BOUNDARY_TOLERANCE_MM)throw Error("دیواره بین حفره‌های مقطع Loft شماره "+(sectionIndex+1)+" از تلرانس ۰٫۰۱ میلی‌متر کمتر است.");
  }
  return {plane,offset,loops:ranked.map(item=>item.entity)};
 };
 const build=(sketch,operation,depth,angle)=>{
  if(!sketch?.entities?.length)throw Error("اسکچ خالی است.");
  const plane=sketch.plane||"XY",offset=Number(sketch.offsetMm||0);
  if(!["XY","XZ","YZ"].includes(plane)||!Number.isFinite(offset))throw Error("صفحه یا آفست اسکچ معتبر نیست.");
  const loops=sketch.entities.filter(entity=>entity.closed);
  if(!loops.length)throw Error("پروفیل بسته وجود ندارد.");
  const ids=loops.map(entity=>String(entity.id||""));
  if(ids.some(id=>!id)||new Set(ids).size!==ids.length)throw Error("شناسه پروفیل‌های بسته باید یکتا و غیرخالی باشد.");
  for(const entity of loops){
   if(!Array.isArray(entity.points)||entity.points.some(point=>!Number.isFinite(Number(point?.x))||!Number.isFinite(Number(point?.y))))throw Error("مختصات پروفیل باید عدد متناهی باشد.");
   if(["circle","ellipse","arc"].includes(entity.kind)&&(!Number.isFinite(Number(entity.radius))||Number(entity.radius)<=0))throw Error("شعاع پروفیل باید مثبت و متناهی باشد.");
   if(entity.kind==="ellipse"&&(!Number.isFinite(Number(entity.minorRadius||entity.radius))||Number(entity.minorRadius||entity.radius)<=0))throw Error("نیم‌محور کوچک بیضی معتبر نیست.");
  }
  const ranked=loops.map((entity,index)=>{
   const wire=profile(entity,plane,offset),samples=sampleWire2d(wire,plane,entity.kind),crossing=selfIntersection(samples);
   if(crossing)throw Error("پروفیل Sketch خودمتقاطع یا دارای ضلع تکراری است؛ تقاطع بین قطعات مرزی "+(crossing.first+1)+" و "+(crossing.second+1)+" شناسایی شد.");
   const face=keep(kernel.makeFace(wire)),area=Number(kernel.getSurfaceArea(face));
   if(!kernel.isValid(face)||!Number.isFinite(area)||area<=1e-8)throw Error("یکی از حلقه‌های Sketch سطح دوبعدی معتبر با مساحت مثبت تشکیل نمی‌دهد.");
   return {entity,wire,face,area,index,samples};
  }).sort((a,b)=>b.area-a.area);
  const outer=ranked[0],holes=ranked.slice(1);
  const overlapArea=(first,second)=>{
   const common=keep(kernel.common(first,second));
   try{return Math.max(0,Number(kernel.getSurfaceArea(common)||0));}
   finally{try{kernel.release(common)}catch{}}
  };
  const areaTolerance=area=>Math.max(1e-6,area*1e-7);
  for(const hole of holes){
   const overlap=overlapArea(outer.face,hole.face);
   if(Math.abs(overlap-hole.area)>areaTolerance(hole.area))throw Error("پروفیل‌های جدا یا خارج از حلقه بیرونی پشتیبانی نمی‌شوند؛ برای هر حجم مستقل یک Feature جدا بسازید.");
   const clearance=boundaryDistance(outer.samples,hole.samples);
   if(clearance<=PROFILE_BOUNDARY_TOLERANCE_MM)throw Error("مرز حفره با پروفیل بیرونی مماس یا نزدیک‌تر از تلرانس ۰٫۰۱ میلی‌متر است؛ ضخامت صفر یا دیواره غیرقابل ساخت ایجاد می‌شود.");
  }
  for(let i=0;i<holes.length;i++)for(let j=i+1;j<holes.length;j++){
   const overlap=overlapArea(holes[i].face,holes[j].face);
   if(overlap>Math.max(areaTolerance(holes[i].area),areaTolerance(holes[j].area)))throw Error("حفره‌های تودرتو یا هم‌پوشان در این مرحله پشتیبانی نمی‌شوند؛ حلقه‌ها را بدون هم‌پوشانی تعریف کنید.");
   if(boundaryDistance(holes[i].samples,holes[j].samples)<=PROFILE_BOUNDARY_TOLERANCE_MM)throw Error("فاصله مرز دو حفره کمتر از تلرانس ۰٫۰۱ میلی‌متر است؛ دیواره جداکننده قابل اتکا نیست.");
  }
  const face=holes.length?keep(kernel.addHolesInFace(outer.face,holes.map(item=>item.wire))):outer.face;
  if(operation==="revolve"){
   const degrees=Number(angle??360);
   if(!Number.isFinite(degrees)||degrees<=0||degrees>360)throw Error("زاویه دوران باید بیشتر از صفر و حداکثر ۳۶۰ درجه باشد.");
   const axis=plane==="XY"?{point:{x:0,y:0,z:offset},direction:{x:0,y:1,z:0}}:plane==="XZ"?{point:{x:0,y:-offset,z:0},direction:{x:0,y:0,z:1}}:{point:{x:offset,y:0,z:0},direction:{x:0,y:0,z:1}};
   const radians=degrees*Math.PI/180;
   return withHistoryFallback(()=>kernel.revolveWithHistory(face,axis,radians,faceHashes(face),2147483647),()=>kernel.revolve(face,axis,radians),[face]);
  }
  if(operation!=="extrude")throw Error("نوع ساخت Sketch پشتیبانی نمی‌شود.");
  const d=Number(depth??100);
  if(!Number.isFinite(d)||d<=0)throw Error("عمق اکسترود باید عدد متناهی و بزرگ‌تر از صفر باشد.");
  const vec=plane==="XY"?[0,0,d]:plane==="XZ"?[0,-d,0]:[d,0,0];
  return withHistoryFallback(()=>kernel.extrudeWithHistory(face,vec[0],vec[1],vec[2],faceHashes(face),2147483647),()=>kernel.extrude(face,...vec),[face]);
 };
 const calculateVertexNormals=(positions,indices)=>{
  if(!positions||positions.length%3!==0||!indices||indices.length%3!==0)throw Error("مش OCCT برای تولید نرمال‌های رأس معتبر نیست.");
  const normals=new Float64Array(positions.length);
  for(let i=0;i<indices.length;i+=3){
   const ia=Number(indices[i])*3,ib=Number(indices[i+1])*3,ic=Number(indices[i+2])*3;
   if([ia,ib,ic].some(index=>!Number.isInteger(index)||index<0||index+2>=positions.length))throw Error("اندیس مثلث مش OCCT خارج از محدوده است.");
   const ax=positions[ia],ay=positions[ia+1],az=positions[ia+2],ux=positions[ib]-ax,uy=positions[ib+1]-ay,uz=positions[ib+2]-az,vx=positions[ic]-ax,vy=positions[ic+1]-ay,vz=positions[ic+2]-az;
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   for(const index of [ia,ib,ic]){normals[index]+=nx;normals[index+1]+=ny;normals[index+2]+=nz;}
  }
  for(let i=0;i<normals.length;i+=3){const length=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(length>1e-20){normals[i]/=length;normals[i+1]/=length;normals[i+2]/=length;}}
  return Float32Array.from(normals);
 };
 const finish=(shape,type,extra={})=>{const details=info(shape);if(!details.valid)throw Error("OCCT هندسه خروجی را نامعتبر تشخیص داد.");if(["build-sketch-solid","loft-solid","sweep-solid","primitive-solid"].includes(data.type)&&(Number(details.topology?.solid||0)<1||!Number.isFinite(Number(details.volumeMm3))||Number(details.volumeMm3)<=0))throw Error("خروجی عملیات باید حداقل یک حجم بسته معتبر با حجم مثبت باشد. Diagnostics: "+JSON.stringify({operation:data.type,shapeType:details.shapeType,valid:details.valid,volumeMm3:details.volumeMm3,topology:details.topology}));const options={linearDeflection:Number(data.linearDeflection||.1),angularDeflection:Number(data.angularDeflection||.35)};let mesh;try{if(typeof kernel.meshShape==="function")mesh=kernel.meshShape(shape,options);}catch{}if(!mesh?.positions||mesh.positions.length<9||!mesh?.indices||mesh.indices.length<3)mesh=kernel.tessellate(shape,options);if(!mesh?.positions||mesh.positions.length<9||!mesh?.indices||mesh.indices.length<3)throw Error("OCCT حجم معتبر ساخت، اما شبکه‌بندی مثلثی خروجی ناقص است؛ B-rep حفظ شد و مش قابل نمایش تولید نشد.");const brep=kernel.toBREP(shape);const normals=mesh.normals&&mesh.normals.length===mesh.positions.length?mesh.normals:calculateVertexNormals(mesh.positions,mesh.indices);const payload={type,brep,positions:mesh.positions,normals,indices:mesh.indices,faceGroups:mesh.faceGroups||null,faceGroupsIndexed:mesh.faceGroupsIndexed||null,topologyEvolution,...details,elapsedMs:Math.round(performance.now()-started),...extra};const transfers=[mesh.positions.buffer,normals.buffer,mesh.indices.buffer];if(mesh.faceGroups?.buffer)transfers.push(mesh.faceGroups.buffer);if(mesh.faceGroupsIndexed?.buffer)transfers.push(mesh.faceGroupsIndexed.buffer);self.postMessage(payload,transfers);};
 try{
  kernel=await OcctKernel.init({wasm:WASM_URL});let shape;
  if(data.type==="interference-check"){
    const source=Array.isArray(data.parts)?data.parts.filter(part=>part?.brep&&part?.id):[];
    const pairCount=source.length*(source.length-1)/2;
    if(pairCount>3000)throw Error("برای جلوگیری از مصرف بیش از حد حافظه، بررسی دقیق به حداکثر ۳۰۰۰ جفت قطعه محدود شده است.");
    const results=[],pairDiagnostics=[];
    const volumeTolerance=Math.max(1e-9,Number(data.volumeToleranceMm3||.001));
    const distanceTolerance=Math.max(0,Number(data.distanceToleranceMm||.001));
    if(typeof kernel.distanceBetween!=="function")throw Error("نسخه OCCT فاقد سنجش فاصله دقیق بین دو B-rep است.");
    const boxCoordinate=(box,axis,side)=>{
      const cap=axis.toUpperCase(),camel=side+cap,range=box?.[axis];
      const index="xyz".indexOf(axis)+(side==="max"?3:0);
      const value=Array.isArray(box)?box[index]:
        box?.[side]?.[axis]??box?.[side+"Point"]?.[axis]??box?.[camel]??box?.[axis+(side==="min"?"Min":"Max")]??
        box?.[axis+(side==="min"?"min":"max")]??(Array.isArray(range)?range[side==="min"?0:1]:range?.[side]);
      return Number(value);
    };
    const placedShape=part=>{
      let shape=keep(kernel.fromBREP(String(part.brep)));
      const box=kernel.getBoundingBox(shape,true);
      const min={x:boxCoordinate(box,"x","min"),y:boxCoordinate(box,"y","min"),z:boxCoordinate(box,"z","min")};
      const max={x:boxCoordinate(box,"x","max"),y:boxCoordinate(box,"y","max"),z:boxCoordinate(box,"z","max")};
      const base={x:max.x-min.x,y:max.y-min.y,z:max.z-min.z};
      if(!Object.values({...min,...max,...base}).every(Number.isFinite)||Object.values(base).some(value=>value<=1e-8))throw Error("ابعاد B-rep برای اعمال موقعیت مونتاژ معتبر نیست: "+JSON.stringify(box));
      const desired={x:Number(part.width??base.x),y:Number(part.depth??base.y),z:Number(part.height??base.z)};
      const factors=[desired.x/base.x,desired.y/base.y,desired.z/base.z];
      if(factors.some(value=>!Number.isFinite(value)||value<=0))throw Error("مقیاس قطعه در مدل مهندسی معتبر نیست.");
      if(Math.max(...factors)-Math.min(...factors)>1e-4*Math.max(1,...factors))throw Error("تبدیل غیر یکنواخت برای B-rep دقیق پشتیبانی نمی‌شود؛ هندسه دقیق تغییر نکرد.");
      const factor=factors.reduce((sum,value)=>sum+value,0)/3;
      const center={x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:(min.z+max.z)/2};
      if(Math.abs(factor-1)>1e-8){
        if(typeof kernel.scale!=="function")throw Error("نسخه OCCT فاقد تبدیل مقیاس برای B-rep است.");
        shape=keep(kernel.scale(shape,center,factor));
      }
      const rotations=[["x",Number(part.rotationX||0)],["y",Number(part.rotationY||0)],["z",Number(part.rotationZ||0)]];
      for(const [axis,angle] of rotations){
        if(!Number.isFinite(angle))throw Error("زاویه چرخش قطعه معتبر نیست.");
        if(Math.abs(angle)>1e-10){
          const direction=axis==="x"?{x:1,y:0,z:0}:axis==="y"?{x:0,y:1,z:0}:{x:0,y:0,z:1};
          shape=keep(kernel.rotate(shape,{point:center,direction},angle));
        }
      }
      const target={x:Number(part.x??min.x)+desired.x/2,y:Number(part.y??min.y)+desired.y/2,z:Number(part.z??min.z)+desired.z/2};
      const delta={x:target.x-center.x,y:target.y-center.y,z:target.z-center.z};
      if(!Object.values(delta).every(Number.isFinite))throw Error("موقعیت قطعه در مونتاژ معتبر نیست.");
      if(Math.hypot(delta.x,delta.y,delta.z)>1e-9)shape=keep(kernel.translate(shape,delta.x,delta.y,delta.z));
      return shape;
    };
    for(let i=0;i<source.length;i++)for(let j=i+1;j<source.length;j++){
      try{
        const first=placedShape(source[i]),second=placedShape(source[j]);
        const common=keep(kernel.common(first,second));
        const overlapVolumeMm3=Math.max(0,Number(kernel.getVolume(common)||0));
        const volumeTopology=counts(common);
        const minimumDistanceMm=Number(kernel.distanceBetween(first,second));
        if(!Number.isFinite(minimumDistanceMm)||minimumDistanceMm<0)throw Error("فاصله کمینه OCCT برای این جفت مقدار معتبر برنگرداند.");
        let topology=volumeTopology;
        let contactDimension;
        if(overlapVolumeMm3>1e-9){
          contactDimension=overlapVolumeMm3<=volumeTolerance?"overlap-below-tolerance":undefined;
        }else if(minimumDistanceMm<=distanceTolerance){
          const firstFaces=kernel.getSubShapes(first,"face"),secondFaces=kernel.getSubShapes(second,"face");
          const contactCounts={solid:0,shell:0,face:0,wire:0,edge:0,vertex:0};
          let comparisons=0,complete=true;
          try{
            outer: for(const firstFace of firstFaces)for(const secondFace of secondFaces){
              if(++comparisons>10000){complete=false;break outer;}
              const faceDistance=Number(kernel.distanceBetween(firstFace,secondFace));
              if(!Number.isFinite(faceDistance)||faceDistance>distanceTolerance)continue;
              let intersection;
              try{
                intersection=kernel.common(firstFace,secondFace);
                const found=counts(intersection);
                for(const key of ["face","edge","vertex"])contactCounts[key]=Math.max(contactCounts[key],Number(found[key]||0));
              }finally{if(intersection!==undefined)try{kernel.release(intersection)}catch{}}
              if(contactCounts.face>0)break outer;
            }
          }finally{
            for(const face of [...firstFaces,...secondFaces])try{kernel.release(face)}catch{}
          }
          if(contactCounts.face===0&&contactCounts.edge===0&&contactCounts.vertex===0&&typeof kernel.section==="function"){
            let section;
            try{
              section=kernel.section(first,second);
              const sectionCounts=counts(section);
              contactCounts.edge=Number(sectionCounts.edge||0);
              contactCounts.vertex=Number(sectionCounts.vertex||0);
            }finally{if(section!==undefined)try{kernel.release(section)}catch{}}
          }
          topology=contactCounts;
          contactDimension=contactCounts.face>0?"face":contactCounts.edge>0?"edge":contactCounts.vertex>0?"vertex":complete?"proximity":"unresolved";
        }
        const volumeInterference=overlapVolumeMm3>volumeTolerance;
        const geometricContact=!volumeInterference&&(overlapVolumeMm3>1e-9||minimumDistanceMm<=distanceTolerance);
        const kind=volumeInterference?"volume-interference":geometricContact?"geometric-contact":"separated";
        const diagnostic={firstId:String(source[i].id),secondId:String(source[j].id),overlapVolumeMm3,minimumDistanceMm,distanceToleranceMm:distanceTolerance,topology,contactDimension,valid:kernel.isValid(common),kind};
        pairDiagnostics.push(diagnostic);
        if(kind!=="separated")results.push(diagnostic);
      }catch(error){
        const diagnostic={firstId:String(source[i].id),secondId:String(source[j].id),kind:"calculation-error",message:error instanceof Error?error.message:String(error)};
        pairDiagnostics.push(diagnostic);
        results.push(diagnostic);
      }
    }
    self.postMessage({type:"occt-interference-result",results,pairDiagnostics,checkedPairs:pairCount,volumeToleranceMm3:volumeTolerance,distanceToleranceMm:distanceTolerance});
    return;
  }
  if(data.type==="build-sketch-solid")shape=build(data.sketch,data.operation,data.depthMm,data.revolveAngleDeg);
  else if(data.type==="hole-solid"){
    const base=keep(kernel.fromBREP(data.brep)),axis=data.axis||"z",origin=v(data.origin),radius=Math.max(.01,Number(data.diameter)/2),depth=Math.max(.01,Number(data.depth));
    const makeCutter=(r,h)=>{let cutter=keep(kernel.makeCylinder(r,h));if(axis==="x")cutter=keep(kernel.rotate(cutter,{point:{x:0,y:0,z:0},direction:{x:0,y:1,z:0}},Math.PI/2));else if(axis==="y")cutter=keep(kernel.rotate(cutter,{point:{x:0,y:0,z:0},direction:{x:1,y:0,z:0}},-Math.PI/2));return keep(kernel.translate(cutter,origin.x,origin.y,origin.z));};
    const cutter=makeCutter(radius,depth);
    shape=withHistoryFallback(()=>kernel.cutWithHistory(base,cutter,faceHashes(base),2147483647),()=>kernel.cut(base,cutter),[base,cutter]);
    const cbDiameter=Number(data.counterboreDiameter||0),cbDepth=Number(data.counterboreDepth||0);
    if(cbDiameter>Number(data.diameter)&&cbDepth>0){const counterbore=makeCutter(cbDiameter/2,Math.min(cbDepth,depth));shape=withHistoryFallback(()=>kernel.cutWithHistory(shape,counterbore,faceHashes(shape),2147483647),()=>kernel.cut(shape,counterbore),[shape,counterbore]);}
  }
  else if(data.type==="loft-solid"){
   const ss=data.sections||[];if(ss.length<2)throw Error("Loft به دو مقطع یا بیشتر نیاز دارد.");
   const validated=ss.map((section,index)=>validateLoftSection(section,index));
   const referencePlane=validated[0].plane;
   if(validated.some(section=>section.plane!==referencePlane))throw Error("تمام مقاطع Loft باید روی صفحه‌های موازی و هم‌جهت یکسان تعریف شوند.");
   const direction=Math.sign(validated[1].offset-validated[0].offset);
   if(!direction||validated.some((section,index)=>index>0&&Math.sign(section.offset-validated[index-1].offset)!==direction))throw Error("آفست مقاطع Loft باید یکتا و به‌صورت یکنواخت صعودی یا نزولی باشد.");
   const loops=validated.map(section=>section.loops),loopCount=loops[0].length;
   if(loops.some(list=>list.length!==loopCount))throw Error("تعداد حلقه‌های بسته در تمام مقاطع Loft باید یکسان باشد.");
   const usesCorrespondence=loops.some(list=>list.some(entity=>String(entity.loftCorrespondenceId||"").trim()));
   if(loopCount>2&&!usesCorrespondence)throw Error("برای Loft با چند حفره، شناسه loftCorrespondenceId یکتا و ثابت برای حلقه‌ها در تمام مقاطع الزامی است.");
   if(usesCorrespondence){
    const referenceIds=loops[0].map(entity=>String(entity.loftCorrespondenceId||"").trim());
    if(referenceIds.some(id=>!id)||new Set(referenceIds).size!==referenceIds.length)throw Error("شناسه‌های تطبیق حلقه‌های Loft در مقطع اول باید یکتا و غیرخالی باشند.");
    for(let sectionIndex=1;sectionIndex<loops.length;sectionIndex++){
     const byId=new Map(loops[sectionIndex].map(entity=>[String(entity.loftCorrespondenceId||"").trim(),entity]));
     if(byId.size!==loopCount||Array.from(byId.keys()).some(id=>!id)||referenceIds.some(id=>!byId.has(id)))throw Error("شناسه‌های تطبیق حلقه‌ها باید در تمام مقاطع Loft یکسان و یکتا باشند.");
     const reordered=referenceIds.map(id=>byId.get(id));
     if(reordered[0]!==loops[sectionIndex][0])throw Error("شناسه پروفیل بیرونی Loft بین مقاطع تغییر کرده یا تطبیق آن مبهم است.");
     loops[sectionIndex]=reordered;
    }
   }
   for(let loopIndex=0;loopIndex<loopCount;loopIndex++){
    const reference=loops[0][loopIndex];
    for(let sectionIndex=1;sectionIndex<loops.length;sectionIndex++){
     const candidate=loops[sectionIndex][loopIndex];
     if(candidate.kind!==reference.kind||(candidate.kind==="polyline"&&candidate.points.length!==reference.points.length))throw Error("نوع یا تعداد نقاط پروفیل متناظر در مقاطع Loft یکسان نیست؛ تطبیق حلقه‌ها مبهم است.");
    }
   }
   const outer=loops.map((list,index)=>profile(list[0],validated[index].plane,validated[index].offset));
   shape=withHistoryFallback(()=>kernel.loftWithHistory(outer,true,Boolean(data.ruled),[],2147483647),()=>kernel.loft(outer,true,Boolean(data.ruled)),outer);
   for(let k=1;k<loopCount;k++){
    const inner=loops.map((list,index)=>profile(list[k],validated[index].plane,validated[index].offset));
    const voidSolid=keep(kernel.loft(inner,true,Boolean(data.ruled)));
    shape=withHistoryFallback(()=>kernel.cutWithHistory(shape,voidSolid,faceHashes(shape),2147483647),()=>kernel.cut(shape,voidSolid),[shape,voidSolid]);
   }
  }
  else if(data.type==="sweep-solid"){
    const p=data.profile;if(!p)throw Error("پروفیل Sweep انتخاب نشده.");
    const path=data.path||[];if(path.length<2)throw Error("مسیر Sweep حداقل دو نقطه لازم دارد.");
    if(Array.isArray(data.sectionProfile2D)&&data.sectionProfile2D.length>=3){
      const sectionProfile=data.sectionProfile2D,wires=[];
      const dot3=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
      const cross3=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
      const length3=a=>Math.hypot(a.x,a.y,a.z);
      const normalize3=a=>{const length=length3(a);if(length<=1e-8)throw Error("مسیر Sweep دارای مماس سه‌بعدی صفر است.");return {x:a.x/length,y:a.y/length,z:a.z/length};};
      const rotate3=(point,axis,angle)=>{
        const cosine=Math.cos(angle),sine=Math.sin(angle),axisDot=dot3(axis,point),cross=cross3(axis,point);
        return {x:point.x*cosine+cross.x*sine+axis.x*axisDot*(1-cosine),y:point.y*cosine+cross.y*sine+axis.y*axisDot*(1-cosine),z:point.z*cosine+cross.z*sine+axis.z*axisDot*(1-cosine)};
      };
      const pathPoints=path.map(point=>({x:Number(point.x),y:Number(point.y),z:Number(point.z)}));
      if(pathPoints.some(point=>![point.x,point.y,point.z].every(Number.isFinite)))throw Error("مسیر Sweep شامل مختصات غیرمعتبر است.");
      for(let i=1;i<pathPoints.length;i++)if(length3({x:pathPoints[i].x-pathPoints[i-1].x,y:pathPoints[i].y-pathPoints[i-1].y,z:pathPoints[i].z-pathPoints[i-1].z})<=1e-8)throw Error("مسیر Sweep دارای قطعهٔ با طول صفر است.");
      if(sectionProfile.some(point=>![Number(point.x),Number(point.y)].every(Number.isFinite)))throw Error("پروفیل مقطع Sweep شامل مختصات غیرمعتبر است.");
      const frameSign=Number(data.sectionFrameSign||1)<0?-1:1;
      let previousTangent=null,previousU=null;
      for(let i=0;i<pathPoints.length;i++){
        const previous=pathPoints[Math.max(0,i-1)],next=pathPoints[Math.min(pathPoints.length-1,i+1)];
        const tangent=normalize3({x:next.x-previous.x,y:next.y-previous.y,z:next.z-previous.z});
        let frameU;
        if(previousTangent&&previousU){
          const axis=cross3(previousTangent,tangent),sine=length3(axis),cosine=Math.max(-1,Math.min(1,dot3(previousTangent,tangent)));
          const transported=sine>1e-8?rotate3(previousU,{x:axis.x/sine,y:axis.y/sine,z:axis.z/sine},Math.atan2(sine,cosine)):previousU;
          const projection=dot3(transported,tangent);
          const projected={x:transported.x-tangent.x*projection,y:transported.y-tangent.y*projection,z:transported.z-tangent.z*projection};
          if(length3(projected)>1e-8)frameU=normalize3(projected);
        }
        if(!frameU){
          const reference=Math.abs(tangent.z)<0.9?{x:0,y:0,z:1}:{x:1,y:0,z:0};
          frameU=normalize3(cross3(reference,tangent));
        }
        const frameV0=normalize3(cross3(tangent,frameU));
        const frameV={x:frameV0.x*frameSign,y:frameV0.y*frameSign,z:frameV0.z*frameSign};
        const origin=pathPoints[i];
        const vertices=sectionProfile.map(point=>v({
          x:origin.x+frameU.x*Number(point.x)+frameV.x*Number(point.y),
          y:origin.y+frameU.y*Number(point.x)+frameV.y*Number(point.y),
          z:origin.z+frameU.z*Number(point.x)+frameV.z*Number(point.y)
        }));
        const edges=vertices.map((vertex,index)=>keep(kernel.makeLineEdge(vertex,vertices[(index+1)%vertices.length])));
        wires.push(keep(kernel.makeWire(edges)));
        previousTangent=tangent;previousU=frameU;
      }
      shape=keep(kernel.loft(wires,true,Boolean(data.ruled)));
    }else{
      const pw=profile(p,data.profilePlane||"XY",Number(data.profileOffsetMm||0)),es=[];
      for(let i=0;i<path.length-1;i++)es.push(keep(kernel.makeLineEdge(v(path[i]),v(path[i+1]))));
      const face=keep(kernel.makeFace(pw)),spine=keep(kernel.makeWire(es));
      shape=withHistoryFallback(()=>kernel.sweepWithHistory(face,spine,faceHashes(face),2147483647),()=>kernel.pipe(face,spine),[face,spine]);
    }
  }
  else if(data.type==="primitive-solid"){const p=data.parameters||{};shape=data.primitive==="cylinder"?keep(kernel.translate(keep(kernel.makeCylinder(Number(p.radius),Number(p.height))),Number(p.origin?.x||0),Number(p.origin?.y||0),Number(p.origin?.z||0))):keep(kernel.makeBox(Number(p.width),Number(p.depth),Number(p.height)));}
  else if(data.type==="import-step")shape=keep(kernel.importStep(data.text));
  else if(data.type==="import-brep"||data.type==="mesh-brep")shape=keep(kernel.fromBREP(data.text||data.brep));
  else if(data.type==="boolean-op"){const a=keep(kernel.fromBREP(data.firstBrep)),b=keep(kernel.fromBREP(data.secondBrep));shape=withHistoryFallback(()=>data.operation==="fuse"?kernel.fuseWithHistory(a,b,[...faceHashes(a),...faceHashes(b)],2147483647):data.operation==="common"?kernel.intersectWithHistory(a,b,[...faceHashes(a),...faceHashes(b)],2147483647):kernel.cutWithHistory(a,b,[...faceHashes(a),...faceHashes(b)],2147483647),()=>data.operation==="fuse"?kernel.fuse(a,b):data.operation==="common"?kernel.common(a,b):kernel.cut(a,b),[a,b]);}
  else if(data.type==="edge-modifier"){const s=keep(kernel.fromBREP(data.brep)),solids=kernel.isSolid(s)?[s]:kernel.getSubShapes(s,"solid");if(solids[0]!==s)handles.push(...solids);if(solids.length!==1)throw Error("یک حجم مستقل انتخاب کنید.");const es=kernel.getSubShapes(solids[0],"edge");handles.push(...es);const chosen=Array.isArray(data.edgeIndices)?data.edgeIndices.map(i=>es[Math.floor(Number(i))]).filter(Boolean):es;if(!chosen.length)throw Error("شماره یال انتخابی معتبر نیست.");shape=withHistoryFallback(()=>data.operation==="chamfer"?kernel.chamferWithHistory(solids[0],chosen,Number(data.value),faceHashes(solids[0]),2147483647):kernel.filletWithHistory(solids[0],chosen,Number(data.value),faceHashes(solids[0]),2147483647),()=>data.operation==="chamfer"?kernel.chamfer(solids[0],chosen,Number(data.value)):kernel.fillet(solids[0],chosen,Number(data.value)),[solids[0]]);}
  else if(data.type==="shell-solid"){const s=keep(kernel.fromBREP(data.brep)),solids=kernel.isSolid(s)?[s]:kernel.getSubShapes(s,"solid");if(solids[0]!==s)handles.push(...solids);if(solids.length!==1)throw Error("Shell به یک حجم مستقل نیاز دارد.");const fs=kernel.getSubShapes(solids[0],"face");handles.push(...fs);const i=Math.floor(Number(data.faceIndex));if(i<0||i>=fs.length)throw Error("شماره سطح نامعتبر است.");shape=withHistoryFallback(()=>kernel.shellWithHistory(solids[0],[fs[i]],Number(data.thickness),1e-6,faceHashes(solids[0]),2147483647,JoinType.Arc),()=>kernel.shell(solids[0],[fs[i]],Number(data.thickness),1e-6,JoinType.Arc),[solids[0]]);}
  else if(data.type==="pattern-solid"){const s=keep(kernel.fromBREP(data.brep)),n=Math.floor(Number(data.count)),axis=data.axis==="x"?{x:1,y:0,z:0}:data.axis==="y"?{x:0,y:1,z:0}:{x:0,y:0,z:1};if(n<2||n>500)throw Error("تعداد نمونه باید بین ۲ تا ۵۰۰ باشد.");shape=keep(data.operation==="circular"?kernel.circularPattern(s,v(data.center),axis,Math.max(1,Math.min(360,Number(data.angleDeg||360)))*Math.PI/180,n):kernel.linearPattern(s,axis,Number(data.spacing),n));}
  else if(data.type==="offset-solid"){const s=keep(kernel.fromBREP(data.brep)),d=Number(data.distance);if(!Number.isFinite(d)||!d)throw Error("Offset باید غیرصفر باشد.");shape=withHistoryFallback(()=>kernel.offsetWithHistory(s,d,Number(data.tolerance||.001),faceHashes(s),2147483647,JoinType.Arc),()=>kernel.offset(s,d,Number(data.tolerance||.001),JoinType.Arc),[s]);}
  else if(data.type==="transform-solid"){const s=keep(kernel.fromBREP(data.brep)),p=data.parameters||{};if(data.operation==="translate")shape=withHistoryFallback(()=>kernel.translateWithHistory(s,Number(p.x||0),Number(p.y||0),Number(p.z||0),faceHashes(s),2147483647),()=>kernel.translate(s,Number(p.x||0),Number(p.y||0),Number(p.z||0)),[s]);else if(data.operation==="rotate")shape=withHistoryFallback(()=>kernel.rotateWithHistory(s,{point:v(p.origin),direction:v(p.axis||{x:0,y:0,z:1})},Number(p.angleDeg||0)*Math.PI/180,faceHashes(s),2147483647),()=>kernel.rotate(s,{point:v(p.origin),direction:v(p.axis||{x:0,y:0,z:1})},Number(p.angleDeg||0)*Math.PI/180),[s]);else if(data.operation==="mirror")shape=withHistoryFallback(()=>kernel.mirrorWithHistory(s,v(p.point),v(p.normal||{x:1,y:0,z:0}),faceHashes(s),2147483647),()=>kernel.mirror(s,v(p.point),v(p.normal||{x:1,y:0,z:0})),[s]);else if(data.operation==="scale")shape=withHistoryFallback(()=>kernel.scaleWithHistory(s,v(p.center),Number(p.factor||1),faceHashes(s),2147483647),()=>kernel.scale(s,v(p.center),Number(p.factor||1)),[s]);else throw Error("نوع تبدیل پشتیبانی نمی‌شود.");}
  else if(data.type==="import-xcaf-step"){const doc=kernel.importXCAFFromSTEP(String(data.text||""));const parts=[];const transfers=[];const identity=[1,0,0,0,0,1,0,0,0,0,1,0];const multiply=(a,b)=>{const out=new Array(12).fill(0);for(let r=0;r<3;r++){for(let c=0;c<3;c++)out[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c];out[r*4+3]=a[r*4+3]+a[r*4]*b[3]+a[r*4+1]*b[7]+a[r*4+2]*b[11];}return out;};const visit=(label,matrix,path,stack=[])=>{const labelInfo=doc.getLabelInfo(label);if(stack.includes(labelInfo.labelId))return;const nextStack=[...stack,labelInfo.labelId];if(labelInfo.isComponent){const referred=doc.getReferredLabel(label);if(referred!==null){const local=doc.getLocation(label);visit(referred,multiply(matrix,local),[...path,labelInfo.name||"Component"],nextStack);}return;}if(labelInfo.isAssembly){for(const child of doc.getChildren(label))visit(child,matrix,[...path,labelInfo.name||"Assembly"],nextStack);return;}if(labelInfo.shapeHandle!==null){const source=keep(labelInfo.shapeHandle),placed=keep(kernel.located(source,matrix)),details=info(placed),options={linearDeflection:Number(data.linearDeflection||.1),angularDeflection:Number(data.angularDeflection||.35)};let mesh;try{if(typeof kernel.meshShape==="function")mesh=kernel.meshShape(placed,options);}catch{}if(!mesh?.positions||mesh.positions.length<9||!mesh?.indices||mesh.indices.length<3)mesh=kernel.tessellate(placed,options);if(!mesh?.positions||mesh.positions.length<9||!mesh?.indices||mesh.indices.length<3)throw Error("مش قطعه واردشده از STEP ناقص است.");const normals=mesh.normals&&mesh.normals.length===mesh.positions.length?mesh.normals:calculateVertexNormals(mesh.positions,mesh.indices);const part={name:labelInfo.name||("STEP Part "+(parts.length+1)),assemblyPath:path,color:labelInfo.hasColor?labelInfo.color:null,brep:kernel.toBREP(placed),positions:mesh.positions,normals,indices:mesh.indices,faceGroups:mesh.faceGroups||null,faceGroupsIndexed:mesh.faceGroupsIndexed||null,...details};parts.push(part);transfers.push(mesh.positions.buffer,normals.buffer,mesh.indices.buffer);if(mesh.faceGroups?.buffer)transfers.push(mesh.faceGroups.buffer);if(mesh.faceGroupsIndexed?.buffer)transfers.push(mesh.faceGroupsIndexed.buffer);}};try{for(const root of doc.getRoots())visit(root,identity,[]);self.postMessage({type:"occt-xcaf-import-result",parts},transfers);}finally{doc.close();}return;}
  else if(data.type==="export-assembly-step"||data.type==="export-glb"){
   const source=Array.isArray(data.parts)?data.parts.filter(part=>part?.brep):[];
   if(!source.length)throw Error("برای خروجی مونتاژ حداقل یک قطعه لازم است.");
   const boxCoordinate=(box,axis,side)=>{
    const cap=axis.toUpperCase(),camel=side+cap,range=box?.[axis],index="xyz".indexOf(axis)+(side==="max"?3:0);
    const value=Array.isArray(box)?box[index]:box?.[side]?.[axis]??box?.[side+"Point"]?.[axis]??box?.[camel]??box?.[axis+(side==="min"?"Min":"Max")]??box?.[axis+(side==="min"?"min":"max")]??(Array.isArray(range)?range[side==="min"?0:1]:range?.[side]);
    return Number(value);
   };
   const shapes=source.map(part=>{
    let placed=keep(kernel.fromBREP(String(part.brep)));
    const box=kernel.getBoundingBox(placed,true);
    const min={x:boxCoordinate(box,"x","min"),y:boxCoordinate(box,"y","min"),z:boxCoordinate(box,"z","min")};
    const max={x:boxCoordinate(box,"x","max"),y:boxCoordinate(box,"y","max"),z:boxCoordinate(box,"z","max")};
    const base={x:max.x-min.x,y:max.y-min.y,z:max.z-min.z};
    if(!Object.values({...min,...max,...base}).every(Number.isFinite)||Object.values(base).some(value=>value<=1e-8))throw Error("ابعاد B-rep قطعه برای خروجی مونتاژ معتبر نیست: "+String(part.name||part.id||""));
    const desired={x:Number(part.width??base.x),y:Number(part.depth??base.y),z:Number(part.height??base.z)};
    const factors=[desired.x/base.x,desired.y/base.y,desired.z/base.z];
    if(factors.some(value=>!Number.isFinite(value)||value<=0)||Math.max(...factors)-Math.min(...factors)>1e-4*Math.max(1,...factors))throw Error("تغییر مقیاس غیر یکنواخت B-rep برای خروجی مونتاژ مجاز نیست.");
    const factor=factors.reduce((sum,value)=>sum+value,0)/3,center={x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:(min.z+max.z)/2};
    if(Math.abs(factor-1)>1e-8)placed=keep(kernel.scale(placed,center,factor));
    for(const [axis,angle] of [["x",Number(part.rotationX||0)],["y",Number(part.rotationY||0)],["z",Number(part.rotationZ||0)]]){
     if(!Number.isFinite(angle))throw Error("زاویه چرخش قطعه برای خروجی مونتاژ معتبر نیست.");
     if(Math.abs(angle)>1e-10){const direction=axis==="x"?{x:1,y:0,z:0}:axis==="y"?{x:0,y:1,z:0}:{x:0,y:0,z:1};placed=keep(kernel.rotate(placed,{point:center,direction},angle));}
    }
    const target={x:Number(part.x??min.x)+desired.x/2,y:Number(part.y??min.y)+desired.y/2,z:Number(part.z??min.z)+desired.z/2};
    const delta={x:target.x-center.x,y:target.y-center.y,z:target.z-center.z};
    if(!Object.values(delta).every(Number.isFinite))throw Error("موقعیت قطعه برای خروجی مونتاژ معتبر نیست.");
    if(Math.hypot(delta.x,delta.y,delta.z)>1e-9)placed=keep(kernel.translate(placed,delta.x,delta.y,delta.z));
    return placed;
   });
   const compound=keep(kernel.makeCompound(shapes)),doc=kernel.createXCAFDocument();
   try{
    doc.setLengthUnit("mm");
    const root=doc.addShape(compound,{name:String(data.name||"IlianaLift Assembly"),assembly:true}),children=doc.getChildren(root);
    for(let i=0;i<children.length;i++){
     const part=source[i];
     if(part){
      doc.setName(children[i],String(part.name||("Part "+(i+1))));
      const hex=String(part.color||""),color=/^#[0-9a-f]{6}$/i.test(hex)?[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255]:[0.68,0.72,0.78];
      doc.setColor(children[i],color);
     }
    }
    if(data.type==="export-assembly-step"){const step=doc.exportSTEP({unit:"mm",schema:"AP242"});self.postMessage({type:"occt-assembly-step-result",step});}
    else{const bytes=doc.exportGLTF({unit:"mm",linearDeflection:Number(data.linearDeflection||.1),angularDeflection:Number(data.angularDeflection||.5),nodeNameFormat:"instanceOrProduct",meshNameFormat:"product"});self.postMessage({type:"occt-glb-result",bytes},[bytes.buffer]);}
   }finally{doc.close();}
   return;
  }
  else if(data.type==="render-drawing"){const breps=Array.isArray(data.breps)?data.breps:[];if(!breps.length)throw Error("برای ترسیم HLR حداقل یک B-rep لازم است.");const shapes=breps.map(b=>keep(kernel.fromBREP(String(b))));const drawing=shapes.length===1?shapes[0]:keep(kernel.makeCompound(shapes));const svg=renderMultiviewSVG(kernel,drawing,{width:Number(data.width||420),height:Number(data.height||300),showHidden:true,showDimensions:true,showGnomon:true});self.postMessage({type:"occt-drawing-result",svg});return;}
  else {const s=keep(kernel.fromBREP(data.brep));const details=info(s);if(data.type==="inspect-brep"){self.postMessage({type:"occt-inspect-result",...details});return;}if(data.type==="export-step"){if(!details.valid)throw Error("B-rep نامعتبر است.");self.postMessage({type:"occt-step-result",step:kernel.exportStep(s,{unit:"mm",schema:"AP242"}),...details});return;}if(data.type==="export-brep"){if(!details.valid)throw Error("B-rep نامعتبر است.");self.postMessage({type:"occt-brep-result",brep:kernel.toBREP(s),...details});return;}if(data.type==="export-stl"){const bytes=kernel.exportStl(s,Number(data.deflection||.1),false);self.postMessage({type:"occt-stl-result",bytes},[bytes.buffer]);return;}shape=s;}
  const result=data.type==="import-step"||data.type==="import-brep"||data.type==="mesh-brep"?"occt-import-result":data.type==="boolean-op"?"occt-boolean-result":data.type==="hole-solid"||data.type==="edge-modifier"||data.type==="shell-solid"||data.type==="offset-solid"?"occt-modifier-result":data.type==="pattern-solid"?"occt-pattern-result":data.type==="loft-solid"?"occt-loft-result":data.type==="sweep-solid"?"occt-sweep-result":data.type==="primitive-solid"?"occt-primitive-result":data.type==="transform-solid"?"occt-transform-result":"occt-solid-result";
  finish(shape,result,{operation:data.operation||data.type,sourceFormat:data.type==="import-step"?"STEP":data.type==="import-brep"?"BREP":undefined});
 }catch(error){self.postMessage({type:"occt-solid-error",message:error instanceof Error?error.message:String(error),elapsedMs:Math.round(performance.now()-started)});}
 finally{for(const h of handles.reverse())try{kernel?.release(h)}catch{}try{kernel?.releaseAll()}catch{}try{kernel?.[Symbol.dispose]?.()}catch{}}
});
