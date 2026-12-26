import type { EngineeringPart } from "./engineeringProjectModel";
import type { CadJoint } from "./cadKernel";
import type { EscalatorChainPose } from "./mechanismKinematics";

export type MechanismAssembly = {
  id: string;
  name: string;
  partIds: string[];
  evidenceState: "layout-envelope-unverified" | "centerline-only" | "drawing-reconstructed-partial";
};
export type MechanismMotionResult = {
  status: "clear" | "blocked" | "review";
  parts: EngineeringPart[];
  assemblies: MechanismAssembly[];
  joints: CadJoint[];
  reason?: string;
  sourceEvidenceState: string;
};
const axisVector = (axis: "x" | "y" | "z", distance: number) => ({
  x: axis === "x" ? distance : 0,
  y: axis === "y" ? distance : 0,
  z: axis === "z" ? distance : 0,
});
const fixedJoint = (id: string, parent: EngineeringPart, child: EngineeringPart): CadJoint => ({
  id, kind: "fixed", parentPartId: parent.id, childPartId: child.id,
  offset: { x: child.x - parent.x, y: child.y - parent.y, z: child.z - parent.z },
  axis: "z",
});

/**
 * Door kinematics are deliberately enabled only when the project carries an explicit
 * motion axis and direction for every leaf. Telescopic motion remains blocked until
 * the selected operator's motion law is sourced.
 */
export function buildDoorMechanismAssembly(parts: EngineeringPart[], commandMm: number): MechanismMotionResult {
  const doorParts = parts.filter(part => part.doorAssemblyId);
  const leafs = doorParts.filter(part => part.kind === "door-leaf");
  if (!leafs.length) return { status: "blocked", parts, assemblies: [], joints: [], reason: "No independent door-leaf components are present.", sourceEvidenceState: "layout-envelope-unverified" };
  if (!Number.isFinite(commandMm) || commandMm < 0) return { status: "blocked", parts, assemblies: [], joints: [], reason: "Door command must be a finite non-negative travel.", sourceEvidenceState: "layout-envelope-unverified" };
  const groups = [...new Set(leafs.map(leaf => leaf.doorAssemblyId || leaf.id))];
  const next = parts.map(part => ({ ...part }));
  const assemblies: MechanismAssembly[] = [];
  const joints: CadJoint[] = [];
  for (const groupId of groups) {
    const groupLeafs = leafs.filter(leaf => (leaf.doorAssemblyId || leaf.id) === groupId);
    if (groupLeafs.some(leaf => leaf.doorOpening === "telescopic")) {
      return { status: "blocked", parts, assemblies, joints, reason: "Telescopic leaf ratios and operator linkage are not manufacturer-verified; no synchronized motion is generated.", sourceEvidenceState: "layout-envelope-unverified" };
    }
    if (groupLeafs.some(leaf => !leaf.motionAxis || !leaf.motionDirection)) {
      return { status: "blocked", parts, assemblies, joints, reason: "Door leaf motion axis/direction has not been explicitly configured; no travel direction is inferred.", sourceEvidenceState: "layout-envelope-unverified" };
    }
    if (groupLeafs.length > 1 && groupLeafs.length !== 2) {
      return { status: "blocked", parts, assemblies, joints, reason: "Only a two-leaf center-opening arrangement has an explicit supported conceptual motion rule.", sourceEvidenceState: "layout-envelope-unverified" };
    }
    if (groupLeafs.length === 2 && groupLeafs[0].motionDirection === groupLeafs[1].motionDirection) {
      return { status: "blocked", parts, assemblies, joints, reason: "Center-opening leaves must have opposite explicitly configured directions.", sourceEvidenceState: "layout-envelope-unverified" };
    }
    const groupParts = doorParts.filter(part => part.doorAssemblyId === groupId || part.id === groupId);
    const track = groupParts.find(part => part.kind === "door-track");
    if (!track) return { status: "blocked", parts, assemblies, joints, reason: "A guide-track component is required as the slider reference.", sourceEvidenceState: "layout-envelope-unverified" };
    for (const leaf of groupLeafs) {
      const travelLimit = leaf.motionAxis === "x" ? leaf.width : leaf.depth;
      if (commandMm > travelLimit + 1e-8) return { status: "blocked", parts, assemblies, joints, reason: "Door command exceeds the geometric leaf-envelope travel limit.", sourceEvidenceState: "layout-envelope-unverified" };
      const delta = commandMm * (leaf.motionDirection as -1 | 1);
      const movement = axisVector(leaf.motionAxis as "x" | "y", delta);
      const attached = next.filter(part => part.id === leaf.id || part.attachmentPartId === leaf.id);
      for (const item of attached) {
        item.x += movement.x; item.y += movement.y; item.z += movement.z;
        item.motionFraction = travelLimit > 0 ? commandMm / travelLimit : 0;
      }
      joints.push({
        id: groupId + "::slider::" + leaf.id, kind: "slider", parentPartId: track.id, childPartId: leaf.id,
        offset: { x: leaf.x - track.x, y: leaf.y - track.y, z: leaf.z - track.z },
        axis: leaf.motionAxis as "x" | "y", value: delta, motionDriven: true,
      });
      for (const child of groupParts.filter(part => part.attachmentPartId === leaf.id)) {
        joints.push(fixedJoint(groupId + "::fixed::" + child.id, leaf, child));
      }
    }
    assemblies.push({ id: groupId, name: "Door assembly " + groupId, partIds: groupParts.map(part => part.id), evidenceState: "layout-envelope-unverified" });
  }
  return { status: "review", parts: next, assemblies, joints, sourceEvidenceState: "layout-envelope-unverified", reason: "Leaf translation was simulated from explicit project direction and geometric envelope only; operator synchronization, clearances and manufacturer motion law remain unverified." };
}

/** A relative ram slider preview. The command is bounded by the documented central stroke value. */
export function buildHydraulicJackAssembly(parts: EngineeringPart[], strokeMm: number, commandMm: number): MechanismMotionResult {
  if (!Number.isFinite(strokeMm) || strokeMm <= 0 || !Number.isFinite(commandMm) || commandMm < 0 || commandMm > strokeMm) {
    return { status: "blocked", parts, assemblies: [], joints: [], reason: "Hydraulic command must remain within the configured positive cylinder stroke.", sourceEvidenceState: "drawing-reconstructed-partial" };
  }
  const cylinder = parts.find(part => part.id === "hydraulic-mini80x5-cylinder-shell");
  const ram = parts.find(part => part.id === "hydraulic-mini80x5-ram");
  if (!cylinder || !ram) return { status: "blocked", parts, assemblies: [], joints: [], reason: "The reconstructed cylinder and ram components are not both present.", sourceEvidenceState: "drawing-reconstructed-partial" };
  const next = parts.map(part => ({ ...part }));
  const movingRam = next.find(part => part.id === ram.id)!;
  movingRam.z = ram.z + commandMm;
  const joint: CadJoint = {
    id: "hydraulic-mini80x5::ram-slider", kind: "slider", parentPartId: cylinder.id, childPartId: ram.id,
    offset: { x: ram.x - cylinder.x, y: ram.y - cylinder.y, z: ram.z - cylinder.z },
    axis: "z", value: commandMm, motionDriven: true,
  };
  return {
    status: "review", parts: next,
    assemblies: [{ id: "hydraulic-mini80x5", name: "Hydronic MINI 80x5 jack", partIds: [cylinder.id, ram.id], evidenceState: "drawing-reconstructed-partial" }],
    joints: [joint], sourceEvidenceState: "drawing-reconstructed-partial",
    reason: "Relative ram travel is simulated within the configured stroke; mounting, pressure-port, hose, seal and load-bearing details remain outside this motion preview.",
  };
}

/** Chain links are independent kinematic references, not fabricated solids or sprocket teeth. */
export function buildEscalatorChainAssembly(pose: EscalatorChainPose): MechanismMotionResult {
  const components: EngineeringPart[] = [
    ...pose.leftChainLinkPositions.map((point, index) => ({
      id: "escalator-chain-left-link-" + (index + 1), kind: "chain-link-reference", name: "Left chain link reference " + (index + 1),
      x: point.x, y: point.y, z: point.z, width: 0, depth: 0, height: 0,
      material: "centerline-reference-only-no-solid-profile", editable: false,
      assemblyPath: ["escalator", "step-chain", "left", String(index + 1)],
      geometryStatus: "layout-envelope-unverified" as const,
    })),
    ...pose.rightChainLinkPositions.map((point, index) => ({
      id: "escalator-chain-right-link-" + (index + 1), kind: "chain-link-reference", name: "Right chain link reference " + (index + 1),
      x: point.x, y: point.y, z: point.z, width: 0, depth: 0, height: 0,
      material: "centerline-reference-only-no-solid-profile", editable: false,
      assemblyPath: ["escalator", "step-chain", "right", String(index + 1)],
      geometryStatus: "layout-envelope-unverified" as const,
    })),
  ];
  return {
    status: "review", parts: components,
    assemblies: [
      { id: "escalator-chain-left", name: "Left step-chain kinematic references", partIds: components.filter(part => part.id.includes("-left-")).map(part => part.id), evidenceState: "centerline-only" },
      { id: "escalator-chain-right", name: "Right step-chain kinematic references", partIds: components.filter(part => part.id.includes("-right-")).map(part => part.id), evidenceState: "centerline-only" },
    ],
    joints: [], sourceEvidenceState: "centerline-only",
    reason: "Each link has an independent centerline identity and follows the solved closed path; hinge-axis solids and sprocket-tooth contact are not asserted.",
  };
}
