/* global describe, expect, it */
import { validateManufacturerEnvelopeMm } from "../src/engineering/manufacturerCadValidation";
import { MANUFACTURER_REFERENCE_CATALOG } from "../src/engineering/manufacturerReferenceCatalog";

describe("manufacturer CAD envelope validation", () => {
  it("compares imported STEP extents independent of model orientation", () => {
    const result = validateManufacturerEnvelopeMm(
      { minX: 0, maxX: 65, minY: 0, maxY: 5000, minZ: 0, maxZ: 70 },
      [5000, 70, 65], [1, 0.2, 0.2]
    );
    expect(result.measuredDimensionsMm).toEqual([5000, 70, 65]);
    expect(result.passed).toBe(true);
  });

  it("rejects a geometry outside the explicitly supplied tolerance", () => {
    const result = validateManufacturerEnvelopeMm(
      { minX: 0, maxX: 66, minY: 0, maxY: 5000, minZ: 0, maxZ: 70 },
      [5000, 70, 65], [1, 0.2, 0.2]
    );
    expect(result.passed).toBe(false);
    expect(result.deviationsMm).toEqual([0, 0, 1]);
  });

  it("keeps MGV25M data aligned to the current manual and preserves rope-load direction limits", () => {
    const machine = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === "montanari-mgv25m-mgv25152803b700");
    expect(machine?.sourceRevision).toBe("Rev11_04_2026");
    expect(machine?.geometryStatus).toBe("reference-data-only");
    const values = new Map(machine?.values.map(item => [item.label, item.value]));
    expect(values.get("Static load · downward rope load direction")).toBe(3400);
    expect(values.get("Static load · upward rope load direction")).toBe(1800);
    expect(values.get("Static load · lateral rope load direction")).toBe(1000);
    expect(values.get("210 mm sheave compatible rope diameter")).toBe(6.5);
    expect(values.get("210 mm sheave rope count / pitch")).toContain("3–8 ropes / 12 mm");
    expect(machine?.note).toContain("do not generate or approve a manufacturing solid");
  });

  it("rejects zero-size and invalid bounds instead of silently accepting them", () => {
    expect(() => validateManufacturerEnvelopeMm(
      { minX: 0, maxX: 0, minY: 0, maxY: 10, minZ: 0, maxZ: 10 },
      [10, 10, 1], [0.1, 0.1, 0.1]
    )).toThrow(/positive extents/);
  });

  it("retains I.S.B. T66/T66H manufacturer dimensions without inventing bush or sprocket geometry", () => {
    for (const [id, pitch, plateThickness, tensile, attachment] of [
      ["isb-t66-type-i", 66.667, 4.8, 147, "I"],
      ["isb-t66h-type-ii", 66.667, 5.6, 215.6, "II"],
    ] as const) {
      const chain = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === id);
      expect(chain?.manufacturer).toContain("I.S.B.");
      expect(chain?.geometryStatus).toBe("reference-data-only");
      const values = new Map(chain?.values.map(item => [item.label, item.value]));
      expect(values.get("Pitch")).toBe(pitch);
      expect(values.get("Plate thickness T")).toBe(plateThickness);
      expect(values.get("Minimum tensile strength Qmin")).toBe(tensile);
      expect(values.get("Attachment type")).toBe(attachment);
      expect(chain?.note).toContain("Do not infer");
    }
  });

});
