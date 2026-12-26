/* global describe, expect, it */
import { YARAN_DOOR_REFERENCE_CATALOG } from "../src/engineering/yaranDoorReferenceCatalog";
import { buildDoorMechanismParts, type DoorCadEnvelope } from "../src/engineering/doorMechanismGeometry";
import { evaluateTelescopicMotionLaw } from "../src/engineering/doorFamilyParametrics";

describe("Yaran door reference catalogue", () => {
  it("contains ten uniquely identified cabin and landing door variants", () => {
    expect(YARAN_DOOR_REFERENCE_CATALOG).toHaveLength(10);
    expect(new Set(YARAN_DOOR_REFERENCE_CATALOG.map(item => item.id)).size).toBe(10);
    expect(new Set(YARAN_DOOR_REFERENCE_CATALOG.map(item => item.location))).toEqual(new Set(["cabin", "landing"]));
  });

  it("preserves source page, opening width and height ranges", () => {
    for (const item of YARAN_DOOR_REFERENCE_CATALOG) {
      expect(item.source.page).toBeGreaterThanOrEqual(90);
      expect(item.source.page).toBeLessThanOrEqual(95);
      expect(item.openingWidthMm).toEqual({ min: 700, max: 1600 });
      expect(item.openingHeightMm).toEqual({ min: 2000, max: 2300 });
      expect(item.source.documentPages).toBe(96);
      expect(item.source.telegramMessageId).toBe(47);
    }
  });

  it("keeps the catalog family and motion metadata explicit without certifying geometry", () => {
    expect(YARAN_DOOR_REFERENCE_CATALOG.some(item => item.model === "M2P" && item.opening === "center-opening")).toBe(true);
    expect(YARAN_DOOR_REFERENCE_CATALOG.some(item => item.model === "T2P-L" && item.opening === "telescopic-left")).toBe(true);
    expect(YARAN_DOOR_REFERENCE_CATALOG.some(item => item.model === "T2P-R" && item.opening === "telescopic-right")).toBe(true);
    expect(YARAN_DOOR_REFERENCE_CATALOG.some(item => item.model === "T3P-L" && item.panelCount === 3)).toBe(true);
    expect(YARAN_DOOR_REFERENCE_CATALOG.some(item => item.model === "T3P-R" && item.panelCount === 3)).toBe(true);
    expect(YARAN_DOOR_REFERENCE_CATALOG.every(item => item.geometryStatus === "reference-data-only" && item.motionStatus === "unverified")).toBe(true);
  });

  it("uses the selected Yaran model to set the cabin or landing leaf count and source identity", () => {
    const parent: DoorCadEnvelope = {
      id: "cabin-door-test", kind: "door", name: "Cabin door", x: 0, y: 0, z: 0,
      width: 900, depth: 40, height: 2100, material: "test", editable: true,
      side: "front", doorOpening: "telescopic",
    };
    const t3p = buildDoorMechanismParts(parent, {
      doorOpening: "telescopic", doorWidthMm: 900, doorHeightMm: 2100, doorSlideDirection: "left",
      yaranCabinDoorModelId: "yaran-cabin-h3-2-t3p-l",
    } as never);
    expect(t3p.filter(part => part.kind === "door-leaf")).toHaveLength(3);
    expect(t3p.every(part => part.manufacturerModelId === "yaran-cabin-h3-2-t3p-l")).toBe(true);
    expect(t3p.every(part => part.manufacturerModel === "T3P-L")).toBe(true);

    const landing: DoorCadEnvelope = { ...parent, id: "landing-door-test", kind: "landing-door" };
    const m2p = buildDoorMechanismParts(landing, {
      doorOpening: "center", doorWidthMm: 900, doorHeightMm: 2100,
      yaranLandingDoorModelId: "yaran-landing-h1-m2p",
    } as never);
    expect(m2p.filter(part => part.kind === "door-leaf")).toHaveLength(2);
    expect(m2p.every(part => part.manufacturerModelId === "yaran-landing-h1-m2p")).toBe(true);
  });
  it("keeps all generated Yaran parts as unverified envelopes and links hangers and shoes to their leaf", () => {
    const parent: DoorCadEnvelope = {
      id: "cabin-door-relations", kind: "door", name: "Cabin door", x: 0, y: 0, z: 0,
      width: 900, depth: 40, height: 2100, material: "test", editable: true,
      side: "front", doorOpening: "center",
    };
    const parts = buildDoorMechanismParts(parent, {
      doorOpening: "center", doorWidthMm: 900, doorHeightMm: 2100,
      yaranCabinDoorModelId: "yaran-cabin-h1-1-m2p", doorOpeningFraction: 1,
    } as never);
    expect(parts.every(part => part.geometryStatus === "layout-envelope-unverified")).toBe(true);
    expect(parts.every(part => part.motionStatus === "unverified")).toBe(true);
    expect(parts.every(part => part.motionTravelMm === undefined && part.motionFraction === undefined)).toBe(true);
    for (let i = 1; i <= 2; i++) {
      const leaf = parts.find(part => part.id === parent.id + "--leaf-" + i);
      const hanger = parts.find(part => part.id === parent.id + "--hanger-" + i);
      const shoe = parts.find(part => part.id === parent.id + "--shoe-" + i);
      expect(hanger?.attachmentPartId).toBe(leaf?.id);
      expect(shoe?.attachmentPartId).toBe(leaf?.id);
    }
  });

  it("does not apply a landing-door catalogue model to a cabin-door envelope", () => {
    const parent: DoorCadEnvelope = {
      id: "wrong-location-test", kind: "door", name: "Cabin door", x: 0, y: 0, z: 0,
      width: 900, depth: 40, height: 2100, material: "test", editable: true,
      side: "front", doorOpening: "side",
    };
    const parts = buildDoorMechanismParts(parent, {
      doorOpening: "side", doorWidthMm: 900, doorHeightMm: 2100,
      yaranCabinDoorModelId: "yaran-landing-h1-m2p",
    } as never);
    expect(parts.every(part => part.manufacturerModelId === undefined)).toBe(true);
    expect(parts.filter(part => part.kind === "door-leaf")).toHaveLength(1);
  });


  it("propagates width and height datums while leaving manufacturing dimensions unresolved", () => {
    const parent: DoorCadEnvelope = {
      id: "datum-propagation", kind: "door", name: "Door", x: 10, y: 20, z: 30,
      width: 900, depth: 40, height: 2100, material: "test", editable: true,
      side: "front", doorOpening: "center",
    };
    const baseline = buildDoorMechanismParts(parent, { doorWidthMm: 900, doorHeightMm: 2100, doorOpening: "center" } as never);
    const changed = buildDoorMechanismParts({ ...parent, width: 1100, height: 2200 }, { doorWidthMm: 1100, doorHeightMm: 2200, doorOpening: "center" } as never);
    const beforeLeaf = baseline.find(part => part.id.endsWith("--leaf-1"))!;
    const afterLeaf = changed.find(part => part.id.endsWith("--leaf-1"))!;
    expect(afterLeaf.width).not.toBe(beforeLeaf.width);
    expect(afterLeaf.height).toBe(2200);
    expect(afterLeaf.parametricBinding.datumReferences.width.valueMm).toBe(1100);
    expect(afterLeaf.parametricBinding.datumReferences.height.valueMm).toBe(2200);
    expect(Object.values(afterLeaf.parametricBinding.familyDimensions).every(dimension => dimension.valueMm === null && dimension.evidence === "unresolved")).toBe(true);
    const staleEnvelope = buildDoorMechanismParts(parent, { doorWidthMm: 1100, doorHeightMm: 2200, doorOpening: "center" } as never);
    const staleLeaf = staleEnvelope.find(part => part.id.endsWith("--leaf-1"))!;
    expect(staleLeaf.parametricBinding.datumReferences.width.valueMm).toBe(1100);
    expect(staleLeaf.parametricBinding.datumReferences.height.valueMm).toBe(2200);
    expect(changed.find(part => part.id.endsWith("--track-top"))?.parametricBinding.role).toBe("upper-track");
    expect(changed.find(part => part.id.endsWith("--track-bottom"))?.parametricBinding.role).toBe("lower-guide");
  });

  it("does not propagate a door edit into a separate assembly", () => {
    const parent: DoorCadEnvelope = {
      id: "door-b", kind: "door", name: "B", x: 3000, y: 0, z: 0,
      width: 900, depth: 40, height: 2100, material: "test", editable: true,
      side: "front", doorOpening: "center",
    };
    const before = buildDoorMechanismParts(parent, { doorWidthMm: 900, doorHeightMm: 2100, doorOpening: "center" } as never);
    const after = buildDoorMechanismParts(parent, { doorWidthMm: 900, doorHeightMm: 2100, doorOpening: "center" } as never);
    expect(after).toEqual(before);
    expect(after.every(part => part.doorAssemblyId === "door-b")).toBe(true);
    expect(after.every(part => !part.parametricBinding.dependencies.includes("door-a--leaf-1"))).toBe(true);
  });

  it("requires complete source-backed telescopic ratios and endpoints before evaluating motion", () => {
    expect(evaluateTelescopicMotionLaw(undefined)).toBeNull();
    expect(evaluateTelescopicMotionLaw({
      panelCount: 3, direction: "left", closedEndpointMm: 0, openEndpointMm: 500,
      relativeTravelRatios: [], evidence: "manufacturer-source", sourceRef: "Yaran p.92",
    })).toBeNull();
    expect(evaluateTelescopicMotionLaw({
      panelCount: 3, direction: "left", closedEndpointMm: 0, openEndpointMm: -500,
      relativeTravelRatios: [1, 0.5, 0.25], evidence: "manufacturer-source", sourceRef: "test-fixture:synthetic-ratios",
    })?.panelPositionsMm).toEqual([-500, -250, -125]);
    expect(evaluateTelescopicMotionLaw({
      panelCount: 3, direction: "right", closedEndpointMm: 0, openEndpointMm: 500,
      relativeTravelRatios: [1, 0.5, 0.25], evidence: "manufacturer-source", sourceRef: "",
    })).toBeNull();
  });

});
