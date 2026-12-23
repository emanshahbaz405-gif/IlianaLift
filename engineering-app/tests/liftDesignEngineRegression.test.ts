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
    expect(result.calculationModelVersion).toBe("preliminary-2");
    expect(result.ratedLoadBasis).toBe("persons-x-75");
  });

  it("exposes MR/MRL machine arrangement in the same calculation result", () => {
    const mr = liftDesignEngine({ ...base, machineRoomArrangement: "mr", machineRoomWidthMm: 2200, machineRoomDepthMm: 2300, tractionMachineWidthMm: 700, tractionMachineDepthMm: 800, tractionMachineXmm: 750, tractionMachineYmm: 750 });
    expect(mr.driveArrangement).toBe("mr");
    expect(mr.driveEnvelope).toMatchObject({ arrangement: "mr", machineRoomWidthMm: 2200, machineRoomDepthMm: 2300, machineXmm: 750, machineYmm: 750 });
    const mrl = liftDesignEngine({ ...base, machineRoomArrangement: "mrl" });
    expect(mrl.driveArrangement).toBe("mrl");
    expect(mrl.driveEnvelope?.machineRoomHeightMm).toBe(base.overheadMm);
    const hydraulic = liftDesignEngine({ ...base, drive: "hydraulic" });
    expect(hydraulic.driveArrangement).toBe("hydraulic");
    expect(hydraulic.driveEnvelope).toBeNull();
  });

  it("keeps traction reeving and machine ratings in the central calculation result without inventing missing specifications", () => {
    const empty = liftDesignEngine(base);
    expect(empty.tractionConfiguration).toMatchObject({ completeness: "unselected", status: "preliminary", ropeCount: null, sheaveDiameterMm: null });
    const configured = liftDesignEngine({ ...base, tractionRopeCount: 6, tractionRopeDiameterMm: 10, tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 6, tractionSuspensionRatio: 2, tractionMachineRatedRpm: 150, tractionMachineRatedPowerKw: 7.5, tractionMachineRatedTorqueNm: 480, tractionRopeLinearMassKgPerM: 0.5, tractionRopeMinimumBreakingLoadKN: 40, tractionRopeDynamicFactor: 1.5, tractionRopeTerminationEfficiency: 0.9, tractionGrooveFrictionCoefficient: 0.1, tractionWrapAngleDeg: 180 });
    expect(configured.tractionConfiguration).toMatchObject({ completeness: "input-complete", ropeCount: 6, sheaveDiameterMm: 400, suspensionRatio: 2, machineRatedPowerKw: 7.5 });
    expect(liftDesignEngine({ ...base, tractionRopeCount: 3.5 }).valid).toBe(false);
    expect(liftDesignEngine({ ...base, tractionRopeCount: 8, tractionSheaveGrooveCount: 6 }).valid).toBe(false);
    expect(liftDesignEngine({ ...base, drive: "hydraulic" }).tractionConfiguration).toBeNull();
  });

  it("keeps hydraulic jack, cylinder and power unit selection in the central result without defaults", () => {
    const empty = liftDesignEngine({ ...base, drive: "hydraulic" });
    expect(empty.hydraulicConfiguration).toMatchObject({ completeness: "unselected", status: "preliminary", cylinderCount: null, boreMm: null, powerUnitCatalogId: null });
    const configured = liftDesignEngine({
      ...base, drive: "hydraulic", hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "piston", hydraulicCylinderCount: 1,
      hydraulicCylinderBoreMm: 100, hydraulicRodDiameterMm: 60, hydraulicCylinderStrokeMm: 18000,
      hydraulicRopingRatio: 1, hydraulicCylinderPlacement: "side", hydraulicPumpEfficiency: 0.85,
      hydraulicMaxPressureBar: 160, hydraulicMotorRpm: 1500, hydraulicPowerUnitCatalogId: "blain-pu60",
      hydraulicValveCatalogId: "blain-ev-3-4", hydraulicRuptureValveCatalogId: "blain-r10",
    });
    expect(configured.valid).toBe(true);
    expect(configured.hydraulicConfiguration).toMatchObject({
      completeness: "input-complete", jackType: "direct-acting", cylinderCount: 1,
      boreMm: 100, rodDiameterMm: 60, strokeMm: 18000, ropingRatio: 1,
      powerUnitCatalogId: "blain-pu60", valveCatalogId: "blain-ev-3-4", ruptureValveCatalogId: "blain-r10",
    });
    expect(liftDesignEngine({ ...base, drive: "hydraulic", hydraulicCylinderBoreMm: 100, hydraulicRodDiameterMm: 110 }).valid).toBe(false);
  });

  it("keeps rated capacity on whole-person increments of 75 kg", () => {
    expect(liftDesignEngine({ ...base, ratedPersons: 10 }).ratedLoadKg).toBe(750);
    expect(liftDesignEngine({ ...base, ratedPersons: 10.5 }).valid).toBe(false);
  });

  it("uses explicit kg capacity for freight instead of rounding it to passenger increments", () => {
    const result = liftDesignEngine({ ...base, system: "freight", ratedPersons: 27, ratedLoadKg: 2000 });
    expect(result.valid).toBe(true);
    expect(result.ratedLoadKg).toBe(2000);
    expect(result.ratedLoadBasis).toBe("explicit-load");
  });

  it("uses the worst full-load or empty-car traction imbalance", () => {
    const result = liftDesignEngine({ ...base, balanceFactor: 0.6 });
    expect(result.effectiveMovingMassKg).toBe(360);
    expect(result.steadyStatePowerEstimateKw).toBeCloseTo(360 * 9.80665 / 0.8 / 1000, 8);
  });

  it("uses car plus rated load for hydraulic preliminary power and does not invent a counterweight", () => {
    const result = liftDesignEngine({ ...base, system: "home", drive: "hydraulic", ratedPersons: 4, counterweightWidthMm: 0, counterweightDepthMm: -1, counterweightHeightMm: 0 });
    expect(result.ratedLoadKg).toBe(300);
    expect(result.effectiveMovingMassKg).toBe(1200);
    expect(result.counterweightMassEstimateKg).toBe(0);
    expect(result.steadyStatePowerEstimateKw).toBeCloseTo(1200 * 9.80665 / 0.8 / 1000, 8);
    expect(result.warnings.some(warning => warning.includes("Hydraulic jack force"))).toBe(true);
    expect(result.warnings.some(warning => warning.includes("نوع جک هیدرولیک انتخاب نشده"))).toBe(true);
  });

  it("rejects impossible inputs and reports envelope warnings", () => {
    const result = liftDesignEngine({ ...base, floors: 1, shaftWidthMm: 900 });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.warnings.some((warning) => warning.includes("does not fit"))).toBe(true);
  });
});
