import { liftDesignEngine } from "./liftDesignEngine";

describe("liftDesignEngine", () => {
  const base = { system: "passenger" as const, drive: "traction" as const, floors: 6, travelMm: 18000, ratedPersons: 8, carWidthMm: 1100, carDepthMm: 1400, shaftWidthMm: 1800, shaftDepthMm: 1900, doorWidthMm: 800, pitMm: 1400, overheadMm: 4200, speedMs: 1, carMassKg: 900, balanceFactor: 0.45, efficiency: 0.8 };
  it("calculates repeatable preliminary geometry and load estimates", () => {
    const result = liftDesignEngine(base);
    expect(result.valid).toBeTrue();
    expect(result.ratedLoadKg).toBe(600);
    expect(result.carAreaM2).toBeCloseTo(1.54, 6);
    expect(result.shaftAreaM2).toBeCloseTo(3.42, 6);
    expect(result.widthClearanceMm).toBe(700);
    expect(result.averageFloorRiseMm).toBe(3600);
    expect(result.counterweightMassEstimateKg).toBe(1170);
    expect(result.steadyStatePowerEstimateKw).toBeCloseTo(4.04524, 3);
  });
  it("rejects impossible input and reports envelope warnings", () => {
    const result = liftDesignEngine({ ...base, floors: 1, shaftWidthMm: 900 });
    expect(result.valid).toBeFalse();
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.warnings.some(item => item.includes("does not fit"))).toBeTrue();
  });
});
