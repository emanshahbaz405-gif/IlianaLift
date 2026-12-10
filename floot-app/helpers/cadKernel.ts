import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import type { EngineeringPart } from "./engineeringProjectModel";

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
export type CadDimension = { id: string; entityId: string; kind: "length" | "radius" | "diameter"; value: number; driving: boolean };
export type CadJoint = {
  id: string;
  kind: "fixed" | "revolute" | "slider" | "distance" | "cylindrical" | "screw" | "gear" | "belt" | "planar" | "ball";
  parentPartId: string;
  childPartId: string;
  offset: { x: number; y: number; z: number };
  axis: "x" | "y" | "z";
  value?: number;
  secondaryValue?: number;
  tertiaryValue?: number;
  ratio?: number;
  pitchMm?: number;
  rotationOffset?: { x: number; y: number; z: number };
  motionDriven?: boolean;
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
};
export type CadKernelSketch = {
  id: string; name: string; plane: "XY" | "XZ" | "YZ"; offsetMm?: number;
  entities: Array<{ id: string; kind: "polyline" | "circle" | "ellipse"; points: CadPoint[]; radius?: number; minorRadius?: number; dimensionMm?: number }>;
  constraints: Array<{ id: string; kind: string; entityIds: string[]; value?: number; reference?: { points: CadPoint[]; radius?: number; minorRadius?: number } }>;
  dimensions?: CadDimension[];
  solverStatus?: CadSolveStatus;
};
type Variable = { entityId: string; pointIndex: number; axis: "x" | "y" | "radius" | "minorRadius" };
const cloneSketch = <T extends CadKernelSketch>(sketch: T): T => ({
  ...sketch,
  entities: sketch.entities.map(e => ({ ...e, points: e.points.map(p => ({ ...p })) })),
  constraints: sketch.constraints.map(c => ({ ...c })),
  dimensions: (sketch.dimensions || []).map(d => ({ ...d })),
});
const distance = (a: CadPoint, b: CadPoint) => Math.hypot(b.x-a.x,b.y-a.y);
const last = (e: CadKernelSketch["entities"][number]) => e.points.length-1;
function constraintResiduals(sketch: CadKernelSketch): number[] {
  const byId = new Map(sketch.entities.map(entity => [entity.id, entity]));
  const values: number[] = [];
  const endpoints = (entity: CadKernelSketch["entities"][number]) =>
    entity.kind === "polyline" && entity.points.length >= 2
      ? [entity.points[0], entity.points[entity.points.length - 1]] as const
      : null;
  for (const constraint of sketch.constraints) {
    const first = byId.get(constraint.entityIds[0]);
    const second = byId.get(constraint.entityIds[1]);
    if (!first) { values.push(1e3); continue; }
    const firstEnds = endpoints(first);
    const secondEnds = second ? endpoints(second) : null;
    const start = first.points[0];
    const finish = first.points[first.points.length - 1];
    const length = firstEnds ? distance(firstEnds[0], firstEnds[1]) : 0;
    switch (constraint.kind) {
      case "horizontal":
        values.push(firstEnds ? firstEnds[1].y - firstEnds[0].y : 1e3);
        break;
      case "vertical":
        values.push(firstEnds ? firstEnds[1].x - firstEnds[0].x : 1e3);
        break;
      case "coincident":
        if (second) values.push(finish.x - second.points[0].x, finish.y - second.points[0].y);
        else values.push(1e3);
        break;
      case "concentric":
        if ((first.kind === "circle" || first.kind === "ellipse") && (second?.kind === "circle" || second?.kind === "ellipse"))
          values.push(start.x - second.points[0].x, start.y - second.points[0].y);
        else values.push(1e3);
        break;
      case "parallel":
        if (firstEnds && secondEnds) {
          const [p, q] = firstEnds, [r, t] = secondEnds;
          values.push(((q.x-p.x)*(t.y-r.y)-(q.y-p.y)*(t.x-r.x)) / Math.max(1e-9, length*distance(r,t)));
        } else values.push(1e3);
        break;
      case "perpendicular":
        if (firstEnds && secondEnds) {
          const [p, q] = firstEnds, [r, t] = secondEnds;
          values.push(((q.x-p.x)*(t.x-r.x)+(q.y-p.y)*(t.y-r.y)) / Math.max(1e-9, length*distance(r,t)));
        } else values.push(1e3);
        break;
      case "equal":
      case "equal-radius":
        if (second && (first.kind === "circle" || first.kind === "ellipse") && (second.kind === "circle" || second.kind === "ellipse"))
          values.push((first.radius || 0) - (second.radius || 0));
        else if (firstEnds && secondEnds)
          values.push(length - distance(secondEnds[0], secondEnds[1]));
        else values.push(1e3);
        break;
      case "tangent": {
        const circle = first.kind === "circle" ? first : second?.kind === "circle" ? second : undefined;
        const line = first.kind === "polyline" ? first : second?.kind === "polyline" ? second : undefined;
        const lineEnds = line ? endpoints(line) : null;
        if (circle && lineEnds) {
          const [p, q] = lineEnds, center = circle.points[0];
          const dx = q.x-p.x, dy = q.y-p.y, lineLength = Math.hypot(dx,dy);
          values.push(lineLength > 1e-9 ? Math.abs(dx*(p.y-center.y)-(p.x-center.x)*dy)/lineLength-(circle.radius||0) : 1e3);
        } else values.push(1e3);
        break;
      }
      case "horizontal-distance":
        values.push(firstEnds ? (firstEnds[1].x-firstEnds[0].x) - (constraint.value || 0) : 1e3);
        break;
      case "vertical-distance":
        values.push(firstEnds ? (firstEnds[1].y-firstEnds[0].y) - (constraint.value || 0) : 1e3);
        break;
      case "angle":
        if(firstEnds&&secondEnds){const a=Math.atan2(firstEnds[1].y-firstEnds[0].y,firstEnds[1].x-firstEnds[0].x),b=Math.atan2(secondEnds[1].y-secondEnds[0].y,secondEnds[1].x-secondEnds[0].x),target=(constraint.value||90)*Math.PI/180;let d=(b-a)-target;while(d>Math.PI)d-=2*Math.PI;while(d< -Math.PI)d+=2*Math.PI;values.push(d);}
        else values.push(1e3);
        break;
      case "midpoint":
        if(firstEnds&&second)values.push((firstEnds[0].x+firstEnds[1].x)/2-second.points[0].x,(firstEnds[0].y+firstEnds[1].y)/2-second.points[0].y);
        else values.push(1e3);
        break;
      case "point-on-line":
        if(firstEnds&&second){const [p,q]=firstEnds,point=second.points[0],dx=q.x-p.x,dy=q.y-p.y;values.push((dx*(point.y-p.y)-dy*(point.x-p.x))/Math.max(1e-9,Math.hypot(dx,dy)));}
        else values.push(1e3);
        break;
      case "distance":
        values.push(firstEnds ? length - (constraint.value || 0) : 1e3);
        break;
      case "radius":
        values.push(first.kind === "circle" || first.kind === "ellipse" ? (first.radius || 0) - (constraint.value || 0) : 1e3);
        break;
      case "minor-radius":
        values.push(first.kind === "ellipse" ? (first.minorRadius || 0) - (constraint.value || 0) : 1e3);
        break;
      case "ellipse-ratio":
        values.push(first.kind === "ellipse" && (first.radius || 0) > 1e-9 ? (first.minorRadius || 0) / (first.radius || 1) - (constraint.value || 0) : 1e3);
        break;
      case "point-on-ellipse": {
        const ellipse = first.kind === "ellipse" ? first : second?.kind === "ellipse" ? second : undefined;
        const pointEntity = ellipse === first ? second : first;
        if (ellipse && pointEntity?.points[0]) {
          const center = ellipse.points[0], rx = Math.max(1e-9, ellipse.radius || 0), ry = Math.max(1e-9, ellipse.minorRadius || 0);
          values.push(((pointEntity.points[0].x-center.x)/rx)**2 + ((pointEntity.points[0].y-center.y)/ry)**2 - 1);
        } else values.push(1e3);
        break;
      }
      case "fixed": {
        const reference = constraint.reference;
        if (!reference || reference.points.length !== first.points.length) { values.push(1e3); break; }
        first.points.forEach((point,index) => { values.push(point.x-reference.points[index].x, point.y-reference.points[index].y); });
        if (reference.radius !== undefined) values.push((first.radius || 0)-reference.radius);
        if (reference.minorRadius !== undefined) values.push((first.minorRadius || 0)-reference.minorRadius);
        break;
      }
      case "point-on-circle": {
        const circle = first.kind === "circle" ? first : second?.kind === "circle" ? second : undefined;
        const pointEntity = circle === first ? second : first;
        if (circle && pointEntity?.points[0]) values.push(distance(circle.points[0], pointEntity.points[0]) - (circle.radius || 0));
        else values.push(1e3);
        break;
      }
      default:
        values.push(1e3);
    }
  }
  for (const dimension of sketch.dimensions || []) {
    if (!dimension.driving) continue;
    const entity = byId.get(dimension.entityId);
    if (!entity) { values.push(1e3); continue; }
    if (dimension.kind === "radius" || dimension.kind === "diameter") {
      if (entity.kind !== "circle") { values.push(1e3); continue; }
      const radius = entity.radius || 0;
      values.push((dimension.kind === "diameter" ? radius * 2 : radius) - dimension.value);
    } else {
      const line = endpoints(entity);
      values.push(line ? distance(line[0], line[1]) - dimension.value : 1e3);
    }
  }
  return values;
}
function solveLinear(a:number[][],b:number[]):number[] {
  const n=b.length, m=a.map((r,i)=>[...r,b[i]]);
  for(let col=0;col<n;col++){
    let pivot=col; for(let r=col+1;r<n;r++) if(Math.abs(m[r][col])>Math.abs(m[pivot][col])) pivot=r;
    if(Math.abs(m[pivot][col])<1e-12) continue;
    [m[col],m[pivot]]=[m[pivot],m[col]];
    const d=m[col][col]; for(let j=col;j<=n;j++)m[col][j]/=d;
    for(let r=0;r<n;r++) if(r!==col){const f=m[r][col];for(let j=col;j<=n;j++)m[r][j]-=f*m[col][j];}
  }
  return m.map((r,i)=>Math.abs(r[i])<1e-10?0:r[n]);
}
function matrixRank(input:number[][],epsilon=1e-7):number {
  if(!input.length||!input[0]?.length)return 0;
  const a=input.map(r=>[...r]);let rank=0,row=0;
  for(let col=0;col<a[0].length&&row<a.length;col++){
    let pivot=row;for(let r=row+1;r<a.length;r++)if(Math.abs(a[r][col])>Math.abs(a[pivot][col]))pivot=r;
    if(Math.abs(a[pivot][col])<epsilon)continue;
    [a[row],a[pivot]]=[a[pivot],a[row]];
    const v=a[row][col];for(let j=col;j<a[row].length;j++)a[row][j]/=v;
    for(let r=0;r<a.length;r++)if(r!==row){const f=a[r][col];for(let j=col;j<a[r].length;j++)a[r][j]-=f*a[row][j];}
    rank++;row++;
  }
  return rank;
}
export function solveSketchNumerically<T extends CadKernelSketch>(source:T,maxIterations=80,tolerance=1e-5):T {
  const sketch=cloneSketch(source);
  const vars:Variable[]=[];
  for(const e of sketch.entities){e.points.forEach((_,i)=>{vars.push({entityId:e.id,pointIndex:i,axis:"x"},{entityId:e.id,pointIndex:i,axis:"y"});});if(e.kind==="circle")vars.push({entityId:e.id,pointIndex:0,axis:"radius"});if(e.kind==="ellipse")vars.push({entityId:e.id,pointIndex:0,axis:"radius"},{entityId:e.id,pointIndex:0,axis:"minorRadius"});}
  const byId=new Map(sketch.entities.map(e=>[e.id,e]));
  const get=(v:Variable)=>{const e=byId.get(v.entityId)!;return v.axis==="radius"?(e.radius||0):v.axis==="minorRadius"?(e.minorRadius||0):e.points[v.pointIndex][v.axis];};
  const set=(v:Variable,n:number)=>{const e=byId.get(v.entityId)!;if(v.axis==="radius")e.radius=Math.max(1e-8,n);else if(v.axis==="minorRadius")e.minorRadius=Math.max(1e-8,Math.min(e.radius||n,n));else e.points[v.pointIndex][v.axis]=n;};
  let residuals=constraintResiduals(sketch), residual=Math.sqrt(residuals.reduce((s,v)=>s+v*v,0)),iteration=0,jacobian:number[][]=[];
  const baseValues=vars.map(get);
  for(iteration=0;iteration<maxIterations&&residual>tolerance&&vars.length&&residuals.length;iteration++){
    const eps=1e-4;jacobian=vars.map(v=>{
      const old=get(v);set(v,old+eps);const shifted=constraintResiduals(sketch);set(v,old);
      return residuals.map((r,i)=>((shifted[i]??r)-r)/eps);
    });
    const jt=vars.map((_,i)=>residuals.reduce((s,r,j)=>s+jacobian[i][j]*r,0));
    const normal=vars.map((_,i)=>vars.map((_,k)=>residuals.reduce((s,_r,j)=>s+jacobian[i][j]*jacobian[k][j],0)+(i===k?1e-6:0)));
    const delta=solveLinear(normal,jt.map(v=>-v));
    const before=vars.map(get);let accepted=false,step=1;
    for(let attempt=0;attempt<8;attempt++,step*=0.5){
      vars.forEach((v,i)=>set(v,before[i]+Math.max(-1000,Math.min(1000,delta[i]*step))));
      const next=constraintResiduals(sketch),nextNorm=Math.sqrt(next.reduce((s,v)=>s+v*v,0));
      if(nextNorm<residual){residuals=next;residual=nextNorm;accepted=true;break;}
    }
    if(!accepted){vars.forEach((v,i)=>set(v,before[i]));break;}
  }
  residuals=constraintResiduals(sketch);residual=Math.sqrt(residuals.reduce((s,v)=>s+v*v,0));
  const eps=1e-4;
  jacobian=vars.map(v=>{const old=get(v);set(v,old+eps);const shifted=constraintResiduals(sketch);set(v,old);return residuals.map((r,i)=>((shifted[i]??r)-r)/eps);});
  const rows=residuals.map((_,i)=>vars.map((_,j)=>jacobian[j][i]));
  const rank=matrixRank(rows),dof=Math.max(0,vars.length-rank),converged=residual<=tolerance;
  const state:CadSolveStatus["state"]=!converged?"inconsistent":rows.length>rank?"over-constrained":dof===0?"fully-constrained":"under-constrained";
  const messages={ "under-constrained":"قیود حل شده‌اند؛ مدل هنوز درجات آزادی دارد.", "fully-constrained":"مدل با تلرانس عددی کاملاً مقید شده است.", "over-constrained":"مدل حل شده اما قیود افزونه/بیش‌ازحد تعریف شده‌اند؛ بازبینی توصیه می‌شود.", "inconsistent":"قیود متناقض یا ناسازگارند؛ حل‌گر به باقیمانده قابل قبول نرسید." };
  return {...sketch,solverStatus:{state,converged,degreesOfFreedom:dof,equationCount:rows.length,jacobianRank:rank,residual,iterations:iteration,message:messages[state]}} as T;
}
export type CadJointIssue = { jointId: string; code: "missing-part" | "self-link" | "duplicate-parent" | "cycle"; message: string };

export function validateCadJoints(parts: EngineeringPart[], joints: CadJoint[]): CadJointIssue[] {
  const partIds = new Set(parts.map(part => part.id));
  const parentByChild = new Map<string, string>();
  const accepted: CadJoint[] = [];
  const issues: CadJointIssue[] = [];
  const hasPath = (from: string, target: string): boolean => {
    const stack = [from], seen = new Set<string>();
    while (stack.length) {
      const current = stack.pop()!;
      if (current === target) return true;
      if (seen.has(current)) continue;
      seen.add(current);
      accepted.filter(joint => joint.parentPartId === current).forEach(joint => stack.push(joint.childPartId));
    }
    return false;
  };
  for (const joint of joints) {
    if (!partIds.has(joint.parentPartId) || !partIds.has(joint.childPartId)) {
      issues.push({ jointId: joint.id, code: "missing-part", message: "قطعه والد یا فرزند اتصال در مدل موجود نیست." });
      continue;
    }
    if (joint.parentPartId === joint.childPartId) {
      issues.push({ jointId: joint.id, code: "self-link", message: "یک قطعه نمی‌تواند به خودش متصل شود." });
      continue;
    }
    if (parentByChild.has(joint.childPartId)) {
      issues.push({ jointId: joint.id, code: "duplicate-parent", message: "برای این قطعه بیش از یک اتصال والد تعریف شده است." });
      continue;
    }
    if (hasPath(joint.childPartId, joint.parentPartId)) {
      issues.push({ jointId: joint.id, code: "cycle", message: "این اتصال چرخه‌ای در گراف مونتاژ ایجاد می‌کند." });
      continue;
    }
    parentByChild.set(joint.childPartId, joint.parentPartId);
    accepted.push(joint);
  }
  return issues;
}

export type CadKinematicStatus = { solved: boolean; jointCount: number; movableDof: number; issues: CadJointIssue[]; message: string };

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
      const parentEuler = new THREE.Euler().setFromQuaternion(parentQ, "XYZ");
      const parentAngle = joint.axis === "x" ? parentEuler.x : joint.axis === "y" ? parentEuler.y : parentEuler.z;
      const ratio = Number.isFinite(joint.ratio) ? Number(joint.ratio) : 1;
      childQ = new THREE.Quaternion().setFromAxisAngle(axis, -ratio * parentAngle + (joint.value || 0)).multiply(localRotation);
    }
    child.x = childPosition.x; child.y = childPosition.y; child.z = childPosition.z;
    const euler = new THREE.Euler().setFromQuaternion(childQ, "XYZ");
    child.rotationX = euler.x; child.rotationY = euler.y; child.rotationZ = euler.z;
  }
  return result;
}

export function solveAssemblyKinematics(parts: EngineeringPart[], joints: CadJoint[]): { parts: EngineeringPart[]; status: CadKinematicStatus & { residual: number; iterations: number; jacobianRank: number; degreesOfFreedom: number } } {
  const result = parts.map(part => ({ ...part }));
  if (!result.length) return { parts: result, status: { solved: true, jointCount: 0, movableDof: 0, issues: [], residual: 0, iterations: 0, jacobianRank: 0, degreesOfFreedom: 0, message: "مونتاژ خالی است." } };
  const byId = new Map(result.map(part => [part.id, part]));
  const issues: CadJointIssue[] = [];
  const valid = joints.filter(joint => {
    if (!byId.has(joint.parentPartId) || !byId.has(joint.childPartId)) {
      issues.push({ jointId: joint.id, code: "missing-part", message: "قطعه والد یا فرزند اتصال در مدل موجود نیست." });
      return false;
    }
    if (joint.parentPartId === joint.childPartId) {
      issues.push({ jointId: joint.id, code: "self-link", message: "یک قطعه نمی‌تواند به خودش متصل شود." });
      return false;
    }
    return true;
  });
  const rootId = result[0].id;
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
  const residualVector = (): number[] => {
    const values: number[] = [];
    for (const joint of valid) {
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
      const delta = new THREE.Vector3(child.x, child.y, child.z).sub(target);
      if (joint.kind === "distance") values.push(new THREE.Vector3(child.x - parent.x, child.y - parent.y, child.z - parent.z).length() - (joint.value || 0));
      else if (joint.kind === "planar") values.push(delta.dot(worldAxis));
      else if (joint.kind === "cylindrical") {
        const u = basisU.clone().applyQuaternion(parentQ), v = basisV.clone().applyQuaternion(parentQ);
        values.push(delta.dot(u), delta.dot(v));
      } else values.push(delta.x, delta.y, delta.z);

      if (["fixed", "slider"].includes(joint.kind)) {
        const localRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(joint.rotationOffset?.x || 0, joint.rotationOffset?.y || 0, joint.rotationOffset?.z || 0, "XYZ"));
        const targetRotation = parentQ.clone().multiply(localRotation);
        const difference = targetRotation.invert().multiply(childQ).normalize();
        values.push(difference.x * 200, difference.y * 200, difference.z * 200);
      } else if (["revolute", "cylindrical", "screw", "planar", "gear", "belt"].includes(joint.kind)) {
        const childAxis = localAxis.clone().applyQuaternion(childQ).normalize();
        const alignment = new THREE.Vector3().crossVectors(worldAxis, childAxis);
        values.push(alignment.x * 200, alignment.y * 200, alignment.z * 200);
        if (joint.kind === "gear" || joint.kind === "belt" || joint.kind === "screw") {
          const relative = parentQ.clone().invert().multiply(childQ).normalize();
          const projection = new THREE.Vector3(relative.x, relative.y, relative.z).dot(localAxis);
          const childAngle = 2 * Math.atan2(projection, relative.w);
          if (joint.kind === "gear" || joint.kind === "belt") {
            const parentEuler = new THREE.Euler().setFromQuaternion(parentQ, "XYZ");
            const parentAngle = joint.axis === "x" ? parentEuler.x : joint.axis === "y" ? parentEuler.y : parentEuler.z;
            const ratio = Number.isFinite(joint.ratio) ? Number(joint.ratio) : 1;
            values.push((childAngle + ratio * parentAngle - (joint.value || 0)) * 100);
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
  const maxIterations = 45, tolerance = 0.05, epsilon = 1e-4;
  for (; iterations < maxIterations && residual > tolerance && variables.length && residuals.length; iterations++) {
    jacobian = variables.map(variable => {
      const before = get(variable);
      set(variable, before + epsilon);
      const shifted = residualVector();
      set(variable, before);
      return residuals.map((value, index) => ((shifted[index] ?? value) - value) / epsilon);
    });
    const gradient = variables.map((_, i) => residuals.reduce((sum, value, j) => sum + jacobian[i][j] * value, 0));
    const normal = variables.map((_, i) => variables.map((_, k) =>
      residuals.reduce((sum, _value, j) => sum + jacobian[i][j] * jacobian[k][j], 0) + (i === k ? 1e-3 : 0)
    ));
    const delta = solveLinear(normal, gradient.map(value => -value));
    const before = variables.map(get);
    let accepted = false, scale = 1;
    for (let attempt = 0; attempt < 9; attempt++, scale *= .5) {
      variables.forEach((variable, index) => {
        const limit = variable.axis === "x" || variable.axis === "y" || variable.axis === "z" ? 500 : .35;
        set(variable, before[index] + Math.max(-limit, Math.min(limit, (delta[index] || 0) * scale)));
      });
      const next = residualVector(), nextNorm = norm(next);
      if (nextNorm < residual) { residuals = next; residual = nextNorm; accepted = true; break; }
    }
    if (!accepted) { variables.forEach((variable, index) => set(variable, before[index])); break; }
  }
  residuals = residualVector(); residual = norm(residuals);
  jacobian = variables.map(variable => {
    const before = get(variable); set(variable, before + epsilon);
    const shifted = residualVector(); set(variable, before);
    return residuals.map((value, index) => ((shifted[index] ?? value) - value) / epsilon);
  });
  const rows = residuals.map((_, row) => variables.map((_, column) => jacobian[column]?.[row] || 0));
  const rank = matrixRank(rows), degreesOfFreedom = Math.max(0, variables.length - rank);
  const solved = issues.length === 0 && residual <= tolerance;
  return {
    parts: result,
    status: {
      solved, jointCount: valid.length, movableDof: degreesOfFreedom, issues,
      residual, iterations, jacobianRank: rank, degreesOfFreedom,
      message: issues.length ? "برخی اتصالات به قطعات ناموجود یا اتصال خودارجاعی اشاره می‌کنند." :
        solved ? "حل عددی قیود مونتاژ همگرا شد؛ چرخه‌ها و چند اتصال روی یک قطعه در دستگاه معادلات لحاظ شدند." :
        "حل‌گر به تلرانس همگرایی نرسید؛ مقدار باقیمانده و وضعیت قیود باید بازبینی شود."
    }
  };
}
export type CadMotionFrame = {
  index: number;
  driverValue: number;
  parts: EngineeringPart[];
  status: CadKinematicStatus & { residual: number; iterations: number; jacobianRank: number; degreesOfFreedom: number };
};

export function simulateAssemblyMotion(parts: EngineeringPart[], joints: CadJoint[], driverJointId: string, fromValue: number, toValue: number, frameCount = 24): CadMotionFrame[] {
  const driver = joints.find(joint => joint.id === driverJointId);
  if (!driver) throw new Error("اتصال محرک برای شبیه‌سازی پیدا نشد.");
  if (!["revolute", "slider", "screw"].includes(driver.kind)) throw new Error("برای محرک حرکت فقط اتصال لولایی، کشویی یا پیچی پشتیبانی می‌شود.");
  if (!Number.isFinite(fromValue) || !Number.isFinite(toValue)) throw new Error("محدوده حرکت معتبر نیست.");
  const count = Math.max(2, Math.min(180, Math.floor(frameCount)));
  const frames: CadMotionFrame[] = [];
  let seed = parts.map(part => ({ ...part }));
  for (let index = 0; index < count; index++) {
    const ratio = index / (count - 1);
    const driverValue = fromValue + (toValue - fromValue) * ratio;
    const frameJoints = joints.map(joint => joint.id === driverJointId
      ? { ...joint, value: driverValue, motionDriven: joint.kind === "revolute" }
      : joint);
    const solved = solveAssemblyKinematics(seed, frameJoints);
    frames.push({ index, driverValue, parts: solved.parts.map(part => ({ ...part })), status: solved.status });
    seed = solved.parts;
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
    mesh.rotation.set(part.rotationX||0,part.rotationY||0,part.rotationZ||0);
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
    if(surfaceHit||contained)result.push({first:first.part,second:second.part,method:surfaceHit?"mesh-bvh":"mesh-containment"});
  }
  meshes.forEach(item=>item.mesh.geometry.dispose());
  return result;
}
export function sketchEntityToProfile(entity:{kind:"polyline"|"circle"|"ellipse";points:CadPoint[];radius?:number;minorRadius?:number},operation:"extrude"|"revolve"):CadPoint[] {
  let profile:CadPoint[];
  if(entity.kind==="circle"||entity.kind==="ellipse"){
    const center=entity.points[0],rx=entity.radius||1,ry=entity.kind==="ellipse"?(entity.minorRadius||rx):rx;
    profile=Array.from({length:64},(_,i)=>({x:center.x+Math.cos(i*Math.PI/32)*rx,y:center.y+Math.sin(i*Math.PI/32)*ry}));
  } else profile=entity.points.map(p=>({...p}));
  return operation==="revolve"?profile.map(p=>({x:Math.abs(p.x-300),y:180-p.y})):profile;
}
export function refreshSketchDrivenParts<T extends EngineeringPart & {cadGeometry?:CadGeometryDefinition}>(parts:T[],sketches:Array<{id:string;entities:Array<{id:string;kind:"polyline"|"circle"|"ellipse";points:CadPoint[];radius?:number;minorRadius?:number;closed?:boolean}>}>):T[] {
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
