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
});
