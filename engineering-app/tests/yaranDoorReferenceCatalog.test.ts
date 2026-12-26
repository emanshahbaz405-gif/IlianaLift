/* global describe, expect, it */
import { YARAN_DOOR_REFERENCE_CATALOG } from "../src/engineering/yaranDoorReferenceCatalog";
import { buildDoorMechanismParts, type DoorCadEnvelope } from "../src/engineering/doorMechanismGeometry";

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
});
