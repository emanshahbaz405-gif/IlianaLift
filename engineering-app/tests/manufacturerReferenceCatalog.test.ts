/* global describe, expect, it */
import { MANUFACTURER_REFERENCE_CATALOG } from "../src/engineering/manufacturerReferenceCatalog";

describe("traceable manufacturer reference catalog", () => {
  it("keeps unique manufacturer/designation records with source and explicit geometry status", () => {
    const ids = MANUFACTURER_REFERENCE_CATALOG.map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of MANUFACTURER_REFERENCE_CATALOG) {
      expect(item.manufacturer.trim().length).toBeGreaterThan(0);
      expect(item.designation.trim().length).toBeGreaterThan(0);
      expect(item.sourceUrl.startsWith("https://")).toBe(true);
      expect(item.sourceDocument.trim().length).toBeGreaterThan(0);
      expect(item.sourceStatus).toBe("catalogue-reference-needs-current-revision-review");
      expect(["reference-data-only", "published-envelope-only"]).toContain(item.geometryStatus);
      expect(item.values.length).toBeGreaterThan(0);
    }
  });

  it("retains T70/A drawing-level dimensions and explicit mapped tolerances", () => {
    const rail = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "celikray-t70-a");
    expect(rail?.sourceRevision).toBe("Rev01");
    expect(rail?.values.some(value => value.label === "Hole diameter D" && value.value === 13)).toBe(true);
    expect(rail?.tolerances?.find(value => value.dimension === "B1")).toEqual({ dimension: "B1", lowerDeviationMm: -1.5, upperDeviationMm: 1.5 });
    expect(rail?.tolerances?.find(value => value.dimension === "L")).toEqual({ dimension: "L", lowerDeviationMm: -2, upperDeviationMm: 2 });
  });

  it("retains the documented hydraulic catalogue families without fabricating CAD geometry", () => {
    const hydraulic = MANUFACTURER_REFERENCE_CATALOG.filter(item => item.manufacturer === "Blain Hydraulics GmbH");
    expect(hydraulic.map(item => item.designation)).toEqual(expect.arrayContaining(["EV valve · 3/4 inch", "KV1P / KV1S / KV2P / KV2S", "R10 / R10L / R10+DK+ES", "PU60", "PU150", "PU250"]));
    expect(hydraulic.filter(item => item.geometryStatus === "reference-data-only")).toHaveLength(3);
    expect(hydraulic.filter(item => item.geometryStatus === "published-envelope-only")).toHaveLength(3);
  });

  it("does not mark catalogue-only references as manufacturer-verified or native CAD imports", () => {
    expect(MANUFACTURER_REFERENCE_CATALOG.every(item => item.sourceStatus === "catalogue-reference-needs-current-revision-review")).toBe(true);
    expect(MANUFACTURER_REFERENCE_CATALOG.every(item => item.geometryStatus !== "native-cad-import")).toBe(true);
  });
});
