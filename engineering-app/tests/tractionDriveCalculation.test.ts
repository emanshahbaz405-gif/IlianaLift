/* global describe, expect, it */
import { calculateTractionDriveModel, type TractionDriveCalculationInput } from "../src/engineering/tractionDriveCalculation";

const base: TractionDriveCalculationInput = {
  ratedLoadKg: 600,
  carMassKg: 900,
  balanceFactor: 0.5,
  travelMm: 18000,
  carSpeedMs: 1,
  driveEfficiency: 0.85,
  suspensionRatio: 1,
  ropeCount: 6,
  ropeDiameterMm: 10,
  sheaveGrooveCount: 6,
  ropeLinearMassKgPerM: 0.5,
  ropeMinimumBreakingLoadKN: 40,
  ropeDynamicFactor: 1.2,
  ropeTerminationEfficiency: 0.9,
  sheaveDiameterMm: 400,
  grooveFrictionCoefficient: 0.1,
  wrapAngleDeg: 180,
  accelerationMs2: 0,
};

describe("central traction drive model", () => {
  it("calculates independent 1:1 and 2:1 reeving results", () => {
    const oneToOne = calculateTractionDriveModel({ ...base, suspensionRatio: 1 });
    const twoToOne = calculateTractionDriveModel({ ...base, suspensionRatio: 2 });
    expect(oneToOne.estimatedRopeLengthPerRopeM).toBe(18);
    expect(twoToOne.estimatedRopeLengthPerRopeM).toBe(36);
    expect(oneToOne.estimatedTotalRopeMassKg).toBe(54);
    expect(twoToOne.estimatedTotalRopeMassKg).toBe(108);
    expect(twoToOne.requiredSheaveSpeedRpm).toBeCloseTo(oneToOne.requiredSheaveSpeedRpm * 2, 8);
    expect(twoToOne.steadySheaveTorqueNm).toBeCloseTo(oneToOne.steadySheaveTorqueNm / 2, 8);
    expect(twoToOne.steadySheaveMechanicalPowerKw).toBeCloseTo(oneToOne.steadySheaveMechanicalPowerKw, 8);
  });

  it("scales rope tension with rope count and rated load", () => {
    const baseline = calculateTractionDriveModel(base);
    const moreRopes = calculateTractionDriveModel({ ...base, ropeCount: 12, sheaveGrooveCount: 12 });
    const moreLoad = calculateTractionDriveModel({ ...base, ratedLoadKg: 900 });
    expect(moreRopes.maximumStaticTensionPerRopeKN).toBeCloseTo(baseline.maximumStaticTensionPerRopeKN / 2, 8);
    expect(moreLoad.maximumStaticTensionPerRopeKN).toBeGreaterThan(baseline.maximumStaticTensionPerRopeKN);
  });

  it("keeps static, acceleration and residual dynamic-factor effects separate", () => {
    const staticOnly = calculateTractionDriveModel({ ...base, accelerationMs2: 0, ropeDynamicFactor: 1 });
    const accelerated = calculateTractionDriveModel({ ...base, accelerationMs2: 0.8, ropeDynamicFactor: 1 });
    const factored = calculateTractionDriveModel({ ...base, accelerationMs2: 0.8, ropeDynamicFactor: 1.2 });
    expect(staticOnly.accelerationIncrementPerRopeKN).toBe(0);
    expect(accelerated.maximumStaticTensionPerRopeKN).toBe(staticOnly.maximumStaticTensionPerRopeKN);
    expect(accelerated.accelerationIncrementPerRopeKN).toBeGreaterThan(0);
    expect(accelerated.designTensionPerRopeKN).toBeCloseTo(accelerated.accelerationAdjustedTensionPerRopeKN, 8);
    expect(factored.designTensionPerRopeKN).toBeCloseTo(accelerated.designTensionPerRopeKN * 1.2, 8);
    expect(accelerated.peakSheaveTorqueNm).toBeGreaterThan(accelerated.steadySheaveTorqueNm);
  });

  it("updates sheave speed, torque and rope/sheave ratio when sheave diameter changes", () => {
    const smallSheave = calculateTractionDriveModel({ ...base, sheaveDiameterMm: 320 });
    const largeSheave = calculateTractionDriveModel({ ...base, sheaveDiameterMm: 640 });
    expect(smallSheave.requiredSheaveSpeedRpm).toBeCloseTo(largeSheave.requiredSheaveSpeedRpm * 2, 8);
    expect(largeSheave.steadySheaveTorqueNm).toBeCloseTo(smallSheave.steadySheaveTorqueNm * 2, 8);
    expect(smallSheave.sheaveToRopeDiameterRatio).toBe(32);
    expect(largeSheave.sheaveToRopeDiameterRatio).toBe(64);
  });

  it("rejects a groove count smaller than the rope count", () => {
    expect(() => calculateTractionDriveModel({ ...base, sheaveGrooveCount: 5 })).toThrow();
  });

  it("keeps Capstan output explicitly screening-only and unavailable without groove inputs", () => {
    const withoutGrooveInputs = calculateTractionDriveModel({
      ...base, grooveFrictionCoefficient: undefined, wrapAngleDeg: undefined,
    });
    expect(withoutGrooveInputs.capstanCapacityRatio).toBeNull();
    expect(withoutGrooveInputs.capstanScreeningReserve).toBeNull();
    expect(withoutGrooveInputs.limitations.some(item => item.includes("screening-only"))).toBe(true);
  });
});
