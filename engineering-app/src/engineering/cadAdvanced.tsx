import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { EngineeringPart } from "./engineeringProjectModel";
import { detectMeshInterferences, solveSketchNumerically, type CadKernelSketch, type CadJoint } from "./cadKernel";

export type CadAssembly = { id: string; name: string; partIds: string[]; parentAssemblyId?: string };
export type CadAssemblyTreeRow = { assembly: CadAssembly; depth: number };
export function buildCadAssemblyTreeRows(assemblies: CadAssembly[]): CadAssemblyTreeRow[] {
  const rows: CadAssemblyTreeRow[] = [];
  const byId = new Map(assemblies.map(assembly => [assembly.id, assembly]));
  const visited = new Set<string>();
  const visit = (assembly: CadAssembly, depth: number, ancestry: Set<string>) => {
    if (visited.has(assembly.id) || ancestry.has(assembly.id)) return;
    visited.add(assembly.id);
    rows.push({ assembly, depth });
    const next = new Set(ancestry); next.add(assembly.id);
    assemblies.filter(child => child.parentAssemblyId === assembly.id).forEach(child => visit(child, depth + 1, next));
  };
  const roots = assemblies.filter(assembly => !assembly.parentAssemblyId || !byId.has(assembly.parentAssemblyId));
  roots.forEach(root => visit(root, 0, new Set()));
  assemblies.forEach(assembly => { if (!visited.has(assembly.id)) visit(assembly, 0, new Set()); });
  return rows;
}

export type CadAssemblyGraphIssue = {
  assemblyId: string;
  code: "invalid-id" | "duplicate-id" | "missing-parent" | "self-parent" | "cycle" | "missing-part" | "duplicate-part" | "multiple-membership";
  message: string;
};

export function validateCadAssemblies(parts: EngineeringPart[], assemblies: CadAssembly[]): CadAssemblyGraphIssue[] {
  const issues: CadAssemblyGraphIssue[] = [];
  const partIds = new Set(parts.map(part => part.id));
  const assemblyIds = new Set<string>();
  const byId = new Map<string, CadAssembly>();
  const directMembership = new Map<string, string>();
  const add = (assembly: CadAssembly, code: CadAssemblyGraphIssue["code"], message: string) =>
    issues.push({ assemblyId: typeof assembly.id === "string" ? assembly.id : "", code, message });

  for (const assembly of assemblies) {
    if (typeof assembly.id !== "string" || !assembly.id.trim()) add(assembly, "invalid-id", "شناسه مونتاژ خالی یا نامعتبر است.");
    if (assemblyIds.has(assembly.id)) add(assembly, "duplicate-id", "شناسه مونتاژ تکراری است.");
    assemblyIds.add(assembly.id);
    byId.set(assembly.id, assembly);
    if (assembly.parentAssemblyId === assembly.id) add(assembly, "self-parent", "مونتاژ نمی‌تواند والد خودش باشد.");
    if (assembly.parentAssemblyId && !assemblies.some(item => item.id === assembly.parentAssemblyId)) {
      add(assembly, "missing-parent", "مونتاژ والد در ساختار پروژه وجود ندارد.");
    }
    const seenParts = new Set<string>();
    for (const partId of Array.isArray(assembly.partIds) ? assembly.partIds : []) {
      if (!partIds.has(partId)) add(assembly, "missing-part", "یکی از قطعات ارجاع‌شده در این مونتاژ وجود ندارد: " + partId);
      if (seenParts.has(partId)) add(assembly, "duplicate-part", "یک قطعه بیش از یک بار در همین مونتاژ ثبت شده است: " + partId);
      seenParts.add(partId);
      if (partIds.has(partId)) {
        const previousAssemblyId = directMembership.get(partId);
        if (previousAssemblyId && previousAssemblyId !== assembly.id) {
          add(assembly, "multiple-membership", "قطعه " + partId + " هم‌زمان عضو مستقیم مونتاژهای " + previousAssemblyId + " و " + assembly.id + " است؛ هر قطعه باید فقط یک محل عضویت مستقیم داشته باشد.");
        } else if (!previousAssemblyId) {
          directMembership.set(partId, assembly.id);
        }
      }
    }
  }

  const state = new Map<string, "visiting" | "visited">();
  const visit = (id: string) => {
    const current = state.get(id);
    if (current === "visited") return;
    if (current === "visiting") {
      const assembly = byId.get(id);
      if (assembly) add(assembly, "cycle", "چرخه در ارجاع والدهای مونتاژ شناسایی شد.");
      return;
    }
    const assembly = byId.get(id);
    if (!assembly) return;
    state.set(id, "visiting");
    if (assembly.parentAssemblyId && byId.has(assembly.parentAssemblyId)) visit(assembly.parentAssemblyId);
    state.set(id, "visited");
  };
  for (const id of byId.keys()) visit(id);
  return issues;
}


export type SketchEntity = { id: string; kind: "polyline" | "circle" | "ellipse" | "arc" | "spline"; points: Array<{ x: number; y: number }>; radius?: number; minorRadius?: number; startAngleRad?: number; endAngleRad?: number; degree?: number; weights?: number[]; knots?: number[]; dimensionMm?: number; closed?: boolean };
export type SketchConstraintKind = "horizontal" | "vertical" | "parallel" | "perpendicular" | "coincident" | "equal" | "equal-radius" | "concentric" | "tangent" | "distance" | "radius" | "minor-radius" | "ellipse-ratio" | "angle" | "horizontal-distance" | "vertical-distance" | "midpoint" | "point-on-line" | "point-on-curve" | "point-on-circle" | "point-on-ellipse" | "fixed" | "point-distance" | "x-distance" | "y-distance" | "lock-point";
export type SketchConstraint = { id: string; kind: SketchConstraintKind; entityIds: string[]; value?: number; segmentIndex?: number; secondSegmentIndex?: number; pointIndex?: number; secondPointIndex?: number; reference?: { points: Array<{x:number;y:number}>; radius?: number; minorRadius?: number; startAngleRad?: number; endAngleRad?: number } };
export type CadSketch = CadKernelSketch & { entities: SketchEntity[]; constraints: SketchConstraint[]; revision?: number };
export type Interference = { first: EngineeringPart; second: EngineeringPart; method: "mesh-bvh" | "mesh-containment" };
export type { CadJoint };

export function detectOrientedBoxInterferences(parts: EngineeringPart[], broadphaseToleranceMm = 0.01): Interference[] {
  return detectMeshInterferences(parts, broadphaseToleranceMm);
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
export function getRigidAssemblyPartIds(parts: EngineeringPart[], assemblies: CadAssembly[], joints: CadJoint[], selectedPartIds: string[]): string[] {
  const knownParts = new Set(parts.map(part => part.id));
  const selected = new Set(selectedPartIds.filter(id => knownParts.has(id)));
  if (!selected.size) return [];
  const assembliesById = new Map(assemblies.map(assembly => [assembly.id, assembly]));
  const assemblyIdsByPart = new Map<string, Set<string>>();
  for (const assembly of assemblies) for (const partId of assembly.partIds) {
    const memberships = assemblyIdsByPart.get(partId) || new Set<string>();
    memberships.add(assembly.id);
    assemblyIdsByPart.set(partId, memberships);
  }
  const addAssemblyTree = (assemblyId: string, visited = new Set<string>()) => {
    if (visited.has(assemblyId)) return;
    visited.add(assemblyId);
    const assembly = assembliesById.get(assemblyId);
    if (!assembly) return;
    for (const partId of assembly.partIds) if (knownParts.has(partId)) selected.add(partId);
    for (const child of assemblies) if (child.parentAssemblyId === assemblyId) addAssemblyTree(child.id, visited);
  };
  const addAssemblyAncestors = (assemblyId: string, visited = new Set<string>()) => {
    if (visited.has(assemblyId)) return;
    visited.add(assemblyId);
    addAssemblyTree(assemblyId);
    const parentId = assembliesById.get(assemblyId)?.parentAssemblyId;
    if (parentId) addAssemblyAncestors(parentId, visited);
  };
  for (const partId of [...selected]) for (const assemblyId of assemblyIdsByPart.get(partId) || []) addAssemblyAncestors(assemblyId);
  // Fixed joints define rigid subassemblies. Movable joints remain kinematic boundaries
  // and are resolved by solveAssemblyKinematics after the parent transform is committed.
  let changed = true;
  while (changed) {
    changed = false;
    for (const joint of joints) {
      if (joint.kind !== "fixed") continue;
      if (selected.has(joint.parentPartId) && knownParts.has(joint.childPartId) && !selected.has(joint.childPartId)) {
        selected.add(joint.childPartId); changed = true;
      } else if (selected.has(joint.childPartId) && knownParts.has(joint.parentPartId) && !selected.has(joint.parentPartId)) {
        selected.add(joint.parentPartId); changed = true;
      }
    }
  }
  return parts.filter(part => selected.has(part.id)).map(part => part.id);
}
export function moveAssemblyTree(parts: EngineeringPart[], assemblies: CadAssembly[], assemblyId: string, delta: { x: number; y: number; z: number }): EngineeringPart[] {
  return translateEngineeringParts(parts,getAssemblyPartIds(assemblies,assemblyId),delta);
}

export function getGroupTransformAnchorPartId(
  parts: EngineeringPart[],
  joints: CadJoint[],
  transformedPartIds: string[],
  fallbackPartId?: string,
): string | undefined {
  const known = new Set(parts.map(part => part.id));
  const transformed = new Set(transformedPartIds.filter(id => known.has(id)));
  if (!transformed.size) return fallbackPartId && known.has(fallbackPartId) ? fallbackPartId : parts[0]?.id;
  const externalParents = joints
    .filter(joint => transformed.has(joint.childPartId) && !transformed.has(joint.parentPartId) && known.has(joint.parentPartId))
    .map(joint => joint.parentPartId);
  if (externalParents.length) return externalParents[0];
  if (fallbackPartId && known.has(fallbackPartId)) return fallbackPartId;
  return parts.find(part => !transformed.has(part.id))?.id || [...transformed][0];
}
export function solveSketchConstraints<T extends CadSketch>(sketch:T,maxIterations=80,tolerance=1e-5):T {
  return solveSketchNumerically(sketch,maxIterations,tolerance);
}
export function createCadId():string{return crypto.randomUUID();}


export type CadGroupTransformSnapshot = {
  pivot: { x: number; y: number; z: number };
  position: { x: number; y: number; z: number };
  quaternion: { x: number; y: number; z: number; w: number };
  scale: { x: number; y: number; z: number };
  unit: number;
  localRotations?: Record<string, { x: number; y: number; z: number; w: number }>;
};

export function getUniformGroupScaleFactor(scale: { x: number; y: number; z: number }): number {
  const candidates = [scale.x, scale.y, scale.z].filter(value => Number.isFinite(value) && value > 0);
  if (!candidates.length) return 1;
  const factor = candidates.reduce((current, value) =>
    Math.abs(value - 1) > Math.abs(current - 1) ? value : current, 1);
  return Math.max(0.001, factor);
}

export function buildGroupTransformPatches(
  parts: EngineeringPart[],
  transformedPartIds: string[],
  transform: CadGroupTransformSnapshot,
): Array<{ id: string; patch: Partial<EngineeringPart> }> {
  if (!Number.isFinite(transform.unit) || transform.unit <= 0) return [];
  const selected = new Set(transformedPartIds);
  const pivot = new Vector3(transform.pivot.x, transform.pivot.y, transform.pivot.z);
  const position = new Vector3(transform.position.x, transform.position.y, transform.position.z);
  const sceneQuaternion = new Quaternion(
    transform.quaternion.x, transform.quaternion.y, transform.quaternion.z, transform.quaternion.w,
  ).normalize();
  const uniformScale = getUniformGroupScaleFactor(transform.scale);

  // The viewport maps model (x,y,z) to scene (x,z,y). Conjugating by this
  // axis-swap matrix converts scene-space rotations back to model-space rotations.
  const axisSwap = new Matrix4().set(
    1, 0, 0, 0,
    0, 0, 1, 0,
    0, 1, 0, 0,
    0, 0, 0, 1,
  );
  const modelRotationMatrix = axisSwap.clone()
    .multiply(new Matrix4().makeRotationFromQuaternion(sceneQuaternion))
    .multiply(axisSwap);
  const modelGroupQuaternion = new Quaternion().setFromRotationMatrix(modelRotationMatrix).normalize();

  return parts.filter(part => selected.has(part.id)).map(part => {
    const centerScene = new Vector3(
      (part.x + part.width / 2) * transform.unit,
      (part.z + part.height / 2) * transform.unit,
      (part.y + part.depth / 2) * transform.unit,
    );
    const nextCenterScene = centerScene.sub(pivot).multiplyScalar(uniformScale)
      .applyQuaternion(sceneQuaternion).add(position);
    const originalSceneQuaternion = transform.localRotations?.[part.id]
      ? new Quaternion(
          transform.localRotations[part.id].x,
          transform.localRotations[part.id].y,
          transform.localRotations[part.id].z,
          transform.localRotations[part.id].w,
        ).normalize()
      : new Quaternion().setFromEuler(new Euler(
          part.rotationX || 0, part.rotationY || 0, part.rotationZ || 0, "XYZ",
        ));
    const originalModelMatrix = axisSwap.clone()
      .multiply(new Matrix4().makeRotationFromQuaternion(originalSceneQuaternion))
      .multiply(axisSwap);
    const originalModelQuaternion = new Quaternion().setFromRotationMatrix(originalModelMatrix).normalize();
    const nextModelQuaternion = modelGroupQuaternion.clone().multiply(originalModelQuaternion).normalize();
    const euler = new Euler().setFromQuaternion(nextModelQuaternion, "XYZ");
    const width = Math.max(0.001, part.width * uniformScale);
    const depth = Math.max(0.001, part.depth * uniformScale);
    const height = Math.max(0.001, part.height * uniformScale);
    return {
      id: part.id,
      patch: {
        x: nextCenterScene.x / transform.unit - width / 2,
        y: nextCenterScene.z / transform.unit - depth / 2,
        z: nextCenterScene.y / transform.unit - height / 2,
        width, depth, height,
        rotationX: euler.x, rotationY: euler.y, rotationZ: euler.z,
      },
    };
  });
}
