import type { EngineeringPart } from "./engineeringProjectModel";
import { detectMeshInterferences, solveSketchNumerically, type CadKernelSketch, type CadJoint } from "./cadKernel";

export type CadAssembly = { id: string; name: string; partIds: string[]; parentAssemblyId?: string };
export type SketchEntity = { id: string; kind: "polyline" | "circle" | "ellipse" | "arc" | "spline"; points: Array<{ x: number; y: number }>; radius?: number; minorRadius?: number; startAngleRad?: number; endAngleRad?: number; degree?: number; weights?: number[]; knots?: number[]; dimensionMm?: number; closed?: boolean };
export type SketchConstraintKind = "horizontal" | "vertical" | "parallel" | "perpendicular" | "coincident" | "equal" | "equal-radius" | "concentric" | "tangent" | "distance" | "radius" | "minor-radius" | "ellipse-ratio" | "angle" | "horizontal-distance" | "vertical-distance" | "midpoint" | "point-on-line" | "point-on-circle" | "point-on-ellipse" | "fixed" | "point-distance" | "x-distance" | "y-distance" | "lock-point";
export type SketchConstraint = { id: string; kind: SketchConstraintKind; entityIds: string[]; value?: number; segmentIndex?: number; secondSegmentIndex?: number; pointIndex?: number; secondPointIndex?: number; reference?: { points: Array<{x:number;y:number}>; radius?: number; minorRadius?: number; startAngleRad?: number; endAngleRad?: number } };
export type CadSketch = CadKernelSketch & { entities: SketchEntity[]; constraints: SketchConstraint[] };
export type Interference = { first: EngineeringPart; second: EngineeringPart; method: "mesh-bvh" | "mesh-containment" };
export type { CadJoint };

export function detectOrientedBoxInterferences(parts: EngineeringPart[]): Interference[] {
  return detectMeshInterferences(parts);
}
export function translateEngineeringParts(parts: EngineeringPart[], ids: string[], delta: { x: number; y: number; z: number }): EngineeringPart[] {
  const selected=new Set(ids);
  return parts.map(part=>selected.has(part.id)&&part.editable?{...part,x:part.x+delta.x,y:part.y+delta.y,z:part.z+delta.z}:part);
}
export function getAssemblyPartIds(assemblies: CadAssembly[], assemblyId: string): string[] {
  const byId=new Map(assemblies.map(a=>[a.id,a])),result=new Set<string>(),visited=new Set<string>();
  const visit=(id:string)=>{if(visited.has(id))return;visited.add(id);const a=byId.get(id);if(!a)return;a.partIds.forEach(p=>result.add(p));assemblies.filter(child=>child.parentAssemblyId===id).forEach(child=>visit(child.id));};
  visit(assemblyId);return [...result];
}
export function moveAssemblyTree(parts: EngineeringPart[], assemblies: CadAssembly[], assemblyId: string, delta: { x: number; y: number; z: number }): EngineeringPart[] {
  return translateEngineeringParts(parts,getAssemblyPartIds(assemblies,assemblyId),delta);
}
export function solveSketchConstraints<T extends CadSketch>(sketch:T,maxIterations=80,tolerance=1e-5):T {
  return solveSketchNumerically(sketch,maxIterations,tolerance);
}
export function createCadId():string{return crypto.randomUUID();}
