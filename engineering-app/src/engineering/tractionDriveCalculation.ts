export const DEFAULT_TRACTION_ACCELERATION_MS2 = 0.8;
const GRAVITY_MS2 = 9.80665;

export type TractionDriveCalculationInput = {
  ratedLoadKg: number;
  carMassKg: number;
  balanceFactor: number;
  travelMm: number;
  carSpeedMs: number;
  driveEfficiency: number;
  suspensionRatio: 1 | 2;
  ropeCount: number;
  ropeDiameterMm: number;
  sheaveGrooveCount: number;
  ropeLinearMassKgPerM: number;
  ropeMinimumBreakingLoadKN: number;
  ropeDynamicFactor: number;
  ropeTerminationEfficiency: number;
  sheaveDiameterMm: number;
  grooveFrictionCoefficient?: number;
  wrapAngleDeg?: number;
  accelerationMs2?: number;
};

export type TractionDriveCalculation = {
  counterweightMassKg: number;
  estimatedTotalRopeMassKg: number;
  estimatedRopeLengthPerRopeM: number;
  sheaveToRopeDiameterRatio: number;
  staticCarSideTensionPerRopeKN: number;
  staticCounterweightSideTensionPerRopeKN: number;
  maximumStaticTensionPerRopeKN: number;
  accelerationIncrementPerRopeKN: number;
  accelerationAdjustedTensionPerRopeKN: number;
  designTensionPerRopeKN: number;
  effectiveBreakingLoadPerRopeKN: number;
  screeningStrengthRatio: number;
  tensionRatio: number;
  capstanCapacityRatio: number | null;
  capstanScreeningReserve: number | null;
  steadySheaveTorqueNm: number;
  peakSheaveTorqueNm: number;
  requiredSheaveSpeedRpm: number;
  steadySheaveMechanicalPowerKw: number;
  peakSheaveMechanicalPowerKw: number;
  steadyDriveInputPowerKw: number;
  estimatedDriveInputPowerKw: number;
  limitations: string[];
};

/**
 * Single preliminary traction-drive calculation source.
 * Rope length is a declared envelope estimate (travel × reeving ratio), not a
 * verified reeving drawing. Dynamic factor is applied after explicit
 * acceleration loading as an additional residual/service multiplier.
 */
export function calculateTractionDriveModel(input: TractionDriveCalculationInput): TractionDriveCalculation {
  const values = [
    input.ratedLoadKg, input.carMassKg, input.balanceFactor, input.travelMm,
    input.carSpeedMs, input.driveEfficiency, input.suspensionRatio, input.ropeCount, input.ropeDiameterMm, input.sheaveGrooveCount,
    input.ropeLinearMassKgPerM, input.ropeMinimumBreakingLoadKN,
    input.ropeDynamicFactor, input.ropeTerminationEfficiency, input.sheaveDiameterMm,
    input.accelerationMs2 ?? 0,
  ];
  if (values.some(value => !Number.isFinite(value))) throw new Error("Traction calculation inputs must be finite.");
  if (input.ratedLoadKg <= 0 || input.carMassKg < 0 || input.balanceFactor < 0 || input.balanceFactor > 1 ||
      input.travelMm <= 0 || input.carSpeedMs <= 0 || input.driveEfficiency <= 0 || input.driveEfficiency > 1 ||
      (input.suspensionRatio !== 1 && input.suspensionRatio !== 2) ||
      !Number.isInteger(input.ropeCount) || input.ropeCount < 1 ||
      input.ropeDiameterMm <= 0 || !Number.isInteger(input.sheaveGrooveCount) || input.sheaveGrooveCount < input.ropeCount ||
      input.ropeLinearMassKgPerM <= 0 || input.ropeMinimumBreakingLoadKN <= 0 ||
      input.ropeDynamicFactor < 1 || input.ropeTerminationEfficiency <= 0 || input.ropeTerminationEfficiency > 1 ||
      input.sheaveDiameterMm <= 0 || (input.accelerationMs2 ?? 0) < 0 || (input.accelerationMs2 ?? 0) >= GRAVITY_MS2) {
    throw new Error("Traction calculation inputs are outside the supported preliminary model range.");
  }
  if (input.grooveFrictionCoefficient !== undefined &&
      (!Number.isFinite(input.grooveFrictionCoefficient) || input.grooveFrictionCoefficient < 0 || input.grooveFrictionCoefficient > 1.5)) {
    throw new Error("Groove friction coefficient is outside the screening range.");
  }
  if (input.wrapAngleDeg !== undefined &&
      (!Number.isFinite(input.wrapAngleDeg) || input.wrapAngleDeg <= 0 || input.wrapAngleDeg > 360)) {
    throw new Error("Rope wrap angle is outside the screening range.");
  }

  const ratio = input.suspensionRatio;
  const ropeLengthPerRopeM = input.travelMm / 1000 * ratio;
  const totalRopeMassKg = ropeLengthPerRopeM * input.ropeCount * input.ropeLinearMassKgPerM;
  const counterweightMassKg = input.carMassKg + input.ratedLoadKg * input.balanceFactor;
  const carSideEquivalentMassKg = (input.carMassKg + input.ratedLoadKg + totalRopeMassKg / 2) / ratio;
  const counterweightSideEquivalentMassKg = (counterweightMassKg + totalRopeMassKg / 2) / ratio;
  const carSideStaticN = carSideEquivalentMassKg * GRAVITY_MS2 / input.ropeCount;
  const counterweightSideStaticN = counterweightSideEquivalentMassKg * GRAVITY_MS2 / input.ropeCount;
  const maximumStaticTensionN = Math.max(carSideStaticN, counterweightSideStaticN);

  // The acceleration increment uses the combined translating mass on both sides.
  // It is separate from the additional residual/service dynamic factor below.
  const acceleration = input.accelerationMs2 ?? 0;
  const accelerationIncrementN =
    (carSideEquivalentMassKg + counterweightSideEquivalentMassKg) * acceleration / input.ropeCount;
  const accelerationAdjustedTensionN = maximumStaticTensionN + accelerationIncrementN;
  const designTensionN = accelerationAdjustedTensionN * input.ropeDynamicFactor;
  const effectiveBreakingLoadKN = input.ropeMinimumBreakingLoadKN * input.ropeTerminationEfficiency;

  const tensionRatio = Math.max(carSideStaticN, counterweightSideStaticN) /
    Math.max(1e-9, Math.min(carSideStaticN, counterweightSideStaticN));
  const capstanCapacityRatio = input.grooveFrictionCoefficient !== undefined && input.wrapAngleDeg !== undefined
    ? Math.exp(input.grooveFrictionCoefficient * input.wrapAngleDeg * Math.PI / 180)
    : null;
  const capstanScreeningReserve = capstanCapacityRatio === null ? null : capstanCapacityRatio / tensionRatio;

  const sheaveRadiusM = input.sheaveDiameterMm / 2000;
  const sheaveAngularSpeedRadS = input.carSpeedMs * ratio / sheaveRadiusM;
  const requiredSheaveSpeedRpm = sheaveAngularSpeedRadS * 60 / (2 * Math.PI);
  const gravityImbalanceN = Math.abs((input.carMassKg + input.ratedLoadKg) - counterweightMassKg) * GRAVITY_MS2;
  const translatingMassKg = input.carMassKg + input.ratedLoadKg + counterweightMassKg + totalRopeMassKg;
  const steadySheaveTorqueNm = gravityImbalanceN * sheaveRadiusM / ratio;
  const peakSheaveTorqueNm = (gravityImbalanceN + translatingMassKg * acceleration) * sheaveRadiusM / ratio;
  const steadySheaveMechanicalPowerKw = steadySheaveTorqueNm * sheaveAngularSpeedRadS / 1000;
  const peakSheaveMechanicalPowerKw = peakSheaveTorqueNm * sheaveAngularSpeedRadS / 1000;

  return {
    counterweightMassKg,
    estimatedTotalRopeMassKg: totalRopeMassKg,
    estimatedRopeLengthPerRopeM: ropeLengthPerRopeM,
    sheaveToRopeDiameterRatio: input.sheaveDiameterMm / input.ropeDiameterMm,
    staticCarSideTensionPerRopeKN: carSideStaticN / 1000,
    staticCounterweightSideTensionPerRopeKN: counterweightSideStaticN / 1000,
    maximumStaticTensionPerRopeKN: maximumStaticTensionN / 1000,
    accelerationIncrementPerRopeKN: accelerationIncrementN / 1000,
    accelerationAdjustedTensionPerRopeKN: accelerationAdjustedTensionN / 1000,
    designTensionPerRopeKN: designTensionN / 1000,
    effectiveBreakingLoadPerRopeKN: effectiveBreakingLoadKN,
    screeningStrengthRatio: effectiveBreakingLoadKN / Math.max(1e-9, designTensionN / 1000),
    tensionRatio,
    capstanCapacityRatio,
    capstanScreeningReserve,
    steadySheaveTorqueNm,
    peakSheaveTorqueNm,
    requiredSheaveSpeedRpm,
    steadySheaveMechanicalPowerKw,
    peakSheaveMechanicalPowerKw,
    steadyDriveInputPowerKw: steadySheaveMechanicalPowerKw / input.driveEfficiency,
    estimatedDriveInputPowerKw: peakSheaveMechanicalPowerKw / input.driveEfficiency,
    limitations: [
      "Rope length is estimated as travel × reeving ratio; actual rope path, terminations, compensation ropes and suspended-length distribution require the approved reeving drawing.",
      "Acceleration load is calculated separately; the entered dynamic factor is applied afterward as an additional residual/service multiplier and must be defined by the project engineer to avoid duplicating acceleration effects.",
      "Equal rope load sharing is assumed; rope-length tolerances, equalization, bending fatigue, groove pressure, fleet angle, wear and transient slip are not modelled.",
      "Capstan output is screening-only. Actual groove profile, undercut/V-groove geometry, groove angle, contact pressure, rope construction and manufacturer traction tables are not represented.",
      "Sheave torque and speed are at the sheave. Motor/gearbox selection needs the actual transmission ratio, drivetrain efficiency map, inertia, thermal duty and manufacturer limits.",
      "This output is not a standards acceptance, certified rope selection or final machine-sizing result.",
    ],
  };
}
