export type LiftDesignInput = {
  system: "passenger" | "freight" | "hospital" | "panoramic" | "home" | "car_lift" | "industrial";
  drive: "traction" | "hydraulic";
  /** Central traction drive arrangement. Undefined legacy projects are treated as MRL. */
  machineRoomArrangement?: "mr" | "mrl";
  machineRoomWidthMm?: number;
  machineRoomDepthMm?: number;
  machineRoomHeightMm?: number;
  tractionMachineWidthMm?: number;
  tractionMachineDepthMm?: number;
  tractionMachineHeightMm?: number;
  /** Machine plan position in mm; defaults are derived from the selected room/shaft envelope. */
  tractionMachineXmm?: number;
  tractionMachineYmm?: number;
  /** Optional central traction reeving inputs; blank values remain explicitly unselected. */
  tractionRopeCount?: number;
  tractionRopeDiameterMm?: number;
  tractionSheaveDiameterMm?: number;
  tractionSheaveGrooveCount?: number;
  tractionSuspensionRatio?: 1 | 2;
  tractionMachineRatedRpm?: number;
  tractionMachineRatedPowerKw?: number;
  tractionMachineRatedTorqueNm?: number;
  /** Manufacturer-backed rope and traction calculation inputs; omitted values remain unselected. */
  tractionRopeLinearMassKgPerM?: number;
  tractionRopeMinimumBreakingLoadKN?: number;
  tractionRopeDynamicFactor?: number;
  tractionRopeTerminationEfficiency?: number;
  tractionGrooveFrictionCoefficient?: number;
  tractionWrapAngleDeg?: number;
  floors: number;
  travelMm: number;
  ratedPersons: number;
  /** Explicit capacity for freight, hospital, vehicle and industrial systems; passenger systems use persons × 75 kg. */
  ratedLoadKg?: number;
  carWidthMm: number;
  carDepthMm: number;
  /** Optional clear internal car height; defaults to the established 2200 mm envelope. */
  carHeightMm?: number;
  doorHeightMm?: number;
  doorThicknessMm?: number;
  railOffsetMm?: number;
  railWidthMm?: number;
  railDepthMm?: number;
  counterweightWidthMm?: number;
  counterweightDepthMm?: number;
  counterweightHeightMm?: number;
  bufferWidthMm?: number;
  bufferDepthMm?: number;
  bufferHeightMm?: number;
  shaftWidthMm: number;
  shaftDepthMm: number;
  doorWidthMm: number;
  pitMm: number;
  overheadMm: number;
  speedMs: number;
  carMassKg: number;
  balanceFactor: number;
  efficiency: number;
};

export const LIFT_CALCULATION_ASSUMPTIONS = [
  { id: "rated-load-per-person", value: "75 kg/person", scope: "passenger, home and panoramic rated load", limitation: "Preliminary project assumption; explicit kg capacity is used for freight, hospital, vehicle and industrial systems." },
  { id: "ideal-travel-time", value: "travel distance / rated speed", scope: "ideal travel time", limitation: "Excludes acceleration, deceleration, leveling, stops and door time." },
  { id: "steady-state-power", value: "traction: worst full/empty load imbalance × gravity × speed / efficiency; hydraulic: car plus rated load × gravity × speed / efficiency", scope: "steady-state power estimate", limitation: "Excludes acceleration, friction, rope mass, sheave losses, hydraulic pressure losses, duty cycle and safety factors." },
  { id: "counterweight-estimate", value: "car mass + rated load × balance factor", scope: "counterweight mass estimate", limitation: "Does not replace manufacturer-specific suspension and balance calculations." },
  { id: "shaft-clearance-envelope", value: "shaft dimensions − car dimensions", scope: "nominal envelope clearance", limitation: "Does not check rails, brackets, counterweight, buffers, doors or installation tolerances." },
] as const;

export type LiftDesignResult = {
  calculationModelVersion: "preliminary-2";
  driveArrangement: "mr" | "mrl" | "hydraulic";
  tractionConfiguration: null | { ropeCount: number | null; ropeDiameterMm: number | null; sheaveDiameterMm: number | null; sheaveGrooveCount: number | null; suspensionRatio: 1 | 2 | null; machineRatedRpm: number | null; machineRatedPowerKw: number | null; machineRatedTorqueNm: number | null; ropeLinearMassKgPerM: number | null; ropeMinimumBreakingLoadKN: number | null; ropeDynamicFactor: number | null; ropeTerminationEfficiency: number | null; grooveFrictionCoefficient: number | null; wrapAngleDeg: number | null; completeness: "unselected" | "partial" | "input-complete"; status: "preliminary" };
  driveEnvelope: null | { arrangement: "mr" | "mrl"; machineRoomWidthMm: number; machineRoomDepthMm: number; machineRoomHeightMm: number; machineWidthMm: number; machineDepthMm: number; machineHeightMm: number; machineXmm: number; machineYmm: number };
  assumptions: typeof LIFT_CALCULATION_ASSUMPTIONS;
  valid: boolean;
  errors: string[];
  warnings: string[];
  ratedLoadKg: number;
  ratedLoadBasis: "persons-x-75" | "explicit-load" | "legacy-fallback";
  effectiveMovingMassKg: number;
  carAreaM2: number;
  shaftAreaM2: number;
  widthClearanceMm: number;
  depthClearanceMm: number;
  averageFloorRiseMm: number;
  idealTravelSeconds: number;
  counterweightMassEstimateKg: number;
  steadyStatePowerEstimateKw: number;
};

export function isPersonRatedLiftSystem(system: LiftDesignInput["system"]): boolean {
  return system === "passenger" || system === "home" || system === "panoramic";
}

export function resolveLiftRatedLoad(input: LiftDesignInput): { ratedLoadKg: number; basis: LiftDesignResult["ratedLoadBasis"] } {
  if (isPersonRatedLiftSystem(input.system)) return { ratedLoadKg: input.ratedPersons * 75, basis: "persons-x-75" };
  if (Number.isFinite(input.ratedLoadKg) && (input.ratedLoadKg || 0) > 0) return { ratedLoadKg: input.ratedLoadKg as number, basis: "explicit-load" };
  return { ratedLoadKg: input.ratedPersons * 75, basis: "legacy-fallback" };
}

export function liftDesignEngine(input: LiftDesignInput): LiftDesignResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const numeric = Object.entries(input).filter(([, value]) => typeof value === "number") as [string, number][];
  if (numeric.some(([, value]) => !Number.isFinite(value))) errors.push("All numeric parameters must be finite numbers.");
  if (input.floors < 2) errors.push("At least two floors are required.");
  if (input.travelMm <= 0) errors.push("Travel height must be greater than zero.");
  const personRatedSystem = isPersonRatedLiftSystem(input.system);
  if (personRatedSystem && input.ratedPersons <= 0) errors.push("Rated passenger count must be greater than zero.");
  if (personRatedSystem && !Number.isInteger(input.ratedPersons)) errors.push("Rated passenger count must be a whole number of persons.");
  if (!personRatedSystem && input.ratedLoadKg !== undefined && (!Number.isFinite(input.ratedLoadKg) || input.ratedLoadKg <= 0)) errors.push("Explicit rated load must be a finite value greater than zero for this lift system.");
  if (!personRatedSystem && input.ratedLoadKg === undefined && input.ratedPersons <= 0) errors.push("An explicit rated load is required for this non-passenger system.");
  if ([input.carWidthMm, input.carDepthMm, input.shaftWidthMm, input.shaftDepthMm, input.doorWidthMm].some(value => value <= 0)) errors.push("Car, shaft and door dimensions must be greater than zero.");
  if (input.carHeightMm !== undefined && (!Number.isFinite(input.carHeightMm) || input.carHeightMm <= 0)) errors.push("Car clear height must be a finite value greater than zero.");
  const optionalDimensions = [input.tractionRopeDiameterMm,input.tractionSheaveDiameterMm,input.doorHeightMm,input.doorThicknessMm,input.railOffsetMm,input.railWidthMm,input.railDepthMm,...(input.drive === "traction" ? [input.counterweightWidthMm,input.counterweightDepthMm,input.counterweightHeightMm,input.tractionMachineWidthMm,input.tractionMachineDepthMm,input.tractionMachineHeightMm,...((input.machineRoomArrangement ?? "mrl") === "mr" ? [input.machineRoomWidthMm,input.machineRoomDepthMm,input.machineRoomHeightMm] : [])] : []),input.bufferWidthMm,input.bufferDepthMm,input.bufferHeightMm];
  if (optionalDimensions.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) errors.push("Optional component dimensions must be finite values greater than zero.");
  if (input.drive === "traction") {
    const positiveTractionInputs = [input.tractionRopeCount,input.tractionRopeDiameterMm,input.tractionSheaveDiameterMm,input.tractionSheaveGrooveCount,input.tractionMachineRatedRpm,input.tractionMachineRatedPowerKw,input.tractionMachineRatedTorqueNm,input.tractionRopeLinearMassKgPerM,input.tractionRopeMinimumBreakingLoadKN,input.tractionRopeDynamicFactor,input.tractionRopeTerminationEfficiency,input.tractionGrooveFrictionCoefficient,input.tractionWrapAngleDeg];
    if (positiveTractionInputs.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) errors.push("Optional traction rope, sheave and machine ratings must be finite values greater than zero.");
    if (input.tractionRopeCount !== undefined && !Number.isInteger(input.tractionRopeCount)) errors.push("Traction rope count must be a whole number.");
    if (input.tractionSheaveGrooveCount !== undefined && !Number.isInteger(input.tractionSheaveGrooveCount)) errors.push("Traction sheave groove count must be a whole number.");
    if (input.tractionRopeCount !== undefined && input.tractionSheaveGrooveCount !== undefined && input.tractionSheaveGrooveCount < input.tractionRopeCount) errors.push("Traction sheave groove count cannot be less than the configured rope count.");
    if (input.tractionSuspensionRatio !== undefined && input.tractionSuspensionRatio !== 1 && input.tractionSuspensionRatio !== 2) errors.push("Traction suspension ratio must be 1:1 or 2:1.");
    if (input.tractionRopeDynamicFactor !== undefined && input.tractionRopeDynamicFactor < 1) errors.push("Traction rope dynamic factor must be at least 1.");
    if (input.tractionRopeTerminationEfficiency !== undefined && input.tractionRopeTerminationEfficiency > 1) errors.push("Traction rope termination efficiency cannot exceed 1.");
    if (input.tractionGrooveFrictionCoefficient !== undefined && input.tractionGrooveFrictionCoefficient > 1.5) errors.push("Traction groove friction coefficient exceeds the supported screening range.");
    if (input.tractionWrapAngleDeg !== undefined && input.tractionWrapAngleDeg > 360) errors.push("Traction wrap angle cannot exceed 360 degrees.");
  }
  if (input.speedMs <= 0) errors.push("Rated speed must be greater than zero.");
  if (input.pitMm < 0 || input.overheadMm < 0 || input.carMassKg < 0) errors.push("Pit, overhead and car mass cannot be negative.");
  if (input.balanceFactor < 0 || input.balanceFactor > 1) errors.push("Balance factor must be between 0 and 1.");
  if (input.efficiency <= 0 || input.efficiency > 1) errors.push("Drive efficiency must be greater than 0 and at most 1.");

  const ratedLoad = resolveLiftRatedLoad(input);
  const ratedLoadKg = ratedLoad.ratedLoadKg;
  if (ratedLoad.basis === "legacy-fallback") warnings.push("Explicit rated load is missing for this non-passenger system; the legacy persons × 75 kg fallback is used only for continuity.");
  if (personRatedSystem && input.ratedLoadKg !== undefined && Math.abs(input.ratedLoadKg-ratedLoadKg)>0.001) warnings.push("Passenger capacity is derived from rated persons × 75 kg; the separate ratedLoadKg value is not used.");
  const carAreaM2 = input.carWidthMm * input.carDepthMm / 1_000_000;
  const shaftAreaM2 = input.shaftWidthMm * input.shaftDepthMm / 1_000_000;
  const widthClearanceMm = input.shaftWidthMm - input.carWidthMm;
  const depthClearanceMm = input.shaftDepthMm - input.carDepthMm;
  const averageFloorRiseMm = input.travelMm / Math.max(1, input.floors - 1);
  const idealTravelSeconds = input.speedMs > 0 ? input.travelMm / 1000 / input.speedMs : 0;
  const counterweightMassEstimateKg = input.drive === "hydraulic" ? 0 : input.carMassKg + ratedLoadKg * input.balanceFactor;
  const effectiveMovingMassKg = input.drive === "hydraulic" ? input.carMassKg + ratedLoadKg : ratedLoadKg * Math.max(input.balanceFactor, 1 - input.balanceFactor);
  const steadyStatePowerEstimateKw = input.efficiency > 0 ? Math.abs(effectiveMovingMassKg * 9.80665 * input.speedMs / input.efficiency) / 1000 : 0;

  if (widthClearanceMm <= 0 || depthClearanceMm <= 0) warnings.push("The entered car envelope does not fit inside the entered shaft envelope.");
  if (input.doorWidthMm >= input.carWidthMm) warnings.push("Door width is equal to or greater than car width; review the entrance geometry.");
  if (input.travelMm / 1000 / input.speedMs < 2) warnings.push("Ideal travel time is very short; acceleration, leveling and door times are not included.");
  if (input.system === "hospital" && input.ratedPersons < 13) warnings.push("Hospital bed-lift dimensions and load need a dedicated bed/stretcher layout review.");
  if (input.system === "home") warnings.push("Home-lift layout, travel, access, drive and rescue arrangements require a dedicated project review.");
  if (input.system === "car_lift") warnings.push("Vehicle platform dimensions, axle loads, vehicle envelope and loading geometry are not evaluated by this passenger-car model.");
  if (input.system === "industrial") warnings.push("Industrial lift duty, impact loads, goods handling and environmental conditions require application-specific calculations.");
  if (input.drive === "hydraulic" && input.speedMs > 1) warnings.push("Hydraulic drive speed selection needs specialist review for the selected duty and system architecture.");
  if (input.drive === "hydraulic") warnings.push("This base model does not calculate cylinder force, hydraulic pressure, pump flow, oil temperature or valve/braking behaviour; use the dedicated hydraulic analysis inputs.");
  if (input.carMassKg === 0) warnings.push("Enter the measured or manufacturer-specified empty car mass before using the drive-load estimate.");
  if (personRatedSystem) warnings.push("The 75 kg/person value is a preliminary project assumption, not a code-approved capacity or car-area rule.");
  warnings.push(input.drive === "hydraulic" ? "Hydraulic power is a simplified car-plus-load estimate; pressure losses, pump flow, cylinder geometry, oil temperature, valve behaviour, duty cycle and safety factors are excluded." : "Traction power is a steady-state worst-case imbalance estimate; acceleration, friction, sheave losses, rope mass, duty cycle and safety factors are excluded.");
  warnings.push("Shaft clearances are envelope differences only; guide rails, brackets, counterweight, buffers, doors and installation tolerances are not checked.");

  const driveArrangement = input.drive === "hydraulic" ? "hydraulic" : (input.machineRoomArrangement ?? "mrl");
  const positive = (value: number | undefined, fallback: number) => value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;
  const roomWidth = positive(input.machineRoomWidthMm, input.shaftWidthMm);
  const roomDepth = positive(input.machineRoomDepthMm, input.shaftDepthMm);
  const machineWidth = positive(input.tractionMachineWidthMm, 600);
  const machineDepth = positive(input.tractionMachineDepthMm, 700);
  const machineHeight = positive(input.tractionMachineHeightMm, 500);
  const tractionValues = [input.tractionRopeCount,input.tractionRopeDiameterMm,input.tractionSheaveDiameterMm,input.tractionSheaveGrooveCount,input.tractionSuspensionRatio,input.tractionMachineRatedRpm,input.tractionMachineRatedPowerKw,input.tractionMachineRatedTorqueNm,input.tractionRopeLinearMassKgPerM,input.tractionRopeMinimumBreakingLoadKN,input.tractionRopeDynamicFactor,input.tractionRopeTerminationEfficiency,input.tractionGrooveFrictionCoefficient,input.tractionWrapAngleDeg];
  const selectedTractionValues = tractionValues.filter(value => value !== undefined).length;
  const tractionConfiguration = input.drive === "hydraulic" ? null : {
    ropeCount: input.tractionRopeCount ?? null, ropeDiameterMm: input.tractionRopeDiameterMm ?? null,
    sheaveDiameterMm: input.tractionSheaveDiameterMm ?? null, sheaveGrooveCount: input.tractionSheaveGrooveCount ?? null,
    suspensionRatio: input.tractionSuspensionRatio ?? null, machineRatedRpm: input.tractionMachineRatedRpm ?? null,
    machineRatedPowerKw: input.tractionMachineRatedPowerKw ?? null, machineRatedTorqueNm: input.tractionMachineRatedTorqueNm ?? null, ropeLinearMassKgPerM: input.tractionRopeLinearMassKgPerM ?? null, ropeMinimumBreakingLoadKN: input.tractionRopeMinimumBreakingLoadKN ?? null, ropeDynamicFactor: input.tractionRopeDynamicFactor ?? null, ropeTerminationEfficiency: input.tractionRopeTerminationEfficiency ?? null, grooveFrictionCoefficient: input.tractionGrooveFrictionCoefficient ?? null, wrapAngleDeg: input.tractionWrapAngleDeg ?? null,
    completeness: (selectedTractionValues === 0 ? "unselected" : selectedTractionValues === tractionValues.length ? "input-complete" : "partial") as "unselected" | "partial" | "input-complete",
    status: "preliminary" as const,
  };
  const driveEnvelope = input.drive === "hydraulic" ? null : {
    arrangement: driveArrangement as "mr" | "mrl",
    machineRoomWidthMm: driveArrangement === "mr" ? roomWidth : input.shaftWidthMm,
    machineRoomDepthMm: driveArrangement === "mr" ? roomDepth : input.shaftDepthMm,
    machineRoomHeightMm: driveArrangement === "mr" ? positive(input.machineRoomHeightMm, 2200) : input.overheadMm,
    machineWidthMm: machineWidth, machineDepthMm: machineDepth, machineHeightMm: machineHeight,
    machineXmm: input.tractionMachineXmm ?? (driveArrangement === "mr" ? (roomWidth-machineWidth)/2 : input.shaftWidthMm-machineWidth-100),
    machineYmm: input.tractionMachineYmm ?? (driveArrangement === "mr" ? (roomDepth-machineDepth)/2 : 100),
  };
  return { calculationModelVersion: "preliminary-2", tractionConfiguration, assumptions: LIFT_CALCULATION_ASSUMPTIONS, valid: errors.length === 0, errors, warnings, driveArrangement, driveEnvelope, ratedLoadKg, ratedLoadBasis: ratedLoad.basis, effectiveMovingMassKg, carAreaM2, shaftAreaM2, widthClearanceMm, depthClearanceMm, averageFloorRiseMm, idealTravelSeconds, counterweightMassEstimateKg, steadyStatePowerEstimateKw };
}