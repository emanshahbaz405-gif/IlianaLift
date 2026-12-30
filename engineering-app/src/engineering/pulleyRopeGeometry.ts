import type { Vector3Mm } from "./mechanismKinematics";

export type PulleyCircle2D = {
  center: Vector3Mm;
  radiusMm: number;
};

export type PulleyTangentMode = "external" | "internal";
export type PulleyTangentBranch = -1 | 1;
export type PulleyWrapDirection = -1 | 1;

export type PulleyTangentSolution = {
  firstPoint: Vector3Mm;
  secondPoint: Vector3Mm;
  tangentDirection: Vector3Mm;
};

const finitePoint = (point: Vector3Mm, label: string): void => {
  if (![point.x, point.y, point.z].every(Number.isFinite)) throw new Error(label + " must have finite coordinates.");
};

const positiveRadius = (radius: number): void => {
  if (!Number.isFinite(radius) || radius <= 0) throw new Error("Pulley radius must be finite and positive.");
};

const unit2 = (x: number, z: number): { x: number; z: number } => {
  const length = Math.hypot(x, z);
  if (!Number.isFinite(length) || length <= 1e-9) throw new Error("Pulley tangent centers or anchor cannot coincide.");
  return { x: x / length, z: z / length };
};

const dot2 = (a: { x: number; z: number }, b: { x: number; z: number }): number => a.x * b.x + a.z * b.z;

export function solvePulleyCommonTangent(
  first: PulleyCircle2D,
  second: PulleyCircle2D,
  mode: PulleyTangentMode,
  branch: PulleyTangentBranch,
): PulleyTangentSolution {
  finitePoint(first.center, "First pulley center");
  finitePoint(second.center, "Second pulley center");
  positiveRadius(first.radiusMm);
  positiveRadius(second.radiusMm);
  if (first.center.y !== second.center.y) throw new Error("Pulley tangent circles must share one rope plane.");
  const delta = { x: second.center.x - first.center.x, z: second.center.z - first.center.z };
  const distance = Math.hypot(delta.x, delta.z);
  if (distance <= 1e-9) throw new Error("Pulley centers must be distinct.");
  const axis = { x: delta.x / distance, z: delta.z / distance };
  const perpendicular = { x: -axis.z, z: axis.x };
  let normal: { x: number; z: number };
  if (mode === "external") {
    const ratio = (first.radiusMm - second.radiusMm) / distance;
    if (Math.abs(ratio) >= 1) throw new Error("Pulley centers are too close for an external common tangent.");
    const side = Math.sqrt(1 - ratio * ratio) * branch;
    normal = { x: axis.x * ratio + perpendicular.x * side, z: axis.z * ratio + perpendicular.z * side };
  } else {
    const ratio = (first.radiusMm + second.radiusMm) / distance;
    if (ratio >= 1) throw new Error("Pulley centers are too close for an internal common tangent.");
    const side = Math.sqrt(1 - ratio * ratio) * branch;
    normal = { x: axis.x * ratio + perpendicular.x * side, z: axis.z * ratio + perpendicular.z * side };
  }
  const firstPoint = { x: first.center.x + normal.x * first.radiusMm, y: first.center.y, z: first.center.z + normal.z * first.radiusMm };
  const sign = mode === "external" ? 1 : -1;
  const secondPoint = { x: second.center.x + sign * normal.x * second.radiusMm, y: second.center.y, z: second.center.z + sign * normal.z * second.radiusMm };
  const tangentDirection = unit2(secondPoint.x - firstPoint.x, secondPoint.z - firstPoint.z);
  const firstRadial = unit2(firstPoint.x - first.center.x, firstPoint.z - first.center.z);
  const secondRadial = unit2(secondPoint.x - second.center.x, secondPoint.z - second.center.z);
  if (Math.abs(dot2(firstRadial, tangentDirection)) > 1e-7 || Math.abs(dot2(secondRadial, tangentDirection)) > 1e-7) {
    throw new Error("Computed pulley tangent failed its perpendicularity check.");
  }
  return { firstPoint, secondPoint, tangentDirection: { x: tangentDirection.x, y: 0, z: tangentDirection.z } };
}

function solvePointTangent(anchor: Vector3Mm, pulley: PulleyCircle2D, branch: PulleyTangentBranch): Vector3Mm {
  finitePoint(anchor, "Rope anchor");
  finitePoint(pulley.center, "Pulley center");
  positiveRadius(pulley.radiusMm);
  if (Math.abs(anchor.y - pulley.center.y) > 1e-7) throw new Error("Rope anchors and pulleys must share one rope plane.");
  const delta = { x: anchor.x - pulley.center.x, z: anchor.z - pulley.center.z };
  const distance = Math.hypot(delta.x, delta.z);
  if (distance <= pulley.radiusMm + 1e-7) throw new Error("Rope anchor must be outside the pulley pitch circle.");
  const axis = { x: delta.x / distance, z: delta.z / distance };
  const perpendicular = { x: -axis.z, z: axis.x };
  const radial = pulley.radiusMm / distance;
  const side = Math.sqrt(1 - radial * radial) * branch;
  const normal = { x: axis.x * radial + perpendicular.x * side, z: axis.z * radial + perpendicular.z * side };
  return { x: pulley.center.x + normal.x * pulley.radiusMm, y: pulley.center.y, z: pulley.center.z + normal.z * pulley.radiusMm };
}

function sampleArc(
  center: Vector3Mm,
  radiusMm: number,
  start: Vector3Mm,
  end: Vector3Mm,
  direction: PulleyWrapDirection,
  segments: number,
): Vector3Mm[] {
  const startAngle = Math.atan2(start.z - center.z, start.x - center.x);
  const endAngle = Math.atan2(end.z - center.z, end.x - center.x);
  const fullTurn = Math.PI * 2;
  const delta = direction > 0
    ? ((endAngle - startAngle) % fullTurn + fullTurn) % fullTurn
    : -(((startAngle - endAngle) % fullTurn + fullTurn) % fullTurn);
  return Array.from({ length: segments + 1 }, (_, index) => {
    const angle = startAngle + delta * index / segments;
    return { x: center.x + Math.cos(angle) * radiusMm, y: center.y, z: center.z + Math.sin(angle) * radiusMm };
  });
}

export type PulleyRopeContactRange = {
  pulleyIndex: number;
  incomingTangentSegmentIndex: number;
  arcStartSegmentIndex: number;
  arcEndSegmentIndex: number;
  outgoingTangentSegmentIndex: number;
};

export type PulleyRopePathResult = {
  points: Vector3Mm[];
  pulleyContactRanges: PulleyRopeContactRange[];
};

/** Builds an open rope centerline and the exact segment ranges that are intended to wrap each pulley. */
export function buildPulleyRopePathWithContacts(
  startAnchor: Vector3Mm,
  endAnchor: Vector3Mm,
  pulleys: PulleyCircle2D[],
  options: {
    startBranch: PulleyTangentBranch;
    endBranch: PulleyTangentBranch;
    tangentModes: PulleyTangentMode[];
    tangentBranches: PulleyTangentBranch[];
    wrapDirections: PulleyWrapDirection[];
    arcSegments?: number;
  },
): PulleyRopePathResult {
  if (pulleys.length < 1) throw new Error("A rope route requires at least one pulley.");
  if (options.tangentModes.length !== pulleys.length - 1 || options.tangentBranches.length !== pulleys.length - 1 || options.wrapDirections.length !== pulleys.length) {
    throw new Error("Rope route tangent and wrap definitions do not match its pulley count.");
  }
  const segments = options.arcSegments ?? 16;
  if (!Number.isInteger(segments) || segments < 2 || segments > 256) throw new Error("Pulley arc segment count must be between 2 and 256.");
  const startContact = solvePointTangent(startAnchor, pulleys[0], options.startBranch);
  const endContact = solvePointTangent(endAnchor, pulleys[pulleys.length - 1], options.endBranch);
  const between = pulleys.slice(0, -1).map((pulley, index) =>
    solvePulleyCommonTangent(pulley, pulleys[index + 1], options.tangentModes[index], options.tangentBranches[index]));
  const route: Vector3Mm[] = [{ ...startAnchor }];
  const contactRanges: PulleyRopeContactRange[] = [];
  const append = (point: Vector3Mm) => {
    const previous = route[route.length - 1];
    if (Math.hypot(point.x - previous.x, point.y - previous.y, point.z - previous.z) > 1e-8) route.push(point);
  };
  append(startContact);
  for (let index = 0; index < pulleys.length; index++) {
    const incoming = index === 0 ? startContact : between[index - 1].secondPoint;
    const outgoing = index === pulleys.length - 1 ? endContact : between[index].firstPoint;
    const incomingTangentSegmentIndex = route.length - 2;
    const arcStartSegmentIndex = route.length - 1;
    const arc = sampleArc(pulleys[index].center, pulleys[index].radiusMm, incoming, outgoing, options.wrapDirections[index], segments);
    for (let arcIndex = 1; arcIndex < arc.length; arcIndex++) append(arc[arcIndex]);
    const arcEndSegmentIndex = route.length - 2;
    contactRanges.push({
      pulleyIndex: index,
      incomingTangentSegmentIndex,
      arcStartSegmentIndex,
      arcEndSegmentIndex,
      outgoingTangentSegmentIndex: arcEndSegmentIndex + 1,
    });
    if (index < between.length) append(between[index].secondPoint);
  }
  append(endAnchor);
  return { points: route, pulleyContactRanges: contactRanges };
}

/** Backward-compatible centerline-only wrapper. */
export function buildPulleyRopePath(
  startAnchor: Vector3Mm,
  endAnchor: Vector3Mm,
  pulleys: PulleyCircle2D[],
  options: {
    startBranch: PulleyTangentBranch;
    endBranch: PulleyTangentBranch;
    tangentModes: PulleyTangentMode[];
    tangentBranches: PulleyTangentBranch[];
    wrapDirections: PulleyWrapDirection[];
    arcSegments?: number;
  },
): Vector3Mm[] {
  return buildPulleyRopePathWithContacts(startAnchor, endAnchor, pulleys, options).points;
}
