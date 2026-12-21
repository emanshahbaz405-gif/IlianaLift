/* global describe, expect, it */
import { liftDesignEngine } from "../src/engineering/liftDesignEngine";

describe("preliminary lift design engine regression cases migrated from Floot snapshot", () => {
  const base = {
    system: "passenger" as const,
    drive: "traction" as const,
    floors: 6,
    travelMm: 18000,
    ratedPersons: 8,
    carWidthMm: 1100,
    carDepthMm: 1400,
    shaftWidthMm: 1800,
    shaftDepthMm: 1900,
    doorWidthMm: 800,
    pitMm: 1400,
    overheadMm: 4200,
    speedMs: 1,
    carMassKg: 900,
    balanceFactor: 0.45,
    efficiency: 0.8,
  };

  it("retains repeatable preliminary geometry and load estimates", () => {
    const result = liftDesignEngine(base);
    expect(result.valid).toBe(true);
    expect(result.ratedLoadKg).toBe(600);
    expect(result.carAreaM2).toBeCloseTo(1.54, 6);
    expect(result.shaftAreaM2).toBeCloseTo(3.42, 6);
    expect(result.widthClearanceMm).toBe(700);
    expect(result.averageFloorRiseMm).toBe(3600);
    expect(result.counterweightMassEstimateKg).toBe(1170);
    expect(result.steadyStatePowerEstimateKw).toBeCloseTo(4.04524, 3);
    expect(result.calculationModelVersion).toBe("preliminary-1");
  });

  it("keeps rated capacity on whole-person increments of 75 kg", () => {
    expect(liftDesignEngine({ ...base, ratedPersons: 10 }).ratedLoadKg).toBe(750);
    expect(liftDesignEngine({ ...base, ratedPersons: 10.5 }).valid).toBe(false);
  });

  it("rejects impossible inputs and reports envelope warnings", () => {
    const result = liftDesignEngine({ ...base, floors: 1, shaftWidthMm: 900 });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.warnings.some((warning) => warning.includes("does not fit"))).toBe(true);
  });
});
