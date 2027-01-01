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
    expect(empty.tractionCalculation).toMatchObject({ status: "unselected", reevingFactor: null, maximumStaticTensionPerRopeKN: null, requiredSheaveTorqueNm: null });
    const configured = liftDesignEngine({ ...base, tractionRopeCount: 6, tractionRopeDiameterMm: 10, tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 6, tractionSuspensionRatio: 2, tractionMachineRatedRpm: 150, tractionMachineRatedPowerKw: 7.5, tractionMachineRatedTorqueNm: 480, tractionRopeLinearMassKgPerM: 0.5, tractionRopeMinimumBreakingLoadKN: 40, tractionRopeDynamicFactor: 1.5, tractionRopeTerminationEfficiency: 0.9, tractionGrooveFrictionCoefficient: 0.1, tractionWrapAngleDeg: 180 });
    expect(configured.tractionConfiguration).toMatchObject({ completeness: "input-complete", ropeCount: 6, sheaveDiameterMm: 400, suspensionRatio: 2, machineRatedPowerKw: 7.5 });
    expect(configured.tractionCalculation).toMatchObject({
      status: "calculated",
      reevingFactor: 2,
      effectiveBreakingLoadPerRopeKN: 36,
      requiredSheaveTorqueNm: 323.61945,
    });
    expect(configured.tractionCalculation?.maximumStaticTensionPerRopeKN).toBeCloseTo(1.269961175, 8);
    expect(configured.tractionCalculation?.dynamicTensionPerRopeKN).toBeCloseTo(2.1827417625, 8);
    expect(configured.tractionCalculation?.screeningStrengthRatio).toBeCloseTo(36 / 2.1827417625, 8);
    expect(configured.tractionCalculation?.requiredSheaveSpeedRpm).toBeCloseTo(95.49296586, 7);
    expect(configured.tractionCalculation?.estimatedSheaveMechanicalPowerKw).toBeCloseTo(3.2361945, 7);
    expect(configured.tractionCalculation?.steadyDriveInputPowerKw).toBeCloseTo(configured.steadyStatePowerEstimateKw, 8);
    expect(configured.tractionCalculation?.limitations.some(item => item.includes("not a standards acceptance"))).toBe(true);
    expect(liftDesignEngine({ ...base, tractionRopeCount: 3.5 }).valid).toBe(false);
    expect(liftDesignEngine({ ...base, tractionRopeCount: 8, tractionSheaveGrooveCount: 6 }).valid).toBe(false);
    expect(liftDesignEngine({ ...base, drive: "hydraulic" }).tractionConfiguration).toBeNull();
    expect(liftDesignEngine({ ...base, drive: "hydraulic" }).tractionCalculation).toBeNull();
  });

  it("resolves selected Montanari MGV25M ratings from the official manufacturer record while leaving the sheave unselected", () => {
    const result = liftDesignEngine({ ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700" });
    expect(result.tractionConfiguration).toMatchObject({
      machineCatalogId: "montanari-mgv25m-mgv25152803b700",
      machineManufacturer: "Montanari Giulio & C. S.r.l.",
      machineSourceRevision: "Rev11_04_2026",
      machineRatedRpm: 120,
      machineRatedPowerKw: 5.5,
      machineRatedTorqueNm: 385,
      sheaveDiameterMm: null,
      completeness: "partial",
    });
    expect(result.warnings.some(item => item.includes("قطر و پیکربندی فلکه"))).toBe(true);
    const selected210 = liftDesignEngine({ ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700", tractionSheaveDiameterMm: 210 });
    expect(selected210.driveEnvelope).toMatchObject({ machineWidthMm: 568, machineDepthMm: 303, machineHeightMm: 345 });
    const selected320 = liftDesignEngine({ ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700", tractionSheaveDiameterMm: 320 });
    expect(selected320.driveEnvelope).toMatchObject({ machineWidthMm: 568, machineDepthMm: 370, machineHeightMm: 345 });
    expect(liftDesignEngine({ ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700", tractionSheaveDiameterMm: 250 }).valid).toBe(false);
    const explicit = liftDesignEngine({
      ...base,
      tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700",
      tractionMachineRatedRpm: 100,
    });
    expect(explicit.tractionConfiguration?.machineRatedRpm).toBe(100);
    expect(liftDesignEngine({ ...base, tractionMachineCatalogId: "unknown-machine" }).valid).toBe(false);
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

  it("screens Hydronic MHY4 pump flow, motor power and 691900G06 rupture-valve flow against published ranges", () => {
    const result = liftDesignEngine({
      ...base, drive: "hydraulic", speedMs: 0.08,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1,
      hydraulicRopingRatio: 1, hydraulicCylinderPlacement: "center",
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 50,
      hydraulicPowerUnitCatalogId: "hydronic-mhy4-ev10-3-4",
      hydraulicValveCatalogId: "hydronic-ev10-3-4",
      hydraulicRuptureValveCatalogId: "hydronic-691900g06-jack-rupture-valve",
    });
    const calc = result.hydraulicCalculation!;
    expect(calc.requiredFlowLMin).toBeCloseTo(24.1296, 3);
    expect(calc.powerUnitFlowRangeLMin).toEqual({ minimum: 8, maximum: 35 });
    expect(calc.powerUnitMotorPowerRangeKw).toEqual({ minimum: 1.1, maximum: 3 });
    expect(calc.powerUnitFlowCompatibility).toBe("within-range");
    expect(calc.powerUnitMotorPowerCompatibility).toBe("within-range");
    expect(calc.ruptureValveFlowRangeLMin).toEqual({ minimum: 8, maximum: 23 });
    expect(calc.ruptureValveFlowCompatibility).toBe("above-range");
    expect(result.warnings.some(item => item.includes("حداکثر دبی منتشرشده شیر ترکیدگی"))).toBe(true);
    expect(result.warnings.some(item => item.includes("فشار کاری و مختصات سه‌بعدی پورت"))).toBe(true);
  });

  it("flags required hydraulic flow and motor power outside the selected power-unit catalogue ranges", () => {
    const common = {
      ...base, drive: "hydraulic" as const, hydraulicJackType: "direct-acting" as const,
      hydraulicCylinderConstruction: "plunger" as const, hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5",
      hydraulicCylinderCount: 1, hydraulicRopingRatio: 1 as const, hydraulicCylinderPlacement: "center" as const,
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 50,
      hydraulicPowerUnitCatalogId: "hydronic-mhy4-ev10-3-4",
    };
    const low = liftDesignEngine({ ...common, speedMs: 0.02 }).hydraulicCalculation!;
    expect(low.powerUnitFlowCompatibility).toBe("below-range");
    expect(low.powerUnitMotorPowerCompatibility).toBe("below-range");
    const high = liftDesignEngine({ ...common, speedMs: 0.12 }).hydraulicCalculation!;
    expect(high.powerUnitFlowCompatibility).toBe("above-range");
    expect(high.powerUnitMotorPowerCompatibility).toBe("within-range");
  });

  it("includes the selected Hydronic jack rupture valve's published 50 bar limit in the central pressure ceiling", () => {
    const result = liftDesignEngine({
      ...base, drive: "hydraulic", hydraulicCylinderConstruction: "piston",
      hydraulicCylinderCount: 1, hydraulicCylinderBoreMm: 100, hydraulicRodDiameterMm: 60,
      hydraulicRopingRatio: 1, hydraulicCylinderPlacement: "center",
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 80,
      hydraulicRuptureValveCatalogId: "hydronic-691900g06-jack-rupture-valve",
    });
    expect(result.hydraulicCalculation?.pressureLimitBar).toBe(50);
  });

  it("keeps the previously disputed Blain PU60 explicitly unapproved", () => {
    const result = liftDesignEngine({
      ...base, drive: "hydraulic", hydraulicPowerUnitCatalogId: "blain-pu60",
    });
    expect(result.warnings.some(item => item.includes("Blain PU60") && item.includes("اختلاف ابعاد"))).toBe(true);
  });

  it("calculates plunger hydraulic force, effective area, pressure, cylinder speed, flow and motor power for 1:1", () => {
    const result = liftDesignEngine({
      ...base, drive: "hydraulic", hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1, hydraulicRopingRatio: 1,
      hydraulicCylinderPlacement: "center", hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160,
    });
    const calc = result.hydraulicCalculation!;
    expect(calc.basis).toBe("catalogue-effective-area");
    expect(calc.pressureLimitBar).toBe(50);
    expect(calc.effectiveAreaPerCylinderMm2).toBe(5027);
    expect(calc.requiredCarForceN).toBeCloseTo(1500 * 9.80665, 5);
    expect(calc.requiredJackForcePerCylinderN).toBeCloseTo(1500 * 9.80665, 5);
    expect(calc.requiredPressureBar).toBeCloseTo((1500 * 9.80665 / 5027) * 10, 4);
    expect(calc.cylinderSpeedMs).toBe(1);
    expect(calc.requiredFlowLMin).toBeCloseTo(5027 * 1000 * 60 / 1_000_000, 4);
    expect(calc.estimatedMotorPowerKw).toBeCloseTo(1500 * 9.80665 / 1000 / 0.85, 4);
    expect(calc.status).toBe("calculated");
    expect(result.steadyStatePowerEstimateKw).toBeCloseTo(calc.estimatedMotorPowerKw!, 8);
  });

  it("calculates piston hydraulic lift in 2:1 reeving and exposes annular return area separately", () => {
    const result = liftDesignEngine({
      ...base, drive: "hydraulic", hydraulicJackType: "roped", hydraulicCylinderConstruction: "piston",
      hydraulicCylinderCount: 2, hydraulicCylinderBoreMm: 100, hydraulicRodDiameterMm: 60,
      hydraulicCylinderStrokeMm: 9000, hydraulicRopingRatio: 2, hydraulicCylinderPlacement: "twin-side",
      hydraulicCylinderSpacingMm: 700, hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160,
      hydraulicPowerUnitCatalogId: "hydronic-home-power-units", hydraulicValveCatalogId: "blain-ev-3-4",
    });
    const calc = result.hydraulicCalculation!;
    const pistonArea = Math.PI * 100 * 100 / 4;
    const annularArea = Math.PI * (100 * 100 - 60 * 60) / 4;
    expect(calc.basis).toBe("input-dimensions");
    expect(calc.pressureLimitBar).toBe(70);
    expect(calc.effectiveAreaPerCylinderMm2).toBeCloseTo(pistonArea, 6);
    expect(calc.annularReturnAreaPerCylinderMm2).toBeCloseTo(annularArea, 6);
    expect(calc.requiredJackForcePerCylinderN).toBeCloseTo(1500 * 9.80665 * 2 / 2, 5);
    expect(calc.requiredPressureBar).toBeCloseTo((1500 * 9.80665 * 2 / 2 / pistonArea) * 10, 4);
    expect(calc.cylinderSpeedMs).toBe(0.5);
    expect(calc.requiredFlowLMin).toBeCloseTo(pistonArea * 0.5 * 1000 * 60 * 2 / 1_000_000, 4);
    expect(calc.estimatedMotorPowerKw).toBeCloseTo(1500 * 9.80665 / 1000 / 0.85, 4);
    expect(calc.requiredCylinderStrokeMm).toBe(9000);
    expect(calc.status).toBe("calculated");
  });

  it("rejects a hydraulic calculation that exceeds the selected manufacturer's static pressure limit", () => {
    const result = liftDesignEngine({
      ...base, drive: "hydraulic", hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1, hydraulicRopingRatio: 1,
      hydraulicCylinderPlacement: "center", hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160, carMassKg: 3000,
    });
    expect(result.hydraulicCalculation?.status).toBe("pressure-limit-exceeded");
    expect(result.valid).toBe(false);
    expect(result.errors.some(error => error.includes("pressure limit"))).toBe(true);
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

  it("calculates 1:1 rope tension, sheave torque and speed independently from the 2:1 case", () => {
    const result = liftDesignEngine({
      ...base,
      tractionRopeCount: 6,
      tractionRopeDiameterMm: 10,
      tractionSheaveGrooveCount: 6,
      tractionRopeLinearMassKgPerM: 0.5,
      tractionSheaveDiameterMm: 400,
      tractionSuspensionRatio: 1,
      tractionRopeMinimumBreakingLoadKN: 40,
      tractionRopeDynamicFactor: 1.5,
      tractionRopeTerminationEfficiency: 0.9,
    });
    expect(result.tractionCalculation).toMatchObject({
      status: "calculated",
      reevingFactor: 1,
      dynamicTensionPerRopeKN: 4.2884886375,
      requiredSheaveTorqueNm: 647.2389,
    });
    expect(result.tractionCalculation?.maximumStaticTensionPerRopeKN).toBeCloseTo(2.495792425, 8);
    expect(result.tractionCalculation?.requiredSheaveSpeedRpm).toBeCloseTo(47.74648293, 7);
    expect(result.tractionCalculation?.estimatedSheaveMechanicalPowerKw).toBeCloseTo(3.2361945, 7);
    expect(result.tractionCalculation?.steadyDriveInputPowerKw).toBeCloseTo(result.steadyStatePowerEstimateKw, 8);
  });

  it("validates MGV25M rope diameter, count, center pitch and sheave face-width variants against Rev11 Table 14", () => {
    const valid210 = liftDesignEngine({
      ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700",
      tractionSheaveDiameterMm: 210, tractionSheaveFaceWidthMm: 106,
      tractionRopeCount: 6, tractionSheaveGrooveCount: 6, tractionRopeDiameterMm: 6.5,
      tractionRopeSpacingMm: 12,
    });
    expect(valid210.errors).toHaveLength(0);
    const valid320 = liftDesignEngine({
      ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700",
      tractionSheaveDiameterMm: 320, tractionSheaveFaceWidthMm: 80,
      tractionRopeCount: 5, tractionSheaveGrooveCount: 5, tractionRopeDiameterMm: 8,
      tractionRopeSpacingMm: 13,
    });
    expect(valid320.errors).toHaveLength(0);
    const wrongRope = liftDesignEngine({
      ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700",
      tractionSheaveDiameterMm: 210, tractionSheaveFaceWidthMm: 106,
      tractionRopeCount: 6, tractionSheaveGrooveCount: 6, tractionRopeDiameterMm: 8,
      tractionRopeSpacingMm: 12,
    });
    expect(wrongRope.errors.some(item => item.includes("requires 6.5 mm"))).toBe(true);
    const wrongPitch = liftDesignEngine({
      ...base, tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700",
      tractionSheaveDiameterMm: 320, tractionSheaveFaceWidthMm: 80,
      tractionRopeCount: 5, tractionSheaveGrooveCount: 5, tractionRopeDiameterMm: 8,
      tractionRopeSpacingMm: 17,
    });
    expect(wrongPitch.errors.some(item => item.includes("Table 14"))).toBe(true);
    expect(valid210.warnings.some(item => item.includes("complete groove cross-section"))).toBe(true);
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
    expect(result.warnings.some(warning => warning.includes("Hydraulic sizing is preliminary"))).toBe(true);
    expect(result.warnings.some(warning => warning.includes("نوع جک هیدرولیک انتخاب نشده"))).toBe(true);
  });

  it("rejects impossible inputs and reports envelope warnings", () => {
    const result = liftDesignEngine({ ...base, floors: 1, shaftWidthMm: 900 });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.warnings.some((warning) => warning.includes("does not fit"))).toBe(true);
  });
});
