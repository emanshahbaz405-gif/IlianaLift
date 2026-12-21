/* global describe, expect, it */
import { evaluateHoleShaftFit, evaluateToleranceStack, type ToleranceStackDimension } from "../src/engineering/toleranceStack";

const dimension = (patch: Partial<ToleranceStackDimension> = {}): ToleranceStackDimension => ({
  id: "d1",
  label: "Dimension",
  nominalMm: 10,
  lowerDeviationMm: -0.1,
  upperDeviationMm: 0.2,
  direction: 1,
  sourceDocument: "https://manufacturer.example/datasheet.pdf",
  sourceRevision: "Rev C",
  verified: true,
  ...patch,
});

describe("source-aware assembly tolerance calculations", () => {
  it("calculates worst-case and RSS limits with signed dimension chains", () => {
    const result = evaluateToleranceStack([
      dimension({ id: "housing", nominalMm: 100, lowerDeviationMm: -0.2, upperDeviationMm: 0.2, direction: 1 }),
      dimension({ id: "spacer", nominalMm: 10, lowerDeviationMm: -0.1, upperDeviationMm: 0.1, direction: 1 }),
      dimension({ id: "bearing-seat", nominalMm: 20, lowerDeviationMm: -0.05, upperDeviationMm: 0.05, direction: -1 }),
    ]);
    expect(result.nominalMm).toBe(90);
    expect(result.worstCaseMinimumMm).toBeCloseTo(89.65, 8);
    expect(result.worstCaseMaximumMm).toBeCloseTo(90.35, 8);
    expect(result.rssMinimumMm).toBeLessThan(90);
    expect(result.rssMaximumMm).toBeGreaterThan(90);
    expect(result.status).toBe("verified");
  });

  it("does not claim a verified stack when a dimension has no reviewed source revision", () => {
    const result = evaluateToleranceStack([
      dimension({ id: "documented" }),
      dimension({ id: "estimated", verified: false, sourceDocument: undefined, sourceRevision: undefined }),
    ]);
    expect(result.status).toBe("unverified");
    expect(result.unverifiedDimensionIds).toEqual(["estimated"]);
  });

  it("rejects duplicate IDs, non-finite dimensions and inverted tolerance limits", () => {
    expect(() => evaluateToleranceStack([dimension(), dimension()])).toThrow("یکتا");
    expect(() => evaluateToleranceStack([dimension({ nominalMm: Number.NaN })])).toThrow("معتبر نیست");
    expect(() => evaluateToleranceStack([dimension({ lowerDeviationMm: 0.2, upperDeviationMm: -0.2 })])).toThrow("معتبر نیست");
  });

  it("classifies hole and shaft fit from limit dimensions", () => {
    const hole = dimension({ id: "hole", nominalMm: 20, lowerDeviationMm: 0, upperDeviationMm: 0.02 });
    const shaft = dimension({ id: "shaft", nominalMm: 19.98, lowerDeviationMm: -0.01, upperDeviationMm: 0 });
    const clearance = evaluateHoleShaftFit(hole, shaft);
    expect(clearance.nominalClearanceMm).toBeCloseTo(0.02, 8);
    expect(clearance.minimumClearanceMm).toBeCloseTo(0.02, 8);
    expect(clearance.fit).toBe("clearance");
    expect(clearance.status).toBe("verified");

    const interference = evaluateHoleShaftFit(
      dimension({ id: "tight-hole", nominalMm: 20, lowerDeviationMm: -0.02, upperDeviationMm: 0 }),
      dimension({ id: "large-shaft", nominalMm: 20.05, lowerDeviationMm: 0, upperDeviationMm: 0.02 }),
    );
    expect(interference.fit).toBe("interference");
    expect(interference.maximumClearanceMm).toBeLessThan(0);
  });

  it("reports transition fits when the clearance interval crosses zero", () => {
    const result = evaluateHoleShaftFit(
      dimension({ id: "transition-hole", nominalMm: 20, lowerDeviationMm: -0.02, upperDeviationMm: 0.02 }),
      dimension({ id: "transition-shaft", nominalMm: 20, lowerDeviationMm: -0.01, upperDeviationMm: 0.01 }),
    );
    expect(result.fit).toBe("transition");
    expect(result.minimumClearanceMm).toBeLessThan(0);
    expect(result.maximumClearanceMm).toBeGreaterThan(0);
  });
});
