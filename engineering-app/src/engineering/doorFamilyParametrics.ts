export type DoorFamilyPartRole = "leaf" | "upper-track" | "lower-guide" | "hanger" | "shoe" | "operator";
export type DoorDimensionEvidence = "unresolved" | "project-input" | "manufacturer-source";
export type DoorParametricDimension = {
  valueMm: number | null;
  evidence: DoorDimensionEvidence;
  sourceRef: string | null;
};
export type DoorParametricBinding = {
  assemblyId: string;
  partId: string;
  attachmentPartId: string;
  role: DoorFamilyPartRole;
  datumReferences: {
    width: { parameter: "doorWidthMm"; valueMm: number; evidence: "project-input" };
    height: { parameter: "doorHeightMm"; valueMm: number | null; evidence: "project-input" | "unresolved" };
  };
  dependencies: string[];
  familyDimensions: {
    width: DoorParametricDimension;
    depth: DoorParametricDimension;
    height: DoorParametricDimension;
  };
  geometryStatus: "reference-envelope-unverified";
};
type BindingInput = {
  assemblyId: string;
  partId: string;
  componentKind: "door-leaf" | "door-track" | "door-hanger" | "door-shoe" | "door-operator";
  componentRole: string;
  attachmentPartId: string;
  doorWidthMm: number;
  doorHeightMm: number | null;
};
const unresolvedDimension = (): DoorParametricDimension => ({
  valueMm: null,
  evidence: "unresolved",
  sourceRef: null,
});
function roleFor(kind: BindingInput["componentKind"], componentRole: string): DoorFamilyPartRole {
  if (kind === "door-leaf") return "leaf";
  if (kind === "door-track") return componentRole.includes("lower") ? "lower-guide" : "upper-track";
  if (kind === "door-hanger") return "hanger";
  if (kind === "door-shoe") return "shoe";
  return "operator";
}
/** Binds each envelope to central project datums while keeping manufacturing dimensions explicitly unresolved. */
export function createDoorParametricBinding(input: BindingInput): DoorParametricBinding {
  const role = roleFor(input.componentKind, input.componentRole);
  const dependencies = role === "leaf"
    ? ["doorWidthMm", "doorHeightMm"]
    : role === "upper-track" || role === "lower-guide" || role === "operator"
      ? ["doorWidthMm", "doorHeightMm"]
      : ["doorWidthMm", "doorHeightMm", input.attachmentPartId];
  return {
    assemblyId: input.assemblyId,
    partId: input.partId,
    attachmentPartId: input.attachmentPartId,
    role,
    datumReferences: {
      width: { parameter: "doorWidthMm", valueMm: input.doorWidthMm, evidence: "project-input" },
      height: { parameter: "doorHeightMm", valueMm: input.doorHeightMm, evidence: input.doorHeightMm === null ? "unresolved" : "project-input" },
    },
    dependencies,
    familyDimensions: {
      width: unresolvedDimension(),
      depth: unresolvedDimension(),
      height: unresolvedDimension(),
    },
    geometryStatus: "reference-envelope-unverified",
  };
}
export type TelescopicMotionLawInput = {
  panelCount: number;
  direction: "left" | "right";
  closedEndpointMm: number;
  openEndpointMm: number;
  relativeTravelRatios: number[];
  evidence: "manufacturer-source";
  sourceRef: string;
};
export type TelescopicMotionEvaluation = {
  status: "evaluated-from-explicit-inputs";
  direction: "left" | "right";
  panelPositionsMm: number[];
  totalTravelMm: number;
  sourceRef: string;
};
/** Returns null unless every kinematic input is explicitly supplied and source-backed. No ratios or endpoints are inferred. */
export function evaluateTelescopicMotionLaw(input: TelescopicMotionLawInput | null | undefined): TelescopicMotionEvaluation | null {
  if (!input || input.evidence !== "manufacturer-source" || !input.sourceRef.trim()) return null;
  if (!Number.isInteger(input.panelCount) || input.panelCount < 2 || input.relativeTravelRatios.length !== input.panelCount) return null;
  if (!Number.isFinite(input.closedEndpointMm) || !Number.isFinite(input.openEndpointMm)) return null;
  if (input.relativeTravelRatios.some(ratio => !Number.isFinite(ratio) || ratio < 0 || ratio > 1)) return null;
  const signedTravelMm = input.openEndpointMm - input.closedEndpointMm;
  if ((input.direction === "left" && signedTravelMm > 0) || (input.direction === "right" && signedTravelMm < 0)) return null;
  return {
    status: "evaluated-from-explicit-inputs",
    direction: input.direction,
    panelPositionsMm: input.relativeTravelRatios.map(ratio => input.closedEndpointMm + signedTravelMm * ratio),
    totalTravelMm: Math.abs(signedTravelMm),
    sourceRef: input.sourceRef,
  };
}
