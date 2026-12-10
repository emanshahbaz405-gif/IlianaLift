import type { EngineeringPart } from "./engineeringProjectModel";
export type CadAssembly = { id: string; name: string; partIds: string[] };
export type SketchEntity = { id: string; kind: "polyline" | "circle"; points: Array<{ x: number; y: number }>; radius?: number; dimensionMm?: number };
export type SketchConstraintKind = "horizontal" | "vertical" | "parallel" | "perpendicular" | "coincident" | "equal" | "concentric" | "tangent";
export type SketchConstraint = { id: string; kind: SketchConstraintKind; entityIds: string[] };
export type CadSketch = { id: string; name: string; plane: "XY" | "XZ" | "YZ"; entities: SketchEntity[]; constraints: SketchConstraint[] };
export type Interference = { first: EngineeringPart; second: EngineeringPart; overlapMm: { x: number; y: number; z: number } };
export function detectAabbInterferences(parts: EngineeringPart[], toleranceMm = 0.5): Interference[] {
 const results: Interference[]=[];
 for(let i=0;i<parts.length;i++) for(let j=i+1;j<parts.length;j++){
  const a=parts[i],b=parts[j]; if(a.kind==="shaft"||b.kind==="shaft") continue;
  const x=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x);
  const y=Math.min(a.y+a.depth,b.y+b.depth)-Math.max(a.y,b.y);
  const z=Math.min(a.z+a.height,b.z+b.height)-Math.max(a.z,b.z);
  if(x>toleranceMm&&y>toleranceMm&&z>toleranceMm) results.push({first:a,second:b,overlapMm:{x,y,z}});
 }
 return results;
}
export function translateEngineeringParts(parts:EngineeringPart[],ids:string[],delta:{x:number;y:number;z:number}):EngineeringPart[]{
 const selected=new Set(ids); return parts.map(part=>selected.has(part.id)&&part.editable?{...part,x:part.x+delta.x,y:part.y+delta.y,z:part.z+delta.z}:part);
}
export function createCadId():string{return crypto.randomUUID();}
