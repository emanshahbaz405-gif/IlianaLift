/* global describe, expect, it */
import { validateManufacturerEnvelopeMm } from "../src/engineering/manufacturerCadValidation";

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

  it("rejects zero-size and invalid bounds instead of silently accepting them", () => {
    expect(() => validateManufacturerEnvelopeMm(
      { minX: 0, maxX: 0, minY: 0, maxY: 10, minZ: 0, maxZ: 10 },
      [10, 10, 1], [0.1, 0.1, 0.1]
    )).toThrow(/positive extents/);
  });
});
