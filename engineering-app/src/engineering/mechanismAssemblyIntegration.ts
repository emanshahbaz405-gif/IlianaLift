import type { EngineeringPart } from "./engineeringProjectModel";
import { simulateAssemblyMotion, type CadMotionFrame, type CadJoint } from "./cadKernel";
import { ESCALATOR_CHAIN_MANUFACTURER_PROFILES, type EscalatorChainPose } from "./mechanismKinematics";

export type MechanismAssembly = {
  id: string;
  name: string;
  partIds: string[];
  evidenceState: "layout-envelope-unverified" | "centerline-only" | "drawing-reconstructed-partial";
  jointDefinitions?: CadJoint[];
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
    if (groupLeafs.some(leaf => !leaf.motionAxis || !leaf.motionDirection || !Number.isFinite(leaf.motionRatio) || (leaf.motionRatio ?? 0) <= 0)) {
      return { status: "blocked", parts, assemblies, joints, reason: "Every door leaf requires an explicitly configured axis, direction and positive motion ratio; no operator law is inferred.", sourceEvidenceState: "layout-envelope-unverified" };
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
    const driverLeaf = groupLeafs[0];
    const driverMagnitude = driverLeaf.motionRatio as number;
    for (const leaf of groupLeafs) {
      const relativeRatio = (leaf.motionDirection as -1 | 1) * (leaf.motionRatio as number) / ((driverLeaf.motionDirection as -1 | 1) * driverMagnitude);
      const leafTravel = commandMm * Math.abs(relativeRatio);
      const geometricLimit = leaf.motionAxis === "x" ? leaf.width : leaf.depth;
      const travelLimit = Number.isFinite(leaf.motionTravelMm) && (leaf.motionTravelMm ?? 0) > 0 ? Math.min(geometricLimit, leaf.motionTravelMm as number) : geometricLimit;
      if (leafTravel > travelLimit + 1e-8) return { status: "blocked", parts, assemblies, joints, reason: "Synchronized door-leaf command exceeds the configured or geometric travel limit for " + leaf.id + ".", sourceEvidenceState: "layout-envelope-unverified" };
      const delta = commandMm * (leaf.motionDirection as -1 | 1) * (leaf.motionRatio as number);
      const movement = axisVector(leaf.motionAxis as "x" | "y", delta);
      const attached = next.filter(part => part.id === leaf.id || part.attachmentPartId === leaf.id);
      for (const item of attached) {
        item.x += movement.x; item.y += movement.y; item.z += movement.z;
        item.motionFraction = travelLimit > 0 ? leafTravel / travelLimit : 0;
      }
      joints.push({
        id: "door-mechanism::" + groupId + "::slider::" + leaf.id, kind: "slider", parentPartId: track.id, childPartId: leaf.id,
        offset: { x: leaf.x - track.x, y: leaf.y - track.y, z: leaf.z - track.z },
        axis: leaf.motionAxis as "x" | "y", value: delta, ratio: leaf.id === driverLeaf.id ? undefined : relativeRatio, motionDriven: true,
      });
      for (const child of groupParts.filter(part => part.attachmentPartId === leaf.id)) {
        joints.push(fixedJoint(groupId + "::fixed::" + child.id, leaf, child));
      }
    }
    assemblies.push({ id: groupId, name: "Door assembly " + groupId, partIds: groupParts.map(part => part.id), evidenceState: "layout-envelope-unverified" });
  }
  return { status: "review", parts: next, assemblies, joints, sourceEvidenceState: "layout-envelope-unverified", reason: "Leaf translation was simulated from explicit project direction and geometric envelope only; operator synchronization, clearances and manufacturer motion law remain unverified." };
}

/** A relative ram slider preview. Positive command retracts the drawing's full-extension reference pose. */
export function buildHydraulicJackAssembly(parts: EngineeringPart[], strokeMm: number, commandMm: number): MechanismMotionResult {
  if (!Number.isFinite(strokeMm) || strokeMm <= 0 || !Number.isFinite(commandMm) || commandMm < 0 || commandMm > strokeMm) {
    return { status: "blocked", parts, assemblies: [], joints: [], reason: "Hydraulic command must remain within the configured positive cylinder stroke.", sourceEvidenceState: "drawing-reconstructed-partial" };
  }
  const cylinder = parts.find(part => part.id === "hydraulic-mini80x5-cylinder-shell");
  const ram = parts.find(part => part.id === "hydraulic-mini80x5-ram");
  if (!cylinder || !ram) return { status: "blocked", parts, assemblies: [], joints: [], reason: "The reconstructed cylinder and ram components are not both present.", sourceEvidenceState: "drawing-reconstructed-partial" };
  const next = parts.map(part => ({ ...part }));
  const movingRam = next.find(part => part.id === ram.id)!;
  movingRam.z = ram.z - commandMm;
  const head = next.find(part => part.id === "hydraulic-mini80x5-head");
  if (head) head.z -= commandMm;
  const footPlate = next.find(part => part.id === "hydraulic-mini80x5-foot-plate");
  const joints: CadJoint[] = [{
    id: "hydraulic-mini80x5::ram-slider", kind: "slider", parentPartId: cylinder.id, childPartId: ram.id,
    offset: { x: ram.x - cylinder.x, y: ram.y - cylinder.y, z: ram.z - cylinder.z },
    axis: "z", value: -commandMm, motionDriven: true,
  }];
  if (head) joints.push({ id: "hydraulic-mini80x5::head-fixed", kind: "fixed", parentPartId: ram.id, childPartId: head.id,
    offset: { x: head.x - ram.x, y: head.y - ram.y, z: head.z - ram.z }, axis: "z" });
  if (footPlate) joints.push({ id: "hydraulic-mini80x5::footplate-fixed", kind: "fixed", parentPartId: cylinder.id, childPartId: footPlate.id,
    offset: { x: footPlate.x - cylinder.x, y: footPlate.y - cylinder.y, z: footPlate.z - cylinder.z }, axis: "z" });
  return {
    status: "review", parts: next,
    assemblies: [{ id: "hydraulic-mini80x5", name: "Hydronic MINI 80x5 jack", partIds: [cylinder.id, ram.id, ...(head ? [head.id] : []), ...(footPlate ? [footPlate.id] : [])], evidenceState: "drawing-reconstructed-partial" }],
    joints, sourceEvidenceState: "drawing-reconstructed-partial",
    reason: "Relative ram travel is simulated within the configured stroke; mounting, pressure-port, hose, seal and load-bearing details remain outside this motion preview.",
  };
}

export type DoorMechanismMotion = {
  status: "review" | "blocked";
  frames: CadMotionFrame[];
  joints: CadJoint[];
  reason: string;
};

/**
 * Drives the real door slider constraints through the shared assembly solver.
 * Ratios are explicit project inputs; this does not certify a manufacturer's operator law.
 */
export function simulateDoorMechanismMotion(parts: EngineeringPart[], fromCommandMm: number, toCommandMm: number, frameCount = 25): DoorMechanismMotion {
  if (![fromCommandMm, toCommandMm].every(Number.isFinite) || fromCommandMm < 0 || toCommandMm < 0 || !Number.isInteger(frameCount) || frameCount < 2 || frameCount > 180) {
    return { status: "blocked", frames: [], joints: [], reason: "Door motion range or frame count is invalid." };
  }
  const initial = buildDoorMechanismAssembly(parts, 0);
  if (initial.status === "blocked") return { status: "blocked", frames: [], joints: initial.joints, reason: initial.reason || "Door assembly is not configured." };
  const targetCheck = buildDoorMechanismAssembly(parts, Math.max(fromCommandMm, toCommandMm));
  if (targetCheck.status === "blocked") return { status: "blocked", frames: [], joints: initial.joints, reason: targetCheck.reason || "Door travel limit exceeded." };
  const driver = initial.joints.find(joint => joint.kind === "slider");
  const driverLeaf = parts.find(part => part.id === driver?.childPartId);
  if (!driver || !driverLeaf?.motionDirection || !driverLeaf.motionRatio) {
    return { status: "blocked", frames: [], joints: initial.joints, reason: "A configured primary door-leaf slider is required." };
  }
  const signedDriverScale = driverLeaf.motionDirection * driverLeaf.motionRatio;
  const frames = simulateAssemblyMotion(
    initial.parts, initial.joints, driver.id,
    fromCommandMm * signedDriverScale, toCommandMm * signedDriverScale,
    frameCount,
  );
  if (frames.some(frame => !frame.status.solved)) {
    return { status: "blocked", frames, joints: initial.joints, reason: "The assembly solver could not converge across the requested door travel; the last valid pose is retained." };
  }
  const nonSeamCollisions = frames.some(frame => {
    const currentPairs = frame.status.collisionPairs || [];
    const sweptPairs = frame.status.sweptCollisionPairs || [];
    const expectedLeafSeam = (firstId: string, secondId: string) => {
      const first = parts.find(part => part.id === firstId);
      const second = parts.find(part => part.id === secondId);
      return first?.kind === "door-leaf" && second?.kind === "door-leaf" &&
        first.doorAssemblyId === second.doorAssemblyId && first.doorOpening === "center" && second.doorOpening === "center";
    };
    return currentPairs.some(pair => !(frame.index === 0 && expectedLeafSeam(pair.firstId, pair.secondId))) ||
      sweptPairs.some(pair => !(expectedLeafSeam(pair.firstId, pair.secondId) && pair.sampleAlpha <= 1e-8));
  });
  if (nonSeamCollisions) return { status: "blocked", frames, joints: initial.joints, reason: "A non-designated collision was detected during door assembly motion." };
  return {
    status: "review", frames, joints: initial.joints,
    reason: "Per-leaf slider ratios were solved through the shared assembly solver. Geometry and clearances remain envelope-level; the selected operator law still requires manufacturer verification.",
  };
}

export type HydraulicJackMotion = {
  status: "review" | "blocked";
  frames: CadMotionFrame[];
  joints: CadJoint[];
  reason: string;
};

/** Drives the reconstructed hydraulic ram through its full configured stroke using the shared solver. */
export function simulateHydraulicJackMotion(parts: EngineeringPart[], strokeMm: number, fromCommandMm: number, toCommandMm: number, frameCount = 25): HydraulicJackMotion {
  if (![strokeMm, fromCommandMm, toCommandMm].every(Number.isFinite) || strokeMm <= 0 ||
      fromCommandMm < 0 || toCommandMm < 0 || fromCommandMm > strokeMm || toCommandMm > strokeMm ||
      !Number.isInteger(frameCount) || frameCount < 2 || frameCount > 180) {
    return { status: "blocked", frames: [], joints: [], reason: "Hydraulic command must remain within the configured cylinder stroke." };
  }
  const initial = buildHydraulicJackAssembly(parts, strokeMm, 0);
  if (initial.status === "blocked") return { status: "blocked", frames: [], joints: initial.joints, reason: initial.reason || "Hydraulic jack assembly is incomplete." };
  const driver = initial.joints.find(joint => joint.id === "hydraulic-mini80x5::ram-slider");
  if (!driver) return { status: "blocked", frames: [], joints: initial.joints, reason: "Hydraulic ram slider constraint is missing." };
  const frames = simulateAssemblyMotion(initial.parts, initial.joints, driver.id, -fromCommandMm, -toCommandMm, frameCount);
  if (frames.some(frame => !frame.status.solved)) {
    return { status: "blocked", frames, joints: initial.joints, reason: "The assembly solver could not converge through the requested hydraulic stroke; the last valid pose is retained." };
  }
  const byId = new Map(parts.map(part => [part.id, part]));
  const attachedTo = (childId: string, ancestorId: string) => {
    let current = byId.get(childId);
    const visited = new Set<string>();
    while (current?.attachmentPartId && !visited.has(current.id)) {
      if (current.attachmentPartId === ancestorId) return true;
      visited.add(current.id);
      current = byId.get(current.attachmentPartId);
    }
    return false;
  };
  const isIntentionalAttachment = (firstId: string, secondId: string) =>
    attachedTo(firstId, secondId) || attachedTo(secondId, firstId);
  const hasCollision = frames.some(frame =>
    (frame.status.collisionPairs || []).some(pair => !isIntentionalAttachment(pair.firstId, pair.secondId)) ||
    (frame.status.sweptCollisionPairs || []).some(pair => !isIntentionalAttachment(pair.firstId, pair.secondId))
  );
  if (hasCollision) return { status: "blocked", frames, joints: initial.joints, reason: "Hydraulic ram or head intersects another non-attached component during the sampled stroke." };
  return {
    status: "review", frames, joints: initial.joints,
    reason: "Hydraulic ram travel and sampled collision checks use the shared assembly solver. The reconstructed geometry remains drawing-envelope-level; ports, hoses, seals and load-bearing validation are unresolved.",
  };
}

export type DoorMechanismSweep = {
  frames: Array<{ commandMm: number; phase: "opening" | "closing"; parts: EngineeringPart[]; collisions: Array<{ firstPartId: string; secondPartId: string }> }>;
  status: "clear" | "blocked" | "review";
  reason?: string;
};

/** Sampled envelope-only door sweep. This is not exact B-rep collision detection. */
export function sampleDoorMechanismSweep(parts: EngineeringPart[], travelMm: number, frameCount = 25): DoorMechanismSweep {
  if (!Number.isFinite(travelMm) || travelMm < 0 || !Number.isInteger(frameCount) || frameCount < 2 || frameCount > 180) {
    return { frames: [], status: "blocked", reason: "Door sweep travel or frame count is invalid." };
  }
  const initial = buildDoorMechanismAssembly(parts, 0);
  if (initial.status === "blocked") return { frames: [], status: "blocked", reason: initial.reason };
  const frames: DoorMechanismSweep["frames"] = [];
  for (let index = 0; index < frameCount * 2 - 1; index++) {
    const opening = index < frameCount;
    const progressIndex = opening ? index : frameCount * 2 - 2 - index;
    const commandMm = travelMm * progressIndex / (frameCount - 1);
    const pose = buildDoorMechanismAssembly(parts, commandMm);
    if (pose.status === "blocked") return { frames, status: "blocked", reason: pose.reason };
    const leaves = pose.parts.filter(part => part.kind === "door-leaf" && part.doorAssemblyId);
    const collisions: Array<{ firstPartId: string; secondPartId: string }> = [];
    const overlaps = (a: EngineeringPart, b: EngineeringPart) =>
      a.x < b.x + b.width - 1e-8 && a.x + a.width > b.x + 1e-8 &&
      a.y < b.y + b.depth - 1e-8 && a.y + a.depth > b.y + 1e-8 &&
      a.z < b.z + b.height - 1e-8 && a.z + a.height > b.z + 1e-8;
    for (let a = 0; a < leaves.length; a++) for (let b = a + 1; b < leaves.length; b++) {
      if (overlaps(leaves[a], leaves[b])) collisions.push({ firstPartId: leaves[a].id, secondPartId: leaves[b].id });
    }
    frames.push({ commandMm, phase: opening ? "opening" : "closing", parts: pose.parts, collisions });
  }
  const hasCollision = frames.some(frame => frame.collisions.length > 0);
  return { frames, status: hasCollision ? "blocked" : "review", reason: hasCollision
    ? "Door leaves intersect in at least one sampled pose; the motion is blocked."
    : "Sampled door-leaf envelope sweep only; frame, cabin and operator clearances require exact geometry and sourced motion law." };
}

/**
 * Source-linked escalator-chain pitch references plus pin maximum-envelope solids.
 * Plate outline, bush/roller fits and sprocket teeth remain unmodelled until
 * matching manufacturer geometry is available.
 */
export function buildEscalatorChainAssembly(pose: EscalatorChainPose): MechanismMotionResult {
  const profile = pose.manufacturerProfileId
    ? ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(item => item.id === pose.manufacturerProfileId)
    : undefined;
  const sourceUrl = profile?.sourceUrl || "https://www.dhchain.us/wp-content/files_mf/reduced-escalatorstepchains.pdf";
  const manufacturer = profile?.manufacturer || "Hangzhou Donghua Chain Group Co., Ltd.";
  const partNumber = profile?.partNumber || "C-13T-14.29";
  const documentTitle = profile?.sourceDocument || "Donghua official Escalator Step Chains · C-13T dimensional table";
  const makeLinkReference = (point: {x:number;y:number;z:number}, side: "left"|"right", index:number): EngineeringPart => ({
    id: "escalator-chain-" + side + "-link-" + (index + 1), kind: "chain-link-reference", name: side + " chain link pitch reference " + (index + 1),
    x: point.x, y: point.y, z: point.z, width: 0, depth: 0, height: 0,
    material: "centerline-reference-only-no-solid-profile", editable: false,
    manufacturer, manufacturerPartNumber: partNumber,
    manufacturerEvidence: { status: "unverified", sourceUrl, documentTitle, notes: "Pitch-point only; plate outline and assembled pin/bush/roller fit not represented." },
    sourceReference: sourceUrl,
    description: "Manufacturer-linked pitch point; no plate solid or sprocket engagement surface is implied.",
    featureOperation: "manufacturer-reference-chain-link-pitch-point",
    assemblyPath: ["escalator", "step-chain", side, String(index + 1)],
    geometryStatus: "layout-envelope-unverified",
  });
  const leftLinks = pose.leftChainLinkPositions.map((point,index)=>makeLinkReference(point,"left",index));
  const rightLinks = pose.rightChainLinkPositions.map((point,index)=>makeLinkReference(point,"right",index));
  const makePinEnvelopes = (points: Array<{x:number;y:number;z:number}>, side:"left"|"right"): EngineeringPart[] => {
    if (!profile) return [];
    return points.map((point,index) => {
      const diameter = profile.pinDiameterMm;
      const radius = diameter / 2;
      const length = profile.pinLengthMaxMm;
      return {
        id: "escalator-chain-" + side + "-pin-envelope-" + (index + 1),
        kind: "chain-pin-envelope",
        name: side + " " + (profile.designation || profile.partNumber) + " pin Ø" + diameter + " × Lmax " + length + " mm · envelope",
        x: point.x - radius, y: point.y - length / 2, z: point.z - radius,
        width: diameter, depth: length, height: diameter,
        cadGeometry: {
          kind: "revolve",
          plane: "XZ",
          segments: 48,
          profile: [
            { x: 0, y: -length / 2 },
            { x: radius, y: -length / 2 },
            { x: radius, y: length / 2 },
            { x: 0, y: length / 2 },
            { x: 0, y: -length / 2 },
          ],
        },
        material: "manufacturer-dimension-maximum-pin-envelope-fit-unverified",
        editable: false,
        manufacturer,
        manufacturerPartNumber: partNumber,
        manufacturerEvidence: {
          status: "unverified",
          sourceUrl,
          documentTitle,
          notes: "Pin diameter d2 max " + diameter + " mm; pin length L max " + length + " mm; overall pin length Lc max " + profile.pinOverallLengthMaxMm + " mm. This is a maximum-dimension envelope, not an approved fit or finished pin drawing.",
        },
        sourceReference: sourceUrl,
        description: "Parametric revolved maximum envelope from published d2 and L values. End features, chamfers, locking details, material and fit tolerances are not published in the referenced table.",
        featureOperation: "manufacturer-dimension-pin-envelope",
        assemblyPath: ["escalator", "step-chain", side, "pins", String(index + 1)],
        geometryStatus: "layout-envelope-unverified",
      };
    });
  };
  const leftPins = makePinEnvelopes(pose.leftChainLinkPositions,"left");
  const rightPins = makePinEnvelopes(pose.rightChainLinkPositions,"right");
  const makeAttachmentReferences = (points: Array<{x:number;y:number;z:number}>, side:"left"|"right"): EngineeringPart[] => {
    const interval = pose.manufacturerLinksPerStepPitch;
    const attachmentType = pose.manufacturerAttachmentType;
    if (!profile || !interval || !attachmentType) return [];
    return points.filter((_,index)=>index % interval === 0).map((point,index)=>({
      id: "escalator-chain-" + side + "-attachment-reference-" + (index + 1),
      kind: "step-attachment-pitch-reference",
      name: side + " " + profile.designation + " Type " + attachmentType + " attachment pitch reference " + (index + 1),
      x: point.x, y: point.y, z: point.z, width: 0, depth: 0, height: 0,
      material: "centerline-reference-only-no-solid-profile", editable: false,
      manufacturer, manufacturerPartNumber: partNumber,
      manufacturerEvidence: { status: "unverified", sourceUrl, documentTitle, notes: "Attachment type " + attachmentType + "; step distance " + pose.manufacturerStepDistanceMm + " mm across " + interval + " chain pitches. Attachment/step-axle solid and phase offset are not published in the selected table." },
      sourceReference: sourceUrl,
      description: "Step attachment pitch marker only; no attachment projection, shaft length, bush or locking geometry is implied.",
      featureOperation: "manufacturer-reference-step-attachment-pitch-point",
      assemblyPath: ["escalator","step-chain",side,"attachments",String(index + 1)],
      geometryStatus: "layout-envelope-unverified",
    }));
  };
  const leftAttachments = makeAttachmentReferences(pose.leftChainLinkPositions,"left");
  const rightAttachments = makeAttachmentReferences(pose.rightChainLinkPositions,"right");
  const components: EngineeringPart[] = [...leftLinks,...rightLinks,...leftPins,...rightPins,...leftAttachments,...rightAttachments];
  const profileLabel = profile?.designation || "unselected manufacturer profile";
  const leftParts = [...leftLinks,...leftPins,...leftAttachments];
  const rightParts = [...rightLinks,...rightPins,...rightAttachments];
  return {
    status: "review",
    parts: components,
    assemblies: [
      { id: "escalator-chain-left", name: "Left " + profileLabel + " step-chain · pitch, pin and attachment references", partIds: leftParts.map(part=>part.id), evidenceState: leftPins.length ? "drawing-reconstructed-partial" : "centerline-only" },
      { id: "escalator-chain-right", name: "Right " + profileLabel + " step-chain · pitch, pin and attachment references", partIds: rightParts.map(part=>part.id), evidenceState: rightPins.length ? "drawing-reconstructed-partial" : "centerline-only" },
    ],
    joints: [],
    sourceEvidenceState: leftPins.length && rightPins.length ? "drawing-reconstructed-partial" : "centerline-only",
    reason: profile
      ? "The chain pitch points and pin maximum-dimension envelopes are derived from " + profile.manufacturer + " " + profile.designation + ". " + profile.assemblyLimitations + " The sprocket remains a pitch-circle reference only; this is not a manufacturing assembly."
      : "Each link has an independent centerline identity and follows the solved closed path; no manufacturer profile is selected, so chain-link solids and sprocket-tooth contact are not asserted.",
  };
}
