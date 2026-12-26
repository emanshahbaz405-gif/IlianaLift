import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import type { EngineeringPart } from "./engineeringProjectModel";
import { createRationalBSplineEvaluator, measureAdaptiveCurveLength, sampleArcCurve, sampleRationalBSpline } from "./sketchCurves";

export type CadPoint = { x: number; y: number };
export type CadGeometryDefinition = {
  kind: "extrude" | "revolve";
  plane: "XY" | "XZ" | "YZ";
  profile: CadPoint[];
  depthMm?: number;
  segments?: number;
  sourceSketchId?: string;
  profileLoops?: CadPoint[][];
  revolveAngleDeg?: number;
  revolveAxis?: { point: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number } };
};
export type CadDimension = { id: string; entityId: string; secondEntityId?: string; kind: "length" | "radius" | "diameter" | "distance" | "horizontal-distance" | "vertical-distance" | "angle"; value: number; driving: boolean; segmentIndex?: number; secondSegmentIndex?: number; pointIndex?: number; secondPointIndex?: number };
export type CadJoint = {
  id: string;
  kind: "fixed" | "revolute" | "slider" | "distance" | "cylindrical" | "screw" | "gear" | "belt" | "planar" | "ball";
  parentPartId: string;
  childPartId: string;
  offset: { x: number; y: number; z: number };
  childOffset?: { x: number; y: number; z: number };
  axis: "x" | "y" | "z";
  value?: number;
  secondaryValue?: number;
  tertiaryValue?: number;
  ratio?: number;
  pitchMm?: number;
  rotationOffset?: { x: number; y: number; z: number };
  motionDriven?: boolean;
  linearToleranceMm?: number;
  angularToleranceDeg?: number;
};
export type CadSolveStatus = {
  state: "under-constrained" | "fully-constrained" | "over-constrained" | "inconsistent";
  converged: boolean;
  degreesOfFreedom: number;
  equationCount: number;
  jacobianRank: number;
  residual: number;
  iterations: number;
  message: string;
  redundantEquations?: number;
  singularity?: "regular" | "near-singular" | "singular" | "not-applicable";
  conditionRatio?: number;
  linearSolver?: "householder-qr-pivoted";
  rankMethod?: "one-sided-jacobi-svd";
  constraintDiagnostics?: Array<{ constraintId: string; kind: string; state: "satisfied" | "violated" | "invalid" | "redundant"; residual: number; equationCount: number; message: string }>;
  dimensionDiagnostics?: Array<{ dimensionId: string; state: "satisfied" | "violated" | "invalid" | "redundant"; residual: number; message: string }>;
};
export type CadKernelSketch = {
  id: string; name: string; plane: "XY" | "XZ" | "YZ"; offsetMm?: number;
  entities: Array<{ id: string; kind: "polyline" | "circle" | "ellipse" | "arc" | "spline"; points: CadPoint[]; radius?: number; minorRadius?: number; startAngleRad?: number; endAngleRad?: number; degree?: number; weights?: number[]; knots?: number[]; dimensionMm?: number; closed?: boolean }>;
  constraints: Array<{ id: string; kind: string; entityIds: string[]; value?: number; segmentIndex?: number; secondSegmentIndex?: number; pointIndex?: number; secondPointIndex?: number; reference?: { points: CadPoint[]; radius?: number; minorRadius?: number; startAngleRad?: number; endAngleRad?: number } }>;
  dimensions?: CadDimension[];
  solverStatus?: CadSolveStatus;
};
type Variable = { entityId: string; pointIndex: number; axis: "x" | "y" | "radius" | "minorRadius" | "startAngle" | "endAngle" };
type SketchEntity = CadKernelSketch["entities"][number];

const cloneSketch = <T extends CadKernelSketch>(sketch: T): T => ({
  ...sketch,
  entities: sketch.entities.map(e => ({ ...e, points: e.points.map(p => ({ ...p })), weights: e.weights ? [...e.weights] : undefined, knots: e.knots ? [...e.knots] : undefined })),
  constraints: sketch.constraints.map(c => ({ ...c, entityIds: [...c.entityIds], reference: c.reference ? { ...c.reference, points: c.reference.points.map(p => ({ ...p })) } : undefined })),
  dimensions: (sketch.dimensions || []).map(d => ({ ...d })),
});
const distance = (a: CadPoint, b: CadPoint) => Math.hypot(b.x-a.x,b.y-a.y);
const sampledLength = (entity:SketchEntity):number => {
  if(entity.kind==="arc")return Math.abs((entity.endAngleRad??Math.PI)-(entity.startAngleRad||0))*Math.max(0,entity.radius||0);
  if(entity.kind==="circle")return 2*Math.PI*Math.max(0,entity.radius||0);
  if(entity.kind==="ellipse"){
    const a=Math.max(0,entity.radius||0),b=Math.max(0,entity.minorRadius||a);
    // Ramanujan's second approximation is stable for circles and highly eccentric ellipses.
    return Math.PI*(3*(a+b)-Math.sqrt(Math.max(0,(3*a+b)*(a+3*b))));
  }
  if(entity.kind==="polyline"){
    const points=entity.points;
    let length=points.slice(1).reduce((sum,point,index)=>sum+distance(points[index],point),0);
    if(entity.closed&&points.length>2)length+=distance(points[points.length-1],points[0]);
    return length;
  }
  if(entity.kind==="spline"){
    if(entity.points.length<2)return 0;
    const rational=createRationalBSplineEvaluator(entity as import("./sketchCurves").SketchCurveDefinition);
    const evaluate=rational?.evaluate??((parameter:number):CadPoint=>{
      const points=entity.points;
      const scaled=Math.max(0,Math.min(1,parameter))*(points.length-1);
      const index=Math.min(points.length-2,Math.floor(scaled));
      const t=scaled-index,t2=t*t,t3=t2*t;
      const at=(i:number)=>points[Math.max(0,Math.min(points.length-1,i))];
      const p0=at(index-1),p1=at(index),p2=at(index+1),p3=at(index+2);
      return {
        x:0.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),
        y:0.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3),
      };
    });
    const breakpoints=rational?.breakpoints??Array.from({length:entity.points.length-2},(_,index)=>(index+1)/(entity.points.length-1));
    return measureAdaptiveCurveLength(evaluate,breakpoints).length;
  }
  return 0;
};
function sketchEntityMidpoint(entity: SketchEntity, segmentIndex?: number): CadPoint | null {
  if ((entity.kind === "arc" || entity.kind === "spline") && segmentIndex === undefined) {
    const points = sampleSketchEntity(entity, 128);
    return points.length ? points[Math.floor((points.length - 1) / 2)] : null;
  }
  const segment = segmentAt(entity, segmentIndex);
  return segment ? { x: (segment[0].x + segment[1].x) / 2, y: (segment[0].y + segment[1].y) / 2 } : null;
}
function sketchEntityLength(entity: SketchEntity, segmentIndex?: number): number | null {
  if ((entity.kind === "arc" || entity.kind === "spline") && segmentIndex === undefined) return sampledLength(entity);
  const segment = segmentAt(entity, segmentIndex);
  return segment ? distance(segment[0], segment[1]) : null;
}
const clampIndex = (index: number, length: number) => Math.max(0, Math.min(Math.max(0,length-1), Math.floor(index)));
function pointAt(entity: SketchEntity, index?: number): CadPoint | undefined {
  if (!entity.points.length) return undefined;
  return entity.points[clampIndex(index ?? 0,entity.points.length)];
}
function constraintPointAt(entity:SketchEntity,index?:number):CadPoint|undefined {
  if(entity.kind==="arc"){
    const points=sampleSketchEntity(entity,128);
    if(!points.length)return undefined;
    if(index===undefined||index===0)return points[0];
    if(index===1)return points[points.length-1];
  }
  if(entity.kind==="spline"){
    const points=sampleSketchEntity(entity,128);
    if(!points.length)return undefined;
    if(index===undefined||index===0)return points[0];
    if(index===entity.points.length-1)return points[points.length-1];
  }
  return pointAt(entity,index);
}
function directionSegmentAt(entity:SketchEntity,index?:number):[CadPoint,CadPoint]|null {
  if(entity.kind==="arc"||entity.kind==="spline"){
    const sampled=sampleSketchEntity(entity,128);
    if(sampled.length<2)return null;
    const i=index===undefined?0:clampIndex(index,sampled.length-1);
    return [sampled[i],sampled[i+1]];
  }
  return segmentAt(entity,index);
}
function segmentAt(entity: SketchEntity, index?: number): [CadPoint,CadPoint] | null {
  if (entity.kind === "polyline") {
    if (entity.points.length < 2) return null;
    if (index !== undefined) { const i=clampIndex(index,entity.points.length); return [entity.points[i],entity.points[(i+1)%entity.points.length]]; }
    return entity.closed ? [entity.points[entity.points.length-1],entity.points[0]] : [entity.points[0],entity.points[entity.points.length-1]];
  }
  if (entity.kind === "arc" || entity.kind === "spline") {
    const sampled=sampleSketchEntity(entity,128); if(sampled.length<2)return null;
    if(index!==undefined){const i=clampIndex(index,sampled.length-1);return [sampled[i],sampled[i+1]];}
    return [sampled[0],sampled[sampled.length-1]];
  }
  return null;
}
const wrapAngle=(value:number)=>{while(value>Math.PI)value-=Math.PI*2;while(value< -Math.PI)value+=Math.PI*2;return value;};
const angleOnArc=(entity:SketchEntity,angle:number)=>{if(entity.kind!=="arc")return true;const start=entity.startAngleRad||0,sweep=(entity.endAngleRad??Math.PI)-start;if(Math.abs(sweep)>=Math.PI*2-1e-8)return true;const positive=(value:number)=>((value%(Math.PI*2))+Math.PI*2)%(Math.PI*2);const delta=sweep>=0?positive(angle-start):positive(start-angle);return delta<=Math.abs(sweep)+1e-6;};
type SketchSegment = { start: CadPoint; end: CadPoint };
function sketchSegments(entity: SketchEntity, sampleCount = 64, selectedIndex?: number): SketchSegment[] {
  const points = sampleSketchEntity(entity, sampleCount);
  if (points.length < 2) return [];
  const segments: SketchSegment[] = [];
  for (let index = 0; index + 1 < points.length; index++) segments.push({ start: points[index], end: points[index + 1] });
  if (entity.kind === "circle" || entity.kind === "ellipse" || (entity.kind === "polyline" && entity.closed)) {
    segments.push({ start: points[points.length - 1], end: points[0] });
  }
  const usable = segments.filter(segment => distance(segment.start, segment.end) > 1e-10);
  if (selectedIndex === undefined) return usable;
  const index = clampIndex(selectedIndex, usable.length);
  return usable[index] ? [usable[index]] : [];
}
function closestPointOnSegment(point: CadPoint, segment: SketchSegment): CadPoint {
  const dx = segment.end.x - segment.start.x, dy = segment.end.y - segment.start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared > 1e-20
    ? Math.max(0, Math.min(1, ((point.x - segment.start.x) * dx + (point.y - segment.start.y) * dy) / lengthSquared))
    : 0;
  return { x: segment.start.x + t * dx, y: segment.start.y + t * dy };
}
function segmentIntersection(a: CadPoint, b: CadPoint, c: CadPoint, d: CadPoint): CadPoint | null {
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y;
  const denominator = rx * sy - ry * sx;
  if (Math.abs(denominator) < 1e-12) return null;
  const qx = c.x - a.x, qy = c.y - a.y;
  const t = (qx * sy - qy * sx) / denominator;
  const u = (qx * ry - qy * rx) / denominator;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return { x: a.x + Math.max(0, Math.min(1, t)) * rx, y: a.y + Math.max(0, Math.min(1, t)) * ry };
}
function distanceToSketchCurve(curve:SketchEntity,point:CadPoint):number|null {
  if(curve.kind==="circle"||curve.kind==="arc"){
    const center=curve.points[0]||{x:0,y:0},dx=point.x-center.x,dy=point.y-center.y;
    const angle=Math.atan2(dy,dx);
    if(curve.kind==="arc"&&!angleOnArc(curve,angle))return Math.min(
      distance(point,{x:center.x+Math.cos(curve.startAngleRad||0)*(curve.radius||0),y:center.y+Math.sin(curve.startAngleRad||0)*(curve.radius||0)}),
      distance(point,{x:center.x+Math.cos(curve.endAngleRad??Math.PI)*(curve.radius||0),y:center.y+Math.sin(curve.endAngleRad??Math.PI)*(curve.radius||0)})
    );
    return Math.abs(Math.hypot(dx,dy)-(curve.radius||0));
  }
  const segments=sketchSegments(curve,512);
  if(!segments.length)return null;
  return Math.min(...segments.map(segment=>distance(point,closestPointOnSegment(point,segment))));
}

function arcAnglePenalty(curve:SketchEntity,angle:number):number {
  if(curve.kind!=="arc"||angleOnArc(curve,angle))return 0;
  const start=curve.startAngleRad||0,end=curve.endAngleRad??Math.PI;
  return Math.min(Math.abs(wrapAngle(angle-start)),Math.abs(wrapAngle(angle-end)))*Math.max(0,curve.radius||0);
}
function exactLineCircleTangency(line:SketchEntity,circle:SketchEntity,lineSegmentIndex?:number):number[]|null {
  if(line.kind!=="polyline"||(circle.kind!=="circle"&&circle.kind!=="arc"))return null;
  const segment=segmentAt(line,lineSegmentIndex);
  if(!segment)return null;
  const [a,b]=segment,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(length<1e-10)return [1e3];
  const center=circle.points[0]||{x:0,y:0},lengthSquared=length*length;
  const parameter=((center.x-a.x)*dx+(center.y-a.y)*dy)/lengthSquared;
  const projected={x:a.x+parameter*dx,y:a.y+parameter*dy};
  const signedDistance=Math.abs(dx*(center.y-a.y)-dy*(center.x-a.x))/length-(circle.radius||0);
  const outside=Math.max(0,-parameter,parameter-1)*length;
  const contactAngle=Math.atan2(projected.y-center.y,projected.x-center.x);
  return [signedDistance,outside,arcAnglePenalty(circle,contactAngle)];
}
function exactCircleCircleTangency(first:SketchEntity,second:SketchEntity):number[]|null {
  if(!["circle","arc"].includes(first.kind)||!["circle","arc"].includes(second.kind))return null;
  const a=first.points[0]||{x:0,y:0},b=second.points[0]||{x:0,y:0};
  const dx=b.x-a.x,dy=b.y-a.y,centerDistance=Math.hypot(dx,dy);
  if(centerDistance<1e-10)return [1e3];
  const firstRadius=Math.max(0,first.radius||0),secondRadius=Math.max(0,second.radius||0);
  const external=firstRadius+secondRadius,internal=Math.abs(firstRadius-secondRadius);
  const target=Math.abs(centerDistance-external)<=Math.abs(centerDistance-internal)?external:internal;
  const direction=Math.atan2(dy,dx);
  const anglePenalty=target===external
    ?arcAnglePenalty(first,direction)+arcAnglePenalty(second,wrapAngle(direction+Math.PI))
    :arcAnglePenalty(first,firstRadius>=secondRadius?direction:wrapAngle(direction+Math.PI))+arcAnglePenalty(second,firstRadius>=secondRadius?direction:wrapAngle(direction+Math.PI));
  return [centerDistance-target,anglePenalty];
}

function closestCurveContact(first: SketchEntity, second: SketchEntity, firstSegmentIndex?: number, secondSegmentIndex?: number): { gap: number; tangentCross: number } | null {
  const firstSegments = sketchSegments(first, 64, firstSegmentIndex), secondSegments = sketchSegments(second, 64, secondSegmentIndex);
  let best: { gap: number; tangentCross: number } | null = null;
  for (const a of firstSegments) for (const b of secondSegments) {
    const dxA = a.end.x - a.start.x, dyA = a.end.y - a.start.y;
    const dxB = b.end.x - b.start.x, dyB = b.end.y - b.start.y;
    const lenA = Math.hypot(dxA, dyA), lenB = Math.hypot(dxB, dyB);
    if (lenA < 1e-10 || lenB < 1e-10) continue;
    const intersection = segmentIntersection(a.start, a.end, b.start, b.end);
    let gap: number;
    if (intersection) {
      gap = 0;
    } else {
      const candidates = [
        [a.start, closestPointOnSegment(a.start, b)],
        [a.end, closestPointOnSegment(a.end, b)],
        [closestPointOnSegment(b.start, a), b.start],
        [closestPointOnSegment(b.end, a), b.end],
      ] as Array<[CadPoint, CadPoint]>;
      gap = Math.min(...candidates.map(([left, right]) => distance(left, right)));
    }
    const tangentCross = (dxA * dyB - dyA * dxB) / (lenA * lenB);
    if (!best || gap < best.gap) best = { gap, tangentCross };
  }
  return best;
}

function constraintResiduals(sketch: CadKernelSketch): number[] {
  const byId = new Map(sketch.entities.map(entity => [entity.id, entity]));
  const values: number[] = [];
  const invalid=()=>values.push(1e3);
  for (const constraint of sketch.constraints) {
    const first=byId.get(constraint.entityIds[0]);
    const second=byId.get(constraint.entityIds[1]);
    if(!first){invalid();continue;}
    const p1=pointAt(first,constraint.pointIndex ?? (constraint.kind==="coincident" ? first.points.length-1 : 0));
    const p2=second?pointAt(second,constraint.secondPointIndex ?? 0):undefined;
    const s1=segmentAt(first,constraint.segmentIndex);
    const d1=directionSegmentAt(first,constraint.segmentIndex);
    const d2=second?directionSegmentAt(second,constraint.secondSegmentIndex):null;
    switch(constraint.kind){
      case "horizontal": values.push(d1?d1[1].y-d1[0].y:1e3);break;
      case "vertical": values.push(d1?d1[1].x-d1[0].x:1e3);break;
      case "coincident":
      case "point-coincident":{
        const a=constraintPointAt(first,constraint.pointIndex??(first.points.length-1)),b=second?constraintPointAt(second,constraint.secondPointIndex):undefined;
        if(a&&b)values.push(a.x-b.x,a.y-b.y);else invalid();break;
      }
      case "concentric":
        if(second&&["circle","ellipse","arc"].includes(first.kind)&&["circle","ellipse","arc"].includes(second.kind)&&p1&&p2)values.push(p1.x-p2.x,p1.y-p2.y);else invalid();break;
      case "parallel":
        if(d1&&d2){const a=d1[1].x-d1[0].x,b=d1[1].y-d1[0].y,c=d2[1].x-d2[0].x,d=d2[1].y-d2[0].y;values.push((a*d-b*c)/Math.max(1e-9,distance(d1[0],d1[1])*distance(d2[0],d2[1])));}else invalid();break;
      case "perpendicular":
        if(d1&&d2){const a=d1[1].x-d1[0].x,b=d1[1].y-d1[0].y,c=d2[1].x-d2[0].x,d=d2[1].y-d2[0].y;values.push((a*c+b*d)/Math.max(1e-9,distance(d1[0],d1[1])*distance(d2[0],d2[1])));}else invalid();break;
      case "equal":{
        const firstLength=sketchEntityLength(first,constraint.segmentIndex);
        const secondLength=second?sketchEntityLength(second,constraint.secondSegmentIndex):null;
        if(firstLength!==null&&secondLength!==null)values.push(firstLength-secondLength);
        else if(second&&["circle","ellipse","arc"].includes(first.kind)&&["circle","ellipse","arc"].includes(second.kind))values.push((first.radius||0)-(second.radius||0));
        else invalid();break;
      }
      case "equal-radius":
        if(second&&["circle","ellipse","arc"].includes(first.kind)&&["circle","ellipse","arc"].includes(second.kind))values.push((first.radius||0)-(second.radius||0));else invalid();break;
      case "tangent":{
        if(!second){invalid();break;}
        const exactLineCircle=exactLineCircleTangency(first,second,constraint.segmentIndex)||exactLineCircleTangency(second,first,constraint.secondSegmentIndex);
        const exactCircleCircle=exactCircleCircleTangency(first,second);
        if(exactLineCircle)values.push(...exactLineCircle);
        else if(exactCircleCircle)values.push(...exactCircleCircle);
        else {
          const contact=closestCurveContact(first,second,constraint.segmentIndex,constraint.secondSegmentIndex);
          if(contact)values.push(contact.gap,contact.tangentCross);
          else invalid();
        }
        break;
      }
      case "horizontal-distance": values.push(s1?(s1[1].x-s1[0].x)-(constraint.value||0):1e3);break;
      case "vertical-distance": values.push(s1?(s1[1].y-s1[0].y)-(constraint.value||0):1e3);break;
      case "angle":
        if(d1&&d2)values.push(wrapAngle(Math.atan2(d2[1].y-d2[0].y,d2[1].x-d2[0].x)-Math.atan2(d1[1].y-d1[0].y,d1[1].x-d1[0].x)-(constraint.value??90)*Math.PI/180));else invalid();break;
      case "midpoint":{
        const midpoint=sketchEntityMidpoint(first,constraint.segmentIndex);
        const target=second?constraintPointAt(second,constraint.secondPointIndex):undefined;
        if(midpoint&&target)values.push(midpoint.x-target.x,midpoint.y-target.y);else invalid();break;
      }
      case "point-on-curve":{
        const target=second?constraintPointAt(second,constraint.secondPointIndex):undefined;
        const gap=target?distanceToSketchCurve(first,target):null;
        if(gap!==null&&Number.isFinite(gap))values.push(gap);else invalid();
        break;
      }
      case "point-on-line":{
        const target=second?constraintPointAt(second,constraint.secondPointIndex):undefined;
        if(s1&&target){const dx=s1[1].x-s1[0].x,dy=s1[1].y-s1[0].y;values.push((dx*(target.y-s1[0].y)-dy*(target.x-s1[0].x))/Math.max(1e-9,Math.hypot(dx,dy)));}else invalid();break;
      }
      case "point-distance":{
        const a=constraintPointAt(first,constraint.pointIndex),b=constraintPointAt(second||first,constraint.secondPointIndex);
        if(a&&b)values.push(distance(a,b)-(constraint.value||0));else invalid();break;
      }
      case "x-distance":{
        const a=constraintPointAt(first,constraint.pointIndex),b=constraintPointAt(second||first,constraint.secondPointIndex);
        if(a&&b)values.push((b.x-a.x)-(constraint.value||0));else invalid();break;
      }
      case "y-distance":{
        const a=constraintPointAt(first,constraint.pointIndex),b=constraintPointAt(second||first,constraint.secondPointIndex);
        if(a&&b)values.push((b.y-a.y)-(constraint.value||0));else invalid();break;
      }
      case "distance": values.push(s1?((first.kind==="arc"||first.kind==="spline")&&constraint.segmentIndex===undefined?sampledLength(first):distance(s1[0],s1[1]))-(constraint.value||0):1e3);break;
      case "radius":
        values.push(["circle","ellipse","arc"].includes(first.kind)?(first.radius||0)-(constraint.value||0):1e3);break;
      case "diameter":
        values.push(["circle","ellipse","arc"].includes(first.kind)?2*(first.radius||0)-(constraint.value||0):1e3);break;
      case "minor-radius": values.push(first.kind==="ellipse"?(first.minorRadius||0)-(constraint.value||0):1e3);break;
      case "ellipse-ratio":
        values.push(first.kind==="ellipse"&&(first.radius||0)>1e-9?(first.minorRadius||0)/(first.radius||1)-(constraint.value||0):1e3);break;
      case "point-on-ellipse":{
        const ellipse=first.kind==="ellipse"?first:second?.kind==="ellipse"?second:undefined;
        const pt=ellipse===first&&second?constraintPointAt(second,constraint.secondPointIndex):constraintPointAt(first,constraint.pointIndex);
        if(ellipse&&pt){const center=ellipse.points[0],rx=Math.max(1e-9,ellipse.radius||0),ry=Math.max(1e-9,ellipse.minorRadius||0);values.push(((pt.x-center.x)/rx)**2+((pt.y-center.y)/ry)**2-1);}else invalid();break;
      }
      case "point-on-circle":{
        const circle=first.kind==="circle"||first.kind==="arc"?first:second?.kind==="circle"||second?.kind==="arc"?second:undefined;
        const pt=circle===first&&second?constraintPointAt(second,constraint.secondPointIndex):constraintPointAt(first,constraint.pointIndex);
        if(circle&&pt){values.push(distance(circle.points[0],pt)-(circle.radius||0));if(circle.kind==="arc")values.push(angleOnArc(circle,Math.atan2(pt.y-circle.points[0].y,pt.x-circle.points[0].x))?0:1e3);}else invalid();break;
      }
      case "fixed":{
        const reference=constraint.reference;
        if(!reference||reference.points.length!==first.points.length){invalid();break;}
        first.points.forEach((point,index)=>values.push(point.x-reference.points[index].x,point.y-reference.points[index].y));
        if(reference.radius!==undefined)values.push((first.radius||0)-reference.radius);
        if(reference.minorRadius!==undefined)values.push((first.minorRadius||0)-reference.minorRadius);
        if(reference.startAngleRad!==undefined)values.push((first.startAngleRad||0)-reference.startAngleRad);
        if(reference.endAngleRad!==undefined)values.push((first.endAngleRad??Math.PI)-reference.endAngleRad);
        break;
      }
      case "lock-point":{
        const reference=constraint.reference?.points?.[0],locked=constraintPointAt(first,constraint.pointIndex);
        if(locked&&reference)values.push(locked.x-reference.x,locked.y-reference.y);else invalid();break;
      }
      default: invalid();
    }
  }
  for(const dimension of sketch.dimensions||[]){
    if(!dimension.driving)continue;
    const entity=byId.get(dimension.entityId);
    if(!entity){invalid();continue;}
    if(dimension.kind==="radius"||dimension.kind==="diameter"){
      if(entity.kind!=="circle"&&entity.kind!=="ellipse"&&entity.kind!=="arc"){invalid();continue;}
      const radius=entity.radius||0;
      values.push((dimension.kind==="diameter"?radius*2:radius)-dimension.value);
    }else if(dimension.kind==="angle"){
      const second=dimension.secondEntityId?byId.get(dimension.secondEntityId):undefined;
      const firstSegment=directionSegmentAt(entity,dimension.segmentIndex),secondSegment=second?directionSegmentAt(second,dimension.secondSegmentIndex):null;
      if(firstSegment&&secondSegment)values.push(wrapAngle(Math.atan2(secondSegment[1].y-secondSegment[0].y,secondSegment[1].x-secondSegment[0].x)-Math.atan2(firstSegment[1].y-firstSegment[0].y,firstSegment[1].x-firstSegment[0].x)-dimension.value*Math.PI/180));else invalid();
    }else if(dimension.kind==="distance"||dimension.kind==="horizontal-distance"||dimension.kind==="vertical-distance"){
      const second=dimension.secondEntityId?byId.get(dimension.secondEntityId):entity;
      const firstPoint=constraintPointAt(entity,dimension.pointIndex),secondPoint=second?constraintPointAt(second,dimension.secondPointIndex):undefined;
      if(!firstPoint||!secondPoint){invalid();continue;}
      const measured=dimension.kind==="distance"?distance(firstPoint,secondPoint):dimension.kind==="horizontal-distance"?secondPoint.x-firstPoint.x:secondPoint.y-firstPoint.y;
      values.push(measured-dimension.value);
    }else{
      const segment=dimension.segmentIndex===undefined&&(entity.kind==="arc"||entity.kind==="spline")?null:segmentAt(entity,dimension.segmentIndex);
      const measured=segment?distance(segment[0],segment[1]):sampledLength(entity);
      values.push(Number.isFinite(measured)&&measured>0?measured-dimension.value:1e3);
    }
  }
  return values;
}
function solveLeastSquaresQr(jacobian:number[][],residuals:number[],damping:number):number[]|null {
  const rowCount=jacobian.length,columnCount=jacobian[0]?.length||0;
  if(!columnCount||!rowCount)return null;
  const matrix=Array.from({length:rowCount+columnCount},(_,row)=>
    row<rowCount?[...jacobian[row]]:Array.from({length:columnCount},(_,column)=>
      row-rowCount===column?Math.sqrt(damping*Math.max(1,jacobian.reduce((sum,line)=>sum+line[column]*line[column],0))):0
    )
  );
  const rhs=[...residuals.map(value=>-value),...new Array(columnCount).fill(0)];
  const permutation=Array.from({length:columnCount},(_,index)=>index);
  const stableNorm=(values:number[])=>Math.hypot(...values);
  for(let k=0;k<columnCount;k++){
    let pivot=k,pivotNorm=-1;
    for(let column=k;column<columnCount;column++){
      const norm=stableNorm(matrix.slice(k).map(row=>row[column]));
      if(norm>pivotNorm){pivotNorm=norm;pivot=column;}
    }
    if(!Number.isFinite(pivotNorm)||pivotNorm<1e-18)return null;
    if(pivot!==k){
      for(const row of matrix)[row[k],row[pivot]]=[row[pivot],row[k]];
      [permutation[k],permutation[pivot]]=[permutation[pivot],permutation[k]];
    }
    const column=matrix.slice(k).map(row=>row[k]);
    const norm=stableNorm(column);
    if(!Number.isFinite(norm)||norm<1e-18)return null;
    const alpha=column[0]>=0?-norm:norm;
    column[0]-=alpha;
    const denominator=column.reduce((sum,value)=>sum+value*value,0);
    if(!Number.isFinite(denominator)||denominator<1e-30)return null;
    const beta=2/denominator;
    for(let j=k;j<columnCount;j++){
      let dot=0;
      for(let row=k;row<matrix.length;row++)dot+=column[row-k]*matrix[row][j];
      const factor=beta*dot;
      for(let row=k;row<matrix.length;row++)matrix[row][j]-=factor*column[row-k];
    }
    let dot=0;
    for(let row=k;row<rhs.length;row++)dot+=column[row-k]*rhs[row];
    const factor=beta*dot;
    for(let row=k;row<rhs.length;row++)rhs[row]-=factor*column[row-k];
    matrix[k][k]=alpha;
    for(let row=k+1;row<matrix.length;row++)matrix[row][k]=0;
  }
  const pivoted=new Array(columnCount).fill(0);
  for(let row=columnCount-1;row>=0;row--){
    let value=rhs[row];
    for(let column=row+1;column<columnCount;column++)value-=matrix[row][column]*pivoted[column];
    const diagonal=matrix[row][row];
    if(!Number.isFinite(diagonal)||Math.abs(diagonal)<1e-18)return null;
    pivoted[row]=value/diagonal;
  }
  const solution=new Array(columnCount).fill(0);
  for(let index=0;index<columnCount;index++)solution[permutation[index]]=pivoted[index];
  return solution.every(Number.isFinite)?solution:null;
}

function jacobiSingularValues(input:number[][]):number[] {
  const rowCount=input.length,columnCount=input[0]?.length||0;
  if(!rowCount||!columnCount)return [];
  // One-sided Jacobi SVD works on the rectangular matrix directly; orient it
  // so the number of columns is the smaller dimension and avoid squaring
  // the condition number through JᵀJ.
  const source=rowCount>=columnCount?input:input[0].map((_,column)=>input.map(row=>row[column]));
  const rows=source.length,columns=source[0]?.length||0;
  const matrix=source.map(row=>[...row]);
  const maxSweeps=Math.max(24,columns*columns*12);
  for(let sweep=0;sweep<maxSweeps;sweep++){
    let rotated=false;
    for(let p=0;p<columns;p++)for(let q=p+1;q<columns;q++){
      let alpha=0,beta=0,gamma=0;
      for(let row=0;row<rows;row++){
        const a=matrix[row][p],b=matrix[row][q];
        alpha+=a*a;beta+=b*b;gamma+=a*b;
      }
      if(alpha===0||beta===0||Math.abs(gamma)<=1e-13*Math.sqrt(alpha*beta))continue;
      const zeta=(beta-alpha)/(2*gamma);
      const sign=zeta<0?-1:1;
      const tangent=sign/(Math.abs(zeta)+Math.sqrt(1+zeta*zeta));
      const cosine=1/Math.sqrt(1+tangent*tangent),sine=cosine*tangent;
      for(let row=0;row<rows;row++){
        const a=matrix[row][p],b=matrix[row][q];
        matrix[row][p]=cosine*a-sine*b;
        matrix[row][q]=sine*a+cosine*b;
      }
      rotated=true;
    }
    if(!rotated)break;
  }
  return Array.from({length:columns},(_,column)=>
    Math.hypot(...matrix.map(row=>row[column]))
  ).sort((a,b)=>b-a);
}

function matrixRank(input:number[][],epsilon=1e-8):number {
  const singularValues=jacobiSingularValues(input);
  const largest=singularValues[0]||0;
  if(largest<=1e-18)return 0;
  const threshold=largest*epsilon*Math.max(input.length,input[0]?.length||0);
  return singularValues.filter(value=>value>threshold).length;
}
function matrixConditionRatio(input:number[][]):number {
  const singularValues=jacobiSingularValues(input);
  if(!singularValues.length||singularValues[0]<=1e-18)return 0;
  return singularValues[singularValues.length-1]/singularValues[0];
}

export function solveSketchNumerically<T extends CadKernelSketch>(source:T,maxIterations=100,tolerance=1e-5):T{
  const sketch=cloneSketch(source);
  const vars:Variable[]=[];
  for(const entity of sketch.entities){
    entity.points.forEach((_,pointIndex)=>{vars.push({entityId:entity.id,pointIndex,axis:"x"},{entityId:entity.id,pointIndex,axis:"y"});});
    if(entity.kind==="circle"||entity.kind==="arc")vars.push({entityId:entity.id,pointIndex:0,axis:"radius"});
    if(entity.kind==="arc")vars.push({entityId:entity.id,pointIndex:0,axis:"startAngle"},{entityId:entity.id,pointIndex:0,axis:"endAngle"});
    if(entity.kind==="ellipse")vars.push({entityId:entity.id,pointIndex:0,axis:"radius"},{entityId:entity.id,pointIndex:0,axis:"minorRadius"});
  }
  const byId=new Map(sketch.entities.map(entity=>[entity.id,entity]));
  const get=(variable:Variable)=>{const entity=byId.get(variable.entityId)!;if(variable.axis==="radius")return entity.radius||0;if(variable.axis==="minorRadius")return entity.minorRadius||0;if(variable.axis==="startAngle")return entity.startAngleRad||0;if(variable.axis==="endAngle")return entity.endAngleRad??Math.PI;return entity.points[variable.pointIndex][variable.axis];};
  const set=(variable:Variable,value:number)=>{
    const entity=byId.get(variable.entityId)!;
    if(variable.axis==="radius")entity.radius=Math.max(1e-8,value);
    else if(variable.axis==="minorRadius")entity.minorRadius=Math.max(1e-8,value);
    else if(variable.axis==="startAngle")entity.startAngleRad=value;
    else if(variable.axis==="endAngle")entity.endAngleRad=value;
    else entity.points[variable.pointIndex][variable.axis]=value;
  };
  const coordinates=sketch.entities.flatMap(entity=>entity.points.flatMap(point=>[point.x,point.y]));
  const xValues=coordinates.filter((_,index)=>index%2===0),yValues=coordinates.filter((_,index)=>index%2===1);
  const minX=xValues.length?Math.min(...xValues):0,maxX=xValues.length?Math.max(...xValues):0;
  const minY=yValues.length?Math.min(...yValues):0,maxY=yValues.length?Math.max(...yValues):0;
  const radii=sketch.entities.flatMap(entity=>[entity.radius||0,entity.minorRadius||0]);
  const scale=Math.max(1,maxX-minX,maxY-minY,...radii);
  const evaluate=()=>constraintResiduals(sketch);
  let residuals=evaluate(),iteration=0,damping=1e-3;
  const norm=(values:number[])=>Math.sqrt(values.reduce((sum,value)=>sum+value*value,0));
  let score=norm(residuals);
  for(;iteration<maxIterations&&score>tolerance&&vars.length&&residuals.length;iteration++){
    const jacobian=Array.from({length:residuals.length},()=>new Array(vars.length).fill(0));
    for(let column=0;column<vars.length;column++){
      const variable=vars[column],original=get(variable),h=Math.max(1e-6,Math.abs(original)*1e-6,scale*1e-7);
      set(variable,original+h);const plus=evaluate();
      set(variable,original-h);const minus=evaluate();
      set(variable,original);
      for(let row=0;row<residuals.length;row++)jacobian[row][column]=((plus[row]??residuals[row])-(minus[row]??residuals[row]))/(2*h)*scale;
    }
    const delta=solveLeastSquaresQr(jacobian,residuals,damping);
    if(!delta){damping=Math.min(1e12,damping*10);if(damping>=1e12)break;continue;}
    const before=vars.map(get);
    let accepted=false,step=1;
    for(let attempt=0;attempt<12;attempt++,step*=.5){
      vars.forEach((variable,index)=>set(variable,before[index]+Math.max(-scale*.5,Math.min(scale*.5,delta[index]*scale*step))));
      const next=evaluate(),nextScore=norm(next);
      if(Number.isFinite(nextScore)&&nextScore<score-1e-12){
        residuals=next;score=nextScore;accepted=true;damping=Math.max(1e-12,damping*.35);break;
      }
    }
    if(!accepted){vars.forEach((variable,index)=>set(variable,before[index]));damping=Math.min(1e12,damping*10);if(damping>=1e12)break;}
  }
  residuals=evaluate();
  const maxResidual=residuals.reduce((maximum,value)=>Math.max(maximum,Math.abs(value)),0);
  const finalJacobian=Array.from({length:residuals.length},()=>new Array(vars.length).fill(0));
  for(let column=0;column<vars.length;column++){
    const variable=vars[column],original=get(variable),h=Math.max(1e-6,Math.abs(original)*1e-6,scale*1e-7);
    set(variable,original+h);const plus=evaluate();
    set(variable,original-h);const minus=evaluate();
    set(variable,original);
    for(let row=0;row<residuals.length;row++)finalJacobian[row][column]=((plus[row]??residuals[row])-(minus[row]??residuals[row]))/(2*h)*scale;
  }
  const rank=matrixRank(finalJacobian),degreesOfFreedom=Math.max(0,vars.length-rank),redundantEquations=Math.max(0,residuals.length-rank);
  const converged=maxResidual<=tolerance;
  const state:CadSolveStatus["state"]=!converged?"inconsistent":redundantEquations>0?"over-constrained":degreesOfFreedom===0?"fully-constrained":"under-constrained";
  const messages={
    "under-constrained":"قیود همگرا شده‌اند؛ مدل هنوز درجات آزادی دارد.",
    "fully-constrained":"مدل با تلرانس عددی کاملاً مقید شده است.",
    "over-constrained":"مدل همگرا شده اما قیود افزونه یا بیش‌ازحد تعریف شده‌اند.",
    "inconsistent":"حل‌گر به تلرانس نرسید؛ قیود متناقض، تکین یا نیازمند مقداردهی اولیه بهتر هستند."
  };
  const groups=[
    ...sketch.constraints.map(constraint=>({id:constraint.id,kind:constraint.kind,dimension:false,rows:constraintResiduals({...sketch,constraints:[constraint],dimensions:[]})})),
    ...(sketch.dimensions||[]).filter(dimension=>dimension.driving).map(dimension=>({id:dimension.id,kind:dimension.kind,dimension:true,rows:constraintResiduals({...sketch,constraints:[],dimensions:[dimension]})}))
  ];
  let rowOffset=0,acceptedRows:number[][]=[],acceptedRank=0;
  const diagnostics=groups.map(group=>{
    const start=rowOffset,end=rowOffset+group.rows.length;rowOffset=end;
    const local=group.rows;
    const localResidual=local.reduce((maximum,value)=>Math.max(maximum,Math.abs(value)),0);
    const invalid=local.length===0||local.some(value=>!Number.isFinite(value)||Math.abs(value)>=500);
    const candidateRows=[...acceptedRows,...finalJacobian.slice(start,end)];
    const nextRank=matrixRank(candidateRows);
    const rankContribution=nextRank-acceptedRank;
    const diagnosticState:"satisfied"|"violated"|"invalid"|"redundant"=invalid?"invalid":localResidual>tolerance?"violated":rankContribution===0?"redundant":"satisfied";
    const diagnosticMessages={satisfied:"قید با تلرانس فعلی برقرار است.",violated:"باقیمانده قید از تلرانس مجاز بیشتر است.",invalid:"مرجع هندسی یا نوع داده قید نامعتبر است.",redundant:"این قید در رتبه ژاکوبین مستقل نیست و افزونه تشخیص داده شده است."};
    if(!invalid){acceptedRows=candidateRows;acceptedRank=nextRank;}
    return {id:group.id,kind:group.kind,dimension:group.dimension,residual:localResidual,equationCount:local.length,state:diagnosticState,message:diagnosticMessages[diagnosticState]};
  });
  const constraintDiagnostics=diagnostics.filter(item=>!item.dimension).map(({id,kind,residual,equationCount,state,message})=>({constraintId:id,kind,residual,equationCount,state,message}));
  const dimensionDiagnostics=diagnostics.filter(item=>item.dimension).map(({id,residual,state,message})=>({dimensionId:id,residual,state,message}));
  const conditionRatio=matrixConditionRatio(finalJacobian);
  // A zero/degenerate Jacobian row is a geometric singularity even when it also
  // contributes to the equation-count redundancy. Keep this distinct from
  // ordinary duplicated constraints, whose rows are non-zero but dependent.
  const hasDegenerateJacobianRow=finalJacobian.some(row=>Math.sqrt(row.reduce((sum,value)=>sum+value*value,0))<1e-10);
  const singularity:NonNullable<CadSolveStatus["singularity"]>=!residuals.length?"not-applicable":hasDegenerateJacobianRow?"singular":redundantEquations>0?"not-applicable":conditionRatio<1e-8?"singular":conditionRatio<1e-5?"near-singular":"regular";
  return {...sketch,solverStatus:{state,converged,degreesOfFreedom,equationCount:residuals.length,jacobianRank:rank,residual:maxResidual,iterations:iteration,redundantEquations,singularity,conditionRatio,linearSolver:"householder-qr-pivoted",rankMethod:"one-sided-jacobi-svd",constraintDiagnostics,dimensionDiagnostics,message:messages[state]}} as T;
}

export type CadJointIssue = {
  jointId: string;
  code:
    | "invalid-id" | "duplicate-id" | "invalid-kind" | "missing-part" | "self-link"
    | "invalid-axis" | "non-finite-offset" | "non-finite-child-offset"
    | "non-finite-value" | "non-finite-secondary-value" | "non-finite-tertiary-value"
    | "non-finite-ratio" | "zero-ratio" | "invalid-pitch" | "non-finite-rotation-offset"
    | "invalid-linear-tolerance" | "invalid-angular-tolerance";
  message: string;
};

const CAD_JOINT_KINDS = new Set<CadJoint["kind"]>([
  "fixed", "revolute", "slider", "distance", "cylindrical", "screw",
  "gear", "belt", "planar", "ball",
]);

export function validateCadJoints(parts: EngineeringPart[], joints: CadJoint[]): CadJointIssue[] {
  const partIds = new Set(parts.map(part => part.id));
  const issues: CadJointIssue[] = [];
  const seenIds = new Set<string>();
  const add = (joint: CadJoint, code: CadJointIssue["code"], message: string) => {
    issues.push({ jointId: typeof joint.id === "string" ? joint.id : "", code, message });
  };
  for (const joint of joints) {
    if (typeof joint.id !== "string" || !joint.id.trim()) add(joint, "invalid-id", "شناسه اتصال خالی یا نامعتبر است.");
    if (seenIds.has(joint.id)) add(joint, "duplicate-id", "شناسه اتصال تکراری است؛ همه اتصال‌های دارای این شناسه نامعتبرند.");
    seenIds.add(joint.id);

    if (!CAD_JOINT_KINDS.has(joint.kind)) add(joint, "invalid-kind", "نوع اتصال در مدل مهندسی پشتیبانی نمی‌شود.");
    if (!partIds.has(joint.parentPartId) || !partIds.has(joint.childPartId)) add(joint, "missing-part", "قطعه والد یا فرزند اتصال در مدل موجود نیست.");
    if (joint.parentPartId === joint.childPartId) add(joint, "self-link", "یک قطعه نمی‌تواند به خودش متصل شود.");
    if (!["x", "y", "z"].includes(joint.axis)) add(joint, "invalid-axis", "محور اتصال باید یکی از X، Y یا Z باشد.");

    const finiteVector = (value: { x: number; y: number; z: number } | undefined) =>
      Boolean(value) && [value!.x, value!.y, value!.z].every(Number.isFinite);
    if (!finiteVector(joint.offset)) add(joint, "non-finite-offset", "آفست والد باید سه مختصات عددی و متناهی داشته باشد.");
    if (joint.childOffset !== undefined && !finiteVector(joint.childOffset)) add(joint, "non-finite-child-offset", "آفست فرزند باید سه مختصات عددی و متناهی داشته باشد.");
    if (joint.value !== undefined && !Number.isFinite(joint.value)) add(joint, "non-finite-value", "مقدار اصلی اتصال باید عددی و متناهی باشد.");
    if (joint.secondaryValue !== undefined && !Number.isFinite(joint.secondaryValue)) add(joint, "non-finite-secondary-value", "مقدار دوم اتصال باید عددی و متناهی باشد.");
    if (joint.tertiaryValue !== undefined && !Number.isFinite(joint.tertiaryValue)) add(joint, "non-finite-tertiary-value", "مقدار سوم اتصال باید عددی و متناهی باشد.");
    if (joint.ratio !== undefined && !Number.isFinite(joint.ratio)) add(joint, "non-finite-ratio", "نسبت انتقال باید عددی و متناهی باشد.");
    else if ((joint.kind === "gear" || joint.kind === "belt") && joint.ratio !== undefined && Math.abs(joint.ratio) < 1e-12) add(joint, "zero-ratio", "نسبت انتقال چرخ‌دنده یا تسمه نمی‌تواند صفر باشد.");
    if (joint.pitchMm !== undefined && !Number.isFinite(joint.pitchMm)) add(joint, "invalid-pitch", "گام پیچ باید عددی و متناهی باشد.");
    else if (joint.kind === "screw" && (!Number.isFinite(joint.pitchMm) || Math.abs(joint.pitchMm || 0) < 1e-12)) add(joint, "invalid-pitch", "اتصال پیچی به گام غیرصفر و متناهی نیاز دارد.");
    if (joint.rotationOffset !== undefined && !finiteVector(joint.rotationOffset)) add(joint, "non-finite-rotation-offset", "آفست چرخش باید سه زاویه عددی و متناهی داشته باشد.");
    if (joint.linearToleranceMm !== undefined && (!Number.isFinite(joint.linearToleranceMm) || joint.linearToleranceMm <= 0 || joint.linearToleranceMm > 10)) add(joint, "invalid-linear-tolerance", "تلرانس خطی اتصال باید بزرگ‌تر از صفر و حداکثر ۱۰ میلی‌متر باشد.");
    if (joint.angularToleranceDeg !== undefined && (!Number.isFinite(joint.angularToleranceDeg) || joint.angularToleranceDeg <= 0 || joint.angularToleranceDeg > 10)) add(joint, "invalid-angular-tolerance", "تلرانس زاویه‌ای اتصال باید بزرگ‌تر از صفر و حداکثر ۱۰ درجه باشد.");
  }
  // Closed loops and multiple constraints between the same pair remain valid inputs:
  // the existing numerical solver determines redundancy, convergence and conflicts.
  return issues;
}

export type CadJointResidual = { jointId: string; residual: number; state: "satisfied" | "violated" };
export type CadJointToleranceResult = { jointId: string; linearResidualMm: number; angularResidualDeg?: number; linearToleranceMm: number; angularToleranceDeg: number; state: "within-tolerance" | "exceeded" | "invalid" };
export function evaluateCadJointTolerances(parts: EngineeringPart[], joints: CadJoint[]): CadJointToleranceResult[] {
  const byId = new Map(parts.map(part => [part.id, part]));
  const isFiniteVector = (value: {x:number;y:number;z:number} | undefined) => Boolean(value && Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z));
  const axisVector = (axis: CadJoint["axis"]) => new THREE.Vector3(axis === "x" ? 1 : 0, axis === "y" ? 1 : 0, axis === "z" ? 1 : 0);
  return joints.map(joint => {
    const parent = byId.get(joint.parentPartId), child = byId.get(joint.childPartId);
    const linearToleranceMm = joint.linearToleranceMm ?? 0.1, angularToleranceDeg = joint.angularToleranceDeg ?? 0.1;
    if (!parent || !child || parent.id === child.id || !isFiniteVector(joint.offset) || !isFiniteVector(joint.childOffset || {x:0,y:0,z:0})) return { jointId: joint.id, linearResidualMm: Infinity, angularToleranceDeg, linearToleranceMm, state: "invalid" as const };
    const parentQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(parent.rotationX||0,parent.rotationY||0,parent.rotationZ||0,"XYZ"));
    const childQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(child.rotationX||0,child.rotationY||0,child.rotationZ||0,"XYZ"));
    const parentOrigin = new THREE.Vector3(parent.x,parent.y,parent.z);
    const parentPivot = parentOrigin.clone().add(new THREE.Vector3(joint.offset.x,joint.offset.y,joint.offset.z).applyQuaternion(parentQ));
    const childOffset = joint.childOffset || {x:0,y:0,z:0};
    const childPivot = new THREE.Vector3(child.x,child.y,child.z).add(new THREE.Vector3(childOffset.x,childOffset.y,childOffset.z).applyQuaternion(childQ));
    const worldAxis = axisVector(joint.axis).applyQuaternion(parentQ).normalize();
    const pivotDelta = childPivot.clone().sub(parentPivot);
    let linearResidualMm: number;
    if (joint.kind === "distance") linearResidualMm = Math.abs(parentOrigin.distanceTo(childPivot) - (joint.value || 0));
    else if (joint.kind === "slider" || joint.kind === "cylindrical") {
      const transverse = pivotDelta.clone().addScaledVector(worldAxis, -pivotDelta.dot(worldAxis)).length();
      linearResidualMm = joint.kind === "slider" && joint.motionDriven
        ? Math.hypot(transverse, pivotDelta.dot(worldAxis) - (joint.value || 0))
        : transverse;
    }
    else if (joint.kind === "planar") linearResidualMm = Math.abs(pivotDelta.dot(worldAxis));
    else if (joint.kind === "screw") {
      const expectedPivot = parentPivot.clone().addScaledVector(worldAxis, (joint.pitchMm || 0) * (joint.value || 0) / (2 * Math.PI));
      linearResidualMm = expectedPivot.distanceTo(childPivot);
    } else linearResidualMm = pivotDelta.length();
    let angularResidualDeg: number | undefined;
    if (joint.kind === "fixed") {
      const offsetQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(joint.rotationOffset?.x||0,joint.rotationOffset?.y||0,joint.rotationOffset?.z||0,"XYZ"));
      angularResidualDeg = parentQ.clone().multiply(offsetQ).angleTo(childQ) * 180 / Math.PI;
    } else if (!["ball","distance"].includes(joint.kind)) {
      angularResidualDeg = worldAxis.angleTo(axisVector(joint.axis).applyQuaternion(childQ).normalize()) * 180 / Math.PI;
    }
    const state = linearResidualMm <= linearToleranceMm && (angularResidualDeg === undefined || angularResidualDeg <= angularToleranceDeg) ? "within-tolerance" as const : "exceeded" as const;
    return { jointId: joint.id, linearResidualMm, angularResidualDeg, linearToleranceMm, angularToleranceDeg, state };
  });
}
export type CadLoopDiagnostic = { jointIds: string[]; residual: number; state: "satisfied" | "inconsistent" };
export type CadKinematicStatus = { solved: boolean; jointCount: number; movableDof: number; issues: CadJointIssue[]; message: string; equationCount?: number; redundantEquations?: number; constraintState?: "under-constrained" | "fully-constrained" | "redundant" | "inconsistent"; jointDiagnostics?: CadJointResidual[]; referenceMobility?: { expected: number; observed: number; matches: boolean; jointKind: CadJoint["kind"] }; mechanismDiagnostics?: { componentCount: number; independentLoopCount: number; loops: CadLoopDiagnostic[]; fourBarCandidates: Array<{ partIds: string[]; jointIds: string[]; expectedPlanarDof: number; observedDof: number; matches: boolean }> }; singularity?: { state: "regular" | "near-singular" | "singular" | "indeterminate"; currentRank: number; perturbedRank: number; rankDrop: number; conditionRatio: number } };

function signedJointAxisTwist(rotation: THREE.Quaternion, axis: THREE.Vector3): number {
  const unitAxis = axis.clone().normalize();
  const projected = rotation.x * unitAxis.x + rotation.y * unitAxis.y + rotation.z * unitAxis.z;
  const magnitude = Math.hypot(projected, rotation.w);
  if (magnitude < 1e-12) return 0;
  return 2 * Math.atan2(projected / magnitude, rotation.w / magnitude);
}
function ratioForJoint(joint: CadJoint): number {
  return Number.isFinite(joint.ratio) ? Number(joint.ratio) : 1;
}

export function applyCadJoints(parts: EngineeringPart[], joints: CadJoint[]): EngineeringPart[] {
  const result = parts.map(part => ({ ...part }));
  const byId = new Map(result.map(part => [part.id, part]));
  const issues = validateCadJoints(result, joints);
  const invalid = new Set(issues.map(issue => issue.jointId));
  const pending = joints.filter(joint => !invalid.has(joint.id));
  const rootQuaternion = (part: EngineeringPart) => new THREE.Quaternion().setFromEuler(
    new THREE.Euler(part.rotationX || 0, part.rotationY || 0, part.rotationZ || 0, "XYZ")
  );
  while (pending.length) {
    const index = pending.findIndex(joint => !pending.some(other => other.childPartId === joint.parentPartId));
    if (index < 0) break;
    const [joint] = pending.splice(index, 1);
    const parent = byId.get(joint.parentPartId), child = byId.get(joint.childPartId);
    if (!parent || !child) continue;
    const parentQ = rootQuaternion(parent);
    const localOffset = new THREE.Vector3(joint.offset.x, joint.offset.y, joint.offset.z);
    const axis = new THREE.Vector3(joint.axis === "x" ? 1 : 0, joint.axis === "y" ? 1 : 0, joint.axis === "z" ? 1 : 0).normalize();
    const localRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(
      joint.rotationOffset?.x || 0, joint.rotationOffset?.y || 0, joint.rotationOffset?.z || 0, "XYZ"
    ));
    if (joint.kind === "slider" || joint.kind === "cylindrical") localOffset.add(axis.clone().multiplyScalar(joint.value || 0));
    if (joint.kind === "screw") localOffset.add(axis.clone().multiplyScalar((joint.pitchMm || 0) * (joint.value || 0) / (Math.PI * 2)));
    if (joint.kind === "planar") { const u = Math.abs(axis.x) > .5 ? new THREE.Vector3(0,1,0) : new THREE.Vector3(1,0,0); const v = new THREE.Vector3().crossVectors(axis,u).normalize(); localOffset.add(u.multiplyScalar(joint.value || 0)).add(v.multiplyScalar(joint.secondaryValue || 0)); }
    if (joint.kind === "distance") {
      const length = localOffset.length();
      if (length > 1e-9) localOffset.multiplyScalar((joint.value || 0) / length);
    }
    const worldOffset = localOffset.applyQuaternion(parentQ);
    const childPosition = new THREE.Vector3(parent.x, parent.y, parent.z).add(worldOffset);
    let childQ = parentQ.clone().multiply(localRotation);
    if (joint.kind === "revolute" || joint.kind === "cylindrical" || joint.kind === "screw") {
      const angle = joint.kind === "cylindrical" ? (joint.secondaryValue || 0) : (joint.value || 0);
      childQ = parentQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, angle)).multiply(localRotation);
    }
    if (joint.kind === "ball") {
      const ballRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(joint.value || 0, joint.secondaryValue || 0, joint.tertiaryValue || 0, "XYZ"));
      childQ = parentQ.clone().multiply(ballRotation).multiply(localRotation);
    }
    if (joint.kind === "gear" || joint.kind === "belt") {
      // The coupling is expressed in absolute shaft angles:
      // childAngle + ratio * parentAngle = phase. Convert that target to
      // the child rotation relative to the parent's local joint frame.
      const parentAngle = signedJointAxisTwist(parentQ, axis);
      const relativeAngle = -(ratioForJoint(joint) + 1) * parentAngle + (joint.value || 0);
      childQ = parentQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, relativeAngle)).multiply(localRotation);
    }
    child.x = childPosition.x; child.y = childPosition.y; child.z = childPosition.z;
    const euler = new THREE.Euler().setFromQuaternion(childQ, "XYZ");
    child.rotationX = euler.x; child.rotationY = euler.y; child.rotationZ = euler.z;
  }
  return result;
}

function analyzeAssemblyGraph(parts: EngineeringPart[], joints: CadJoint[], jointDiagnostics: CadJointResidual[], dof: number) {
  const parent = new Map(parts.map(part => [part.id, part.id]));
  const find = (id: string): string => { const p = parent.get(id); if (!p || p === id) return id; const root = find(p); parent.set(id, root); return root; };
  const tree = new Map<string, Array<{ partId: string; jointId: string }>>(parts.map(part => [part.id, []]));
  const loops: CadLoopDiagnostic[] = [];
  const pathBetween = (start: string, end: string): string[] => {
    const queue: Array<{ id: string; joints: string[] }> = [{ id: start, joints: [] }], visited = new Set([start]);
    while (queue.length) { const item = queue.shift()!; if (item.id === end) return item.joints;
      for (const edge of tree.get(item.id) || []) if (!visited.has(edge.partId)) { visited.add(edge.partId); queue.push({ id: edge.partId, joints: [...item.joints, edge.jointId] }); }
    } return [];
  };
  const diagnostics = new Map(jointDiagnostics.map(item => [item.jointId, item]));
  let independentLoopCount = 0;
  for (const joint of joints) {
    if (!parent.has(joint.parentPartId) || !parent.has(joint.childPartId)) continue;
    const a = find(joint.parentPartId), b = find(joint.childPartId);
    if (a !== b) { parent.set(a, b); tree.get(joint.parentPartId)?.push({ partId: joint.childPartId, jointId: joint.id }); tree.get(joint.childPartId)?.push({ partId: joint.parentPartId, jointId: joint.id }); }
    else {
      independentLoopCount++;
      const jointIds = [...pathBetween(joint.parentPartId, joint.childPartId), joint.id];
      const residual = Math.sqrt(jointIds.reduce((sum, id) => sum + (diagnostics.get(id)?.residual || 0) ** 2, 0));
      loops.push({ jointIds, residual, state: residual <= 0.05 ? "satisfied" : "inconsistent" });
    }
  }
  const roots = new Set(parts.map(part => find(part.id)));
  const fourBarCandidates: Array<{ partIds: string[]; jointIds: string[]; expectedPlanarDof: number; observedDof: number; matches: boolean }> = [];
  for (const root of roots) {
    const componentParts = parts.filter(part => find(part.id) === root);
    const componentIds = new Set(componentParts.map(part => part.id));
    const componentJoints = joints.filter(joint => componentIds.has(joint.parentPartId) && componentIds.has(joint.childPartId));
    if (roots.size === 1 && componentParts.length === 4 && componentJoints.length === 4 && componentJoints.every(joint => joint.kind === "revolute")) {
      const worldAxes = componentJoints.map(joint => {
        const parentPart = componentParts.find(part => part.id === joint.parentPartId)!;
        const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(parentPart.rotationX || 0, parentPart.rotationY || 0, parentPart.rotationZ || 0, "XYZ"));
        const axis = new THREE.Vector3(joint.axis === "x" ? 1 : 0, joint.axis === "y" ? 1 : 0, joint.axis === "z" ? 1 : 0);
        return axis.applyQuaternion(rotation).normalize();
      });
      const axesParallel = worldAxes.every(axis => Math.abs(axis.dot(worldAxes[0])) >= 0.999);
      if (axesParallel) fourBarCandidates.push({ partIds: componentParts.map(part => part.id), jointIds: componentJoints.map(joint => joint.id), expectedPlanarDof: 1, observedDof: dof, matches: dof === 1 });
    }
  }
  return { componentCount: roots.size, independentLoopCount, loops, fourBarCandidates };
}

export function solveAssemblyKinematics(parts: EngineeringPart[], joints: CadJoint[], anchorPartId?: string, options: { mode?: "spatial" | "planar" } = {}): { parts: EngineeringPart[]; status: CadKinematicStatus & { residual: number; iterations: number; jacobianRank: number; degreesOfFreedom: number } } {
  const result = parts.map(part => ({ ...part }));
  if (!result.length) return { parts: result, status: { solved: true, jointCount: 0, movableDof: 0, issues: [], residual: 0, iterations: 0, jacobianRank: 0, degreesOfFreedom: 0, message: "مونتاژ خالی است." } };
  const byId = new Map(result.map(part => [part.id, part]));
  const issues = validateCadJoints(result, joints);
  const invalidJointIds = new Set(issues.map(issue => issue.jointId));
  const valid = joints.filter(joint => !invalidJointIds.has(joint.id));
  const rootId = anchorPartId && byId.has(anchorPartId) ? anchorPartId : result[0].id;
  type PoseVariable = { partId: string; axis: "x" | "y" | "z" | "rx" | "ry" | "rz" };
  const variables: PoseVariable[] = [];
  for (const part of result) if (part.id !== rootId) {
    variables.push({ partId: part.id, axis: "x" }, { partId: part.id, axis: "y" }, { partId: part.id, axis: "z" },
      { partId: part.id, axis: "rx" }, { partId: part.id, axis: "ry" }, { partId: part.id, axis: "rz" });
  }
  const get = (v: PoseVariable) => {
    const part = byId.get(v.partId)!;
    return v.axis === "x" ? part.x : v.axis === "y" ? part.y : v.axis === "z" ? part.z :
      v.axis === "rx" ? (part.rotationX || 0) : v.axis === "ry" ? (part.rotationY || 0) : (part.rotationZ || 0);
  };
  const set = (v: PoseVariable, value: number) => {
    const part = byId.get(v.partId)!;
    if (v.axis === "x") part.x = value;
    else if (v.axis === "y") part.y = value;
    else if (v.axis === "z") part.z = value;
    else if (v.axis === "rx") part.rotationX = value;
    else if (v.axis === "ry") part.rotationY = value;
    else part.rotationZ = value;
  };
  const poseQuaternion = (part: EngineeringPart) => new THREE.Quaternion().setFromEuler(new THREE.Euler(part.rotationX || 0, part.rotationY || 0, part.rotationZ || 0, "XYZ"));
  const planarMode = options.mode === "planar";
  const residualVector = (sourceJoints: CadJoint[] = valid): number[] => {
    const values: number[] = [];
    if (planarMode && sourceJoints === valid) {
      const anchor = byId.get(rootId)!;
      for (const part of result) if (part.id !== rootId) values.push(part.z - anchor.z, (part.rotationX || 0) - (anchor.rotationX || 0), (part.rotationY || 0) - (anchor.rotationY || 0));
    }
    for (const joint of sourceJoints) {
      const parent = byId.get(joint.parentPartId)!, child = byId.get(joint.childPartId)!;
      const parentQ = poseQuaternion(parent), childQ = poseQuaternion(child);
      const localAxis = new THREE.Vector3(joint.axis === "x" ? 1 : 0, joint.axis === "y" ? 1 : 0, joint.axis === "z" ? 1 : 0);
      const worldAxis = localAxis.clone().applyQuaternion(parentQ).normalize();
      const offset = new THREE.Vector3(joint.offset.x, joint.offset.y, joint.offset.z);
      const basisU = Math.abs(localAxis.x) > .5 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const basisV = new THREE.Vector3().crossVectors(localAxis, basisU).normalize();
      if (joint.kind === "slider" || joint.kind === "cylindrical") offset.add(localAxis.clone().multiplyScalar(joint.value || 0));
      if (joint.kind === "screw") offset.add(localAxis.clone().multiplyScalar((joint.pitchMm || 0) * (joint.value || 0) / (Math.PI * 2)));
      if (joint.kind === "planar") offset.add(basisU.clone().multiplyScalar(joint.value || 0)).add(basisV.clone().multiplyScalar(joint.secondaryValue || 0));
      if (joint.kind === "distance") {
        const length = offset.length();
        if (length > 1e-9) offset.multiplyScalar((joint.value || 0) / length);
      }
      const target = new THREE.Vector3(parent.x, parent.y, parent.z).add(offset.applyQuaternion(parentQ));
      const childOffset = new THREE.Vector3(joint.childOffset?.x || 0, joint.childOffset?.y || 0, joint.childOffset?.z || 0);
      const childPivot = new THREE.Vector3(child.x, child.y, child.z).add(childOffset.applyQuaternion(childQ));
      const delta = childPivot.sub(target);
      if (joint.kind === "distance") values.push(delta.length() - (joint.value || 0));
      else if (planarMode && joint.kind === "revolute") values.push(delta.x, delta.y);
      else if (joint.kind === "planar") values.push(delta.dot(worldAxis));
      else if (joint.kind === "cylindrical" || joint.kind === "slider" || joint.kind === "screw") {
        const u = basisU.clone().applyQuaternion(parentQ), v = basisV.clone().applyQuaternion(parentQ);
        values.push(delta.dot(u), delta.dot(v));
        // A driven slider fixes its axial coordinate for this frame; an undriven
        // slider/cylindrical joint retains its permitted axial degree of freedom.
        // Screw-joint mobility remains unchanged until its helical DOF is modeled explicitly.
        if (joint.kind === "slider" && joint.motionDriven) values.push(delta.dot(worldAxis));
      } else values.push(delta.x, delta.y, delta.z);

      if (["fixed", "slider"].includes(joint.kind)) {
        const localRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(joint.rotationOffset?.x || 0, joint.rotationOffset?.y || 0, joint.rotationOffset?.z || 0, "XYZ"));
        const targetRotation = parentQ.clone().multiply(localRotation);
        const difference = targetRotation.invert().multiply(childQ).normalize();
        values.push(difference.x * 200, difference.y * 200, difference.z * 200);
      } else if (["revolute", "cylindrical", "screw", "planar", "gear", "belt"].includes(joint.kind)) {
        const childAxis = localAxis.clone().applyQuaternion(childQ).normalize();
        const alignment = new THREE.Vector3().crossVectors(worldAxis, childAxis);
        if (!(planarMode && joint.kind === "revolute")) values.push(alignment.x * 200, alignment.y * 200, alignment.z * 200);
        if (joint.kind === "gear" || joint.kind === "belt" || joint.kind === "screw") {
          const localRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(joint.rotationOffset?.x || 0, joint.rotationOffset?.y || 0, joint.rotationOffset?.z || 0, "XYZ"));
          const relative = parentQ.clone().invert().multiply(childQ).multiply(localRotation.clone().invert()).normalize();
          const childAngle = signedJointAxisTwist(relative, localAxis);
          if (joint.kind === "gear" || joint.kind === "belt") {
            const parentAngle = signedJointAxisTwist(parentQ, localAxis);
            values.push((childAngle + (ratioForJoint(joint) + 1) * parentAngle - (joint.value || 0)) * 100);
          } else {
            values.push((childAngle - (joint.value || 0)) * 100);
          }
        } else if (joint.kind === "revolute" && joint.motionDriven) {
          const localRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(joint.rotationOffset?.x || 0, joint.rotationOffset?.y || 0, joint.rotationOffset?.z || 0, "XYZ"));
          const targetRotation = parentQ.clone().multiply(localRotation);
          const relative = targetRotation.invert().multiply(childQ).normalize();
          const projection = new THREE.Vector3(relative.x, relative.y, relative.z).dot(localAxis);
          const drivenAngle = 2 * Math.atan2(projection, relative.w);
          values.push((drivenAngle - (joint.value || 0)) * 100);
        }
      }
    }
    return values;
  };
  let residuals = residualVector();
  const norm = (values: number[]) => Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  let residual = norm(residuals), iterations = 0, jacobian: number[][] = [];
  const maxIterations = 80, tolerance = 0.05, epsilon = 1e-4;
  let damping = 1e-2;
  const buildJacobian = () => variables.map(variable => {
    const before = get(variable);
    const step = variable.axis === "x" || variable.axis === "y" || variable.axis === "z" ? epsilon : epsilon * 0.1;
    set(variable, before + step); const plus = residualVector();
    set(variable, before - step); const minus = residualVector();
    set(variable, before);
    return residuals.map((value, index) => ((plus[index] ?? value) - (minus[index] ?? value)) / (2 * step));
  });
  for (; iterations < maxIterations && residual > tolerance && variables.length && residuals.length; iterations++) {
    jacobian = buildJacobian();
    // Keep the rectangular Jacobian intact. Solving JᵀJ squares its condition
    // number and is fragile near linkage toggle positions; the pivoted QR path
    // used by Sketch applies damping without forming normal equations.
    const jacobianRows = residuals.map((_, row) => variables.map((_, column) => jacobian[column]?.[row] || 0));
    const delta = solveLeastSquaresQr(jacobianRows, residuals, damping);
    if (!delta || delta.some(value => !Number.isFinite(value))) break;
    const before = variables.map(get);
    const limits = variables.map(variable => variable.axis === "x" || variable.axis === "y" || variable.axis === "z" ? 250 : 0.2);
    const scaled = delta.map((value, index) => Math.max(-limits[index], Math.min(limits[index], value)));
    variables.forEach((variable, index) => set(variable, before[index] + scaled[index]));
    const candidate = residualVector(), candidateNorm = norm(candidate);
    if (Number.isFinite(candidateNorm) && candidateNorm < residual) {
      const improvement = residual - candidateNorm;
      residuals = candidate; residual = candidateNorm;
      damping = Math.max(1e-9, damping * (improvement > residual * 0.25 ? 0.35 : 0.7));
    } else {
      variables.forEach((variable, index) => set(variable, before[index]));
      damping = Math.min(1e9, damping * 8);
      if (damping >= 1e8) break;
    }
  }
  residuals = residualVector(); residual = norm(residuals);
  jacobian = variables.map(variable => {
    const before = get(variable); set(variable, before + epsilon);
    const shifted = residualVector(); set(variable, before);
    return residuals.map((value, index) => ((shifted[index] ?? value) - value) / epsilon);
  });
  const rows = residuals.map((_, row) => variables.map((_, column) => jacobian[column]?.[row] || 0));
  const rank = matrixRank(rows), degreesOfFreedom = Math.max(0, variables.length - rank);
  const equationCount = residuals.length;
  const redundantEquations = Math.max(0, equationCount - rank);
  const jointDiagnostics: CadJointResidual[] = valid.map(joint => {
    const jointValues = residualVector([joint]);
    const jointResidual = Math.sqrt(jointValues.reduce((sum, value) => sum + value * value, 0));
    return { jointId: joint.id, residual: jointResidual, state: jointResidual <= tolerance ? "satisfied" : "violated" };
  });
  const mechanismDiagnostics = analyzeAssemblyGraph(result, valid, jointDiagnostics, degreesOfFreedom);
  const solved = issues.length === 0 && residual <= tolerance;
  const constraintState = !solved ? "inconsistent" :
    degreesOfFreedom > 0 ? "under-constrained" :
    redundantEquations > 0 ? "redundant" : "fully-constrained";
  const currentRank = rank;
  const beforePerturbation = variables.map(get);
  variables.forEach((variable, index) => set(variable, beforePerturbation[index] + (variable.axis === "x" || variable.axis === "y" || variable.axis === "z" ? 0.01 : 1e-4) * (index % 2 ? -1 : 1)));
  const perturbedResiduals = residualVector();
  const perturbedJacobian = variables.map(variable => {
    const before = get(variable), step = variable.axis === "x" || variable.axis === "y" || variable.axis === "z" ? 1e-3 : 1e-5;
    set(variable, before + step); const plus = residualVector();
    set(variable, before - step); const minus = residualVector(); set(variable, before);
    return perturbedResiduals.map((value, index) => ((plus[index] ?? value) - (minus[index] ?? value)) / (2 * step));
  });
  const perturbedRank = matrixRank(perturbedResiduals.map((_, row) => variables.map((_, column) => perturbedJacobian[column]?.[row] || 0)));
  variables.forEach((variable, index) => set(variable, beforePerturbation[index]));
  const rankDrop = Math.max(0, perturbedRank - currentRank);
  const conditionRatio = matrixConditionRatio(rows);
  const singularity = { state: rankDrop > 0 || conditionRatio < 0.005 ? "near-singular" as const : currentRank < Math.min(variables.length, residuals.length) && degreesOfFreedom === 0 ? "indeterminate" as const : "regular" as const, currentRank, perturbedRank, rankDrop, conditionRatio };
  return {
    parts: result,
    status: {
      solved, jointCount: valid.length, movableDof: degreesOfFreedom, issues,
      residual, iterations, jacobianRank: rank, degreesOfFreedom,
      equationCount, redundantEquations, constraintState, jointDiagnostics, mechanismDiagnostics, singularity,
      ...(result.length === 2 && valid.length === 1 ? (() => {
        const expectedByKind: Partial<Record<CadJoint["kind"], number>> = { fixed: 0, revolute: 1, slider: 1, cylindrical: 2, planar: 3, ball: 3, distance: 5, screw: 1 };
        const expected = expectedByKind[valid[0].kind];
        return expected === undefined ? {} : { referenceMobility: { expected, observed: degreesOfFreedom, matches: expected === degreesOfFreedom, jointKind: valid[0].kind } };
      })() : {}),
      message: issues.length ? "برخی اتصالات به قطعات ناموجود یا اتصال خودارجاعی اشاره می‌کنند." :
        constraintState === "inconsistent" ? "مجموعه قیود به‌طور همزمان ارضا نشده است؛ اتصال‌های دارای باقیمانده بالا را بررسی کنید." :
        constraintState === "redundant" ? "حل عددی همگرا شد، اما بخشی از معادلات افزونه‌اند و باید از نظر طراحی بررسی شوند." :
        constraintState === "under-constrained" ? "حل عددی همگرا شد، اما مجموعه هنوز درجه آزادی باقی‌مانده دارد." :
        "حل عددی قیود مونتاژ همگرا شد و مجموعه نسبت به قطعه لنگر کاملاً مقید است."
    }
  };
}
export type CadSweptSamplingDiagnostics = {
  requestedSteps: number;
  usedSteps: number;
  maxSamples: number;
  capped: boolean;
  maxStepMm: number;
  maxAngularStepRad: number;
};

export function getSweptMeshSamplingDiagnostics(
  previousParts: EngineeringPart[],
  currentParts: EngineeringPart[],
  options: { maxStepMm?: number; maxAngularStepRad?: number; maxSamples?: number } = {},
): CadSweptSamplingDiagnostics {
  const previousById = new Map(previousParts.map(part => [part.id, part]));
  const common = currentParts.filter(part => previousById.has(part.id));
  const maxSamples = Math.max(1, Math.min(512, Math.floor(options.maxSamples || 256)));
  let maxPathDistance = 0, maxAngle = 0, minFeature = Infinity, maxDimensionChange = 0;
  for (const current of common) {
    const previous = previousById.get(current.id)!;
    const dx = current.x - previous.x, dy = current.y - previous.y, dz = current.z - previous.z;
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(previous.rotationX || 0, previous.rotationY || 0, previous.rotationZ || 0, "XYZ"));
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(current.rotationX || 0, current.rotationY || 0, current.rotationZ || 0, "XYZ"));
    const angle = q0.angleTo(q1);
    const radius = 0.5 * Math.max(
      Math.hypot(previous.width, previous.depth, previous.height),
      Math.hypot(current.width, current.depth, current.height),
    );
    maxPathDistance = Math.max(maxPathDistance, Math.hypot(dx, dy, dz) + angle * radius);
    maxAngle = Math.max(maxAngle, angle);
    minFeature = Math.min(minFeature, previous.width, previous.depth, previous.height, current.width, current.depth, current.height);
    maxDimensionChange = Math.max(maxDimensionChange,
      Math.abs(current.width - previous.width), Math.abs(current.depth - previous.depth), Math.abs(current.height - previous.height));
  }
  if (!common.length) return { requestedSteps: 0, usedSteps: 0, maxSamples, capped: false, maxStepMm: options.maxStepMm ?? 1, maxAngularStepRad: options.maxAngularStepRad ?? Math.PI / 36 };
  const maxStepMm = Math.max(0.1, options.maxStepMm ?? Math.max(0.5, Math.min(5, minFeature * 0.5)));
  const maxAngularStepRad = Math.max(0.005, options.maxAngularStepRad ?? Math.PI / 36);
  const requestedSteps = Math.max(1, Math.ceil(maxPathDistance / maxStepMm), Math.ceil(maxAngle / maxAngularStepRad), Math.ceil(maxDimensionChange / maxStepMm));
  const usedSteps = Math.min(maxSamples, requestedSteps);
  return { requestedSteps, usedSteps, maxSamples, capped: requestedSteps > maxSamples, maxStepMm, maxAngularStepRad };
}

export type CadMotionDriverSettings = { driverJointId: string; from: number; to: number; frameCount: number; mode: "spatial" | "planar" };
export function motionInputToSolverValue(kind: CadJoint["kind"], value: number): number {
  return kind === "revolute" || kind === "screw" ? value * Math.PI / 180 : value;
}
export function motionSolverValueToDisplay(kind: CadJoint["kind"], value: number): number {
  return kind === "revolute" || kind === "screw" ? value * 180 / Math.PI : value;
}
export type CadAssemblyToleranceSettings = { meshBroadphaseMm: number; occtDistanceMm: number; occtVolumeMm3: number; exactMotionSamples: number };
export const DEFAULT_CAD_MOTION_SETTINGS: CadMotionDriverSettings = { driverJointId: "", from: 0, to: 90, frameCount: 24, mode: "spatial" };
export const DEFAULT_CAD_ASSEMBLY_TOLERANCES: CadAssemblyToleranceSettings = { meshBroadphaseMm: 0.01, occtDistanceMm: 0.001, occtVolumeMm3: 0.001, exactMotionSamples: 12 };

export type CadMotionFrame = {
  index: number;
  driverValue: number;
  parts: EngineeringPart[];
  status: CadKinematicStatus & { residual: number; iterations: number; jacobianRank: number; degreesOfFreedom: number; motionContinuityDelta?: number; motionAngularContinuityDelta?: number; sweptSamplingDiagnostics?: CadSweptSamplingDiagnostics; motionFailure?: boolean; motionFrameState?: "solved" | "failed" | "blocked"; motionFailureIndex?: number; motionPosePreserved?: boolean; collisionPairs?: Array<{ firstId: string; secondId: string; method: "mesh-bvh" | "mesh-containment" }>; collisionCount?: number; sweptCollisionPairs?: CadSweptCollisionPair[]; degreesOfFreedomDelta?: number };
};


export type CadSweptCollisionPair = { firstId: string; secondId: string; method: "mesh-bvh" | "mesh-containment"; sampleAlpha: number };

export function selectCadMotionFramesForExactCheck(frames: CadMotionFrame[], maxSamples = 12): CadMotionFrame[] {
  const solved = frames.filter(frame => frame.status.motionFrameState === "solved" && frame.status.solved);
  if (!solved.length) return [];
  const limit = Math.max(2, Math.min(24, Math.floor(Number.isFinite(maxSamples) ? maxSamples : 12)));
  if (solved.length <= limit) return solved;
  const indexes = new Set<number>();
  for (let index = 0; index < limit; index++) indexes.add(Math.round(index * (solved.length - 1) / (limit - 1)));
  return [...indexes].sort((a,b)=>a-b).map(index=>solved[index]);
}

export function detectSweptMeshInterferences(
  previousParts: EngineeringPart[],
  currentParts: EngineeringPart[],
  options: { maxStepMm?: number; maxAngularStepRad?: number; maxSamples?: number } = {},
): CadSweptCollisionPair[] {
  const previousById = new Map(previousParts.map(part => [part.id, part]));
  const common = currentParts.filter(part => previousById.has(part.id));
  if (!common.length) return [];
  const maxSamples = Math.max(1, Math.min(512, Math.floor(options.maxSamples || 256)));
  let maxPathDistance = 0, maxAngle = 0, minFeature = Infinity, maxDimensionChange = 0;
  for (const current of common) {
    const previous = previousById.get(current.id)!;
    const dx = current.x - previous.x, dy = current.y - previous.y, dz = current.z - previous.z;
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(previous.rotationX || 0, previous.rotationY || 0, previous.rotationZ || 0, "XYZ"));
    const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(current.rotationX || 0, current.rotationY || 0, current.rotationZ || 0, "XYZ"));
    const angle = q0.angleTo(q1);
    const radius = 0.5 * Math.max(
      Math.hypot(previous.width, previous.depth, previous.height),
      Math.hypot(current.width, current.depth, current.height),
    );
    maxPathDistance = Math.max(maxPathDistance, Math.hypot(dx, dy, dz) + angle * radius);
    maxAngle = Math.max(maxAngle, angle);
    minFeature = Math.min(minFeature, previous.width, previous.depth, previous.height, current.width, current.depth, current.height);
    maxDimensionChange = Math.max(maxDimensionChange,
      Math.abs(current.width - previous.width), Math.abs(current.depth - previous.depth), Math.abs(current.height - previous.height));
  }
  const maxStepMm = Math.max(0.1, options.maxStepMm ?? Math.max(0.5, Math.min(5, minFeature * 0.5)));
  const maxAngularStepRad = Math.max(0.005, options.maxAngularStepRad ?? Math.PI / 36);
  const requestedSteps = Math.max(1, Math.ceil(maxPathDistance / maxStepMm), Math.ceil(maxAngle / maxAngularStepRad), Math.ceil(maxDimensionChange / maxStepMm));
  const steps = Math.min(maxSamples, requestedSteps);
  const collisions = new Map<string, CadSweptCollisionPair>();
  for (let index = 0; index <= steps; index++) {
    const alpha = index / steps;
    const interpolated = currentParts.map(current => {
      const previous = previousById.get(current.id);
      if (!previous) return { ...current };
      const startQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(previous.rotationX || 0, previous.rotationY || 0, previous.rotationZ || 0, "XYZ"));
      const endQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(current.rotationX || 0, current.rotationY || 0, current.rotationZ || 0, "XYZ"));
      const rotation = startQ.slerp(endQ, alpha);
      const euler = new THREE.Euler().setFromQuaternion(rotation, "XYZ");
      return {
        ...current,
        x: previous.x + (current.x - previous.x) * alpha,
        y: previous.y + (current.y - previous.y) * alpha,
        z: previous.z + (current.z - previous.z) * alpha,
        width: previous.width + (current.width - previous.width) * alpha,
        depth: previous.depth + (current.depth - previous.depth) * alpha,
        height: previous.height + (current.height - previous.height) * alpha,
        rotationX: euler.x, rotationY: euler.y, rotationZ: euler.z,
      };
    });
    for (const pair of detectMeshInterferences(interpolated)) {
      const ids = [pair.first.id, pair.second.id].sort();
      const key = ids.join("|");
      if (!collisions.has(key)) collisions.set(key, {
        firstId: pair.first.id, secondId: pair.second.id, method: pair.method, sampleAlpha: alpha,
      });
    }
  }
  return [...collisions.values()];
}

export function simulateAssemblyMotion(parts: EngineeringPart[], joints: CadJoint[], driverJointId: string, fromValue: number, toValue: number, frameCount = 24, options: { mode?: "spatial" | "planar"; synchronizedSliderRatios?: Record<string, number> } = {}): CadMotionFrame[] {
  const driver = joints.find(joint => joint.id === driverJointId);
  if (!driver) throw new Error("اتصال محرک برای شبیه‌سازی پیدا نشد.");
  if (!["revolute", "slider", "screw"].includes(driver.kind)) throw new Error("برای محرک حرکت فقط اتصال لولایی، کشویی یا پیچی پشتیبانی می‌شود.");
  if (!Number.isFinite(fromValue) || !Number.isFinite(toValue)) throw new Error("محدوده حرکت معتبر نیست.");
  if (!Number.isFinite(frameCount)) throw new Error("تعداد فریم معتبر نیست.");
  const synchronizedRatios = { ...Object.fromEntries(joints.filter(joint => joint.id !== driverJointId && joint.kind === "slider" && Number.isFinite(joint.ratio) && joint.ratio !== 0).map(joint => [joint.id, joint.ratio as number])), ...(options.synchronizedSliderRatios || {}) };
  for (const [jointId, ratio] of Object.entries(synchronizedRatios)) {
    const synchronizedJoint = joints.find(joint => joint.id === jointId);
    if (!synchronizedJoint || synchronizedJoint.kind !== "slider" || jointId === driverJointId || !Number.isFinite(ratio) || ratio === 0) {
      throw new Error("نسبت هم‌زمان‌سازی فقط برای اتصال کشویی مستقل با نسبت متناهی و غیرصفر مجاز است.");
    }
  }
  const jointIssues = validateCadJoints(parts, joints);
  if (jointIssues.length) throw new Error("حرکت به دلیل وجود اتصال نامعتبر متوقف شد: " + jointIssues.map(issue => issue.message).join(" "));
  const count = Math.max(2, Math.min(180, Math.floor(frameCount)));
  const frames: CadMotionFrame[] = [];
  let seed = parts.map(part => ({ ...part }));
  let failedAt: number | null = null;

  for (let index = 0; index < count; index++) {
    const ratio = index / (count - 1);
    const driverValue = fromValue + (toValue - fromValue) * ratio;

    // Once a frame fails, never attempt to advance from a speculative pose.
    // Remaining frames are explicitly blocked and retain the last valid pose.
    if (failedAt !== null) {
      const failedFrame = frames[failedAt];
      const blockedStatus = {
        ...failedFrame.status,
        solved: false,
        message: `این فریم به علت شکست فریم ${failedAt + 1} محاسبه نشد؛ آخرین وضعیت معتبر حفظ شده است.`,
        iterations: 0,
        motionContinuityDelta: 0,
        motionAngularContinuityDelta: 0,
        sweptSamplingDiagnostics: undefined,
        motionFailure: true,
        motionFrameState: "blocked" as const,
        motionFailureIndex: failedAt,
        motionPosePreserved: true,
        collisionPairs: [],
        collisionCount: 0,
        sweptCollisionPairs: [],
        degreesOfFreedomDelta: 0,
      };
      frames.push({ index, driverValue, parts: seed.map(part => ({ ...part })), status: blockedStatus });
      continue;
    }

    const frameJoints = joints.map(joint => joint.id === driverJointId
      ? { ...joint, value: driverValue, motionDriven: true }
      : Object.prototype.hasOwnProperty.call(synchronizedRatios, joint.id)
        ? { ...joint, value: driverValue * synchronizedRatios[joint.id], motionDriven: true }
        : joint);
    const solved = solveAssemblyKinematics(seed, frameJoints, driver.parentPartId, options);
    const continuity = index === 0 ? 0 : Math.sqrt(solved.parts.reduce((sum, part, partIndex) => {
      const previous = seed[partIndex];
      if (!previous || previous.id !== part.id) return sum;
      return sum + (part.x-previous.x)**2 + (part.y-previous.y)**2 + (part.z-previous.z)**2;
    }, 0));
    const angularContinuity = index === 0 ? 0 : Math.max(0, ...solved.parts.map((part, partIndex) => {
      const previous = seed[partIndex];
      if (!previous || previous.id !== part.id) return 0;
      const previousQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(previous.rotationX || 0, previous.rotationY || 0, previous.rotationZ || 0, "XYZ"));
      const currentQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(part.rotationX || 0, part.rotationY || 0, part.rotationZ || 0, "XYZ"));
      return previousQ.angleTo(currentQ);
    }));

    const collisionPairs = solved.status.solved
      ? detectMeshInterferences(solved.parts).map(pair => ({ firstId: pair.first.id, secondId: pair.second.id, method: pair.method }))
      : [];
    const sweptSamplingDiagnostics = index > 0 && solved.status.solved
      ? getSweptMeshSamplingDiagnostics(seed, solved.parts)
      : undefined;
    const sweptCollisionPairs = index > 0 && solved.status.solved
      ? detectSweptMeshInterferences(seed, solved.parts)
      : [];
    const degreesOfFreedomDelta = index > 0 ? solved.status.degreesOfFreedom - (frames[index - 1].status.degreesOfFreedom || 0) : 0;
    const frameStatus = {
      ...solved.status,
      motionContinuityDelta: solved.status.solved ? continuity : undefined,
      motionAngularContinuityDelta: solved.status.solved ? angularContinuity : undefined,
      sweptSamplingDiagnostics,
      collisionPairs,
      collisionCount: collisionPairs.length,
      sweptCollisionPairs,
      degreesOfFreedomDelta,
      motionFailure: !solved.status.solved,
      motionFrameState: solved.status.solved ? "solved" as const : "failed" as const,
      motionFailureIndex: solved.status.solved ? undefined : index,
      motionPosePreserved: !solved.status.solved,
    };

    if (solved.status.solved) {
      seed = solved.parts.map(part => ({ ...part }));
      frames.push({ index, driverValue, parts: seed.map(part => ({ ...part })), status: frameStatus });
    } else {
      // The numerical solver may return an unconverged candidate. Never expose
      // that candidate as a preview or an applicable project pose.
      failedAt = index;
      frames.push({ index, driverValue, parts: seed.map(part => ({ ...part })), status: frameStatus });
    }
  }
  return frames;
}

export function createExtrudedProfile(profile:CadGeometryDefinition):THREE.BufferGeometry {
  if(profile.profile.length<3)throw new Error("پروفیل اکسترود باید حداقل سه رأس داشته باشد.");
  const shape=new THREE.Shape();shape.moveTo(profile.profile[0].x,profile.profile[0].y);
  profile.profile.slice(1).forEach(p=>shape.lineTo(p.x,p.y));shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:Math.max(0.1,profile.depthMm||1),bevelEnabled:false,curveSegments:24});
  geometry.computeVertexNormals();
  if(profile.plane==="XZ")geometry.rotateX(-Math.PI/2);
  if(profile.plane==="YZ")geometry.rotateY(Math.PI/2);
  return geometry;
}
export function createRevolvedProfile(profile:CadGeometryDefinition):THREE.BufferGeometry {
  if(profile.profile.length<2)throw new Error("پروفیل دوران باید حداقل دو نقطه داشته باشد.");
  const points=profile.profile.map(p=>new THREE.Vector2(Math.max(0,p.x),p.y));
  const geometry=new THREE.LatheGeometry(points,Math.max(12,Math.min(128,profile.segments||48)));
  if(profile.plane==="XZ")geometry.rotateX(Math.PI/2);
  if(profile.plane==="YZ")geometry.rotateZ(Math.PI/2);
  geometry.computeVertexNormals();return geometry;
}
function hasInteriorVertex(target:{bvh:MeshBVH;mesh:THREE.Mesh},candidate:THREE.Mesh):boolean {
  const position=candidate.geometry.getAttribute("position");
  if(!position||position.count<4)return false;
  const inverse=target.mesh.matrixWorld.clone().invert();
  const direction=new THREE.Vector3(1,0.371390676,0.173205081).normalize();
  const stride=Math.max(1,Math.floor(position.count/48));
  for(let i=0;i<position.count;i+=stride){
    const point=new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(candidate.matrixWorld).applyMatrix4(inverse);
    const ray=new THREE.Ray(point,direction);
    const hits=target.bvh.raycast(ray,THREE.DoubleSide).filter(hit=>hit.distance>1e-6).sort((x,y)=>x.distance-y.distance);
    let unique=0,lastDistance=-Infinity;
    for(const hit of hits){if(Math.abs(hit.distance-lastDistance)>1e-5){unique++;lastDistance=hit.distance;}}
    if(unique%2===1)return true;
  }
  return false;
}
export function detectMeshInterferences(parts:EngineeringPart[],toleranceMm=0.01):Array<{first:EngineeringPart;second:EngineeringPart;method:"mesh-bvh"|"mesh-containment"}> {
  const result:Array<{first:EngineeringPart;second:EngineeringPart;method:"mesh-bvh"|"mesh-containment"}>=[];
  const candidates=parts.filter(part=>part.kind!=="shaft"&&part.width>0&&part.depth>0&&part.height>0);
  const meshes=candidates.map(part=>{
    let geometry:THREE.BufferGeometry;
    if(part.occtMesh?.positions?.length&&part.occtMesh.indices?.length){
      const source=part.occtMesh.positions,normals=part.occtMesh.normals,positions=new Float32Array(source.length),mappedNormals=new Float32Array(normals.length),indices=Uint32Array.from(part.occtMesh.indices);
      for(let i=0;i<source.length;i+=3){positions[i]=source[i];positions[i+1]=source[i+2];positions[i+2]=source[i+1];mappedNormals[i]=normals[i];mappedNormals[i+1]=normals[i+2];mappedNormals[i+2]=normals[i+1];}
      for(let i=0;i+2<indices.length;i+=3){const swap=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=swap;}
      geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));geometry.setAttribute("normal",new THREE.BufferAttribute(mappedNormals,3));geometry.setIndex(new THREE.BufferAttribute(indices,1));geometry.computeBoundingBox();
      const center=geometry.boundingBox?.getCenter(new THREE.Vector3())||new THREE.Vector3(),size=geometry.boundingBox?.getSize(new THREE.Vector3())||new THREE.Vector3(1,1,1);
      geometry.translate(-center.x,-center.y,-center.z);geometry.scale(part.width/Math.max(size.x,.001),part.height/Math.max(size.y,.001),part.depth/Math.max(size.z,.001));
    }else{
      geometry=part.cadGeometry?(part.cadGeometry.kind==="extrude"?createExtrudedProfile(part.cadGeometry):createRevolvedProfile(part.cadGeometry)):new THREE.BoxGeometry(part.width,part.height,part.depth);
      geometry.computeBoundingBox();
      if(part.cadGeometry){const center=geometry.boundingBox?.getCenter(new THREE.Vector3())||new THREE.Vector3();geometry.translate(-center.x,-center.y,-center.z);geometry.computeBoundingBox();}
    }
    const mesh=new THREE.Mesh(geometry);
    mesh.position.set(part.x+part.width/2,part.z+part.height/2,part.y+part.depth/2);
    // Engineering coordinates are X/Y/Z = longitudinal/lateral/vertical,
    // while Three.js scene coordinates are X/Z/Y. Conjugate model rotations
    // by the same axis swap used by EngineeringViewport before BVH checks.
    const modelQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(part.rotationX||0,part.rotationY||0,part.rotationZ||0,"XYZ"));
    const axisSwap = new THREE.Matrix4().set(1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,1);
    const sceneMatrix = axisSwap.clone().multiply(new THREE.Matrix4().makeRotationFromQuaternion(modelQuaternion)).multiply(axisSwap);
    mesh.quaternion.setFromRotationMatrix(sceneMatrix).normalize();
    mesh.updateMatrixWorld(true);
    const worldBounds=new THREE.Box3().setFromObject(mesh);
    return {part,mesh,bvh:new MeshBVH(geometry),worldBounds};
  });
  const tolerance=Math.max(0,toleranceMm);
  const broadphase=meshes.sort((a,b)=>a.worldBounds.min.x-b.worldBounds.min.x);
  for(let i=0;i<broadphase.length;i++)for(let j=i+1;j<broadphase.length;j++){
    const first=broadphase[i],second=broadphase[j];
    if(second.worldBounds.min.x>first.worldBounds.max.x+tolerance)break;
    if(!first.worldBounds.clone().expandByScalar(tolerance).intersectsBox(second.worldBounds))continue;
    const relative=first.mesh.matrixWorld.clone().invert().multiply(second.mesh.matrixWorld);
    const surfaceHit=first.bvh.intersectsGeometry(second.mesh.geometry,relative);
    const contained=!surfaceHit&&(hasInteriorVertex(first,second.mesh)||hasInteriorVertex(second,first.mesh));
    const intentionalAssemblyAttachment = first.part.attachmentPartId === second.part.id || second.part.attachmentPartId === first.part.id;
    if((surfaceHit||contained) && !intentionalAssemblyAttachment)result.push({first:first.part,second:second.part,method:surfaceHit?"mesh-bvh":"mesh-containment"});
  }
  meshes.forEach(item=>item.mesh.geometry.dispose());
  return result;
}
export function sampleSketchEntity(entity:{kind:"polyline"|"circle"|"ellipse"|"arc"|"spline";points:CadPoint[];radius?:number;minorRadius?:number;startAngleRad?:number;endAngleRad?:number;degree?:number;weights?:number[];knots?:number[];closed?:boolean},segments=64):CadPoint[] {
  if(entity.kind==="polyline")return entity.points.map(p=>({...p}));
  if(entity.kind==="circle"||entity.kind==="ellipse"){const c=entity.points[0]||{x:0,y:0},rx=entity.radius||1,ry=entity.kind==="ellipse"?(entity.minorRadius||rx):rx;return Array.from({length:Math.max(16,segments)},(_,i)=>({x:c.x+Math.cos(i*Math.PI*2/Math.max(16,segments))*rx,y:c.y+Math.sin(i*Math.PI*2/Math.max(16,segments))*ry}));}
  if(entity.kind==="arc")return sampleArcCurve(entity as import("./sketchCurves").SketchCurveDefinition,segments);
  const rational=sampleRationalBSpline(entity as import("./sketchCurves").SketchCurveDefinition,segments);if(rational)return rational;
  const pts=entity.points;if(pts.length<2)return pts.map(p=>({...p}));const count=Math.max(16,segments),out:CadPoint[]=[];const at=(i:number)=>pts[Math.max(0,Math.min(pts.length-1,i))];for(let j=0;j<=count;j++){const t=j/count*(pts.length-1),i=Math.floor(t),u=t-i,p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2),u2=u*u,u3=u2*u;out.push({x:.5*((2*p1.x)+(-p0.x+p2.x)*u+(2*p0.x-5*p1.x+4*p2.x-p3.x)*u2+(-p0.x+3*p1.x-3*p2.x+p3.x)*u3),y:.5*((2*p1.y)+(-p0.y+p2.y)*u+(2*p0.y-5*p1.y+4*p2.y-p3.y)*u2+(-p0.y+3*p1.y-3*p2.y+p3.y)*u3)});}return out;
}
export function sketchEntityToProfile(entity:{kind:"polyline"|"circle"|"ellipse"|"arc"|"spline";points:CadPoint[];radius?:number;minorRadius?:number;startAngleRad?:number;endAngleRad?:number;degree?:number;weights?:number[];closed?:boolean},operation:"extrude"|"revolve"):CadPoint[] {
  const profile=sampleSketchEntity(entity,96);
  return operation==="revolve"?profile.map(p=>({x:Math.abs(p.x-300),y:180-p.y})):profile;
}
export function refreshSketchDrivenParts<T extends EngineeringPart & {cadGeometry?:CadGeometryDefinition}>(parts:T[],sketches:Array<{id:string;entities:Array<{id:string;kind:"polyline"|"circle"|"ellipse"|"arc"|"spline";points:CadPoint[];radius?:number;minorRadius?:number;startAngleRad?:number;endAngleRad?:number;degree?:number;weights?:number[];knots?:number[];closed?:boolean}>}>):T[] {
  const byId=new Map(sketches.map(s=>[s.id,s]));
  return parts.map(part=>{
    const definition=part.cadGeometry;if(!definition?.sourceSketchId)return part;
    const sketch=byId.get(definition.sourceSketchId);const entity=sketch?.entities.slice().reverse().find(e=>e.closed);
    if(!entity)return part;
    const profile=sketchEntityToProfile(entity,definition.kind);
    const valid=validateClosedProfile(profile);if(!valid.valid)return part;
    const xs=profile.map(p=>p.x),ys=profile.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const radial=Math.max(1,...xs.map(x=>Math.abs(x)));
    const width=definition.kind==="revolve"?radial*2:Math.max(1,maxX-minX);
    const depth=definition.kind==="revolve"?radial*2:definition.plane==="XY"?Math.max(1,maxY-minY):Math.max(1,definition.depthMm||100);
    const height=definition.kind==="revolve"?Math.max(1,maxY-minY):definition.plane==="XY"?Math.max(1,definition.depthMm||100):Math.max(1,maxY-minY);
    return {...part,width,depth,height,cadGeometry:{...definition,profile}};
  });
}
export function validateClosedProfile(points:CadPoint[]):{valid:boolean;area:number;message:string} {
  if(points.length<3)return {valid:false,area:0,message:"پروفیل باید حداقل سه رأس داشته باشد."};
  let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-b.x*a.y;}
  area=Math.abs(area)/2;
  if(area<1e-6)return {valid:false,area,message:"مساحت پروفیل صفر یا بسیار کوچک است."};
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    if(Math.abs(i-j)<=1||(i===0&&j===points.length-1))continue;
    const a=points[i],b=points[(i+1)%points.length],c=points[j],d=points[(j+1)%points.length];
    const orient=(p:CadPoint,q:CadPoint,r:CadPoint)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
    if(orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0)return {valid:false,area,message:"پروفیل خودمتقاطع است و قابل تبدیل به حجم نیست."};
  }
  return {valid:true,area,message:"پروفیل بسته و از نظر پایه هندسی معتبر است."};
}
