import { MANUFACTURER_REFERENCE_CATALOG } from "./manufacturerReferenceCatalog";
import { calculateTractionDriveModel, DEFAULT_TRACTION_ACCELERATION_MS2 } from "./tractionDriveCalculation";

export type ElevatorEntranceSide = "front" | "rear" | "left" | "right";
export type ElevatorDoorOpening = "side" | "center" | "telescopic";
export type ElevatorDoorSlideDirection = "left" | "right";
export type ElevatorEntranceArrangement = "single" | "opposite" | "adjacent" | "custom";

export function resolveElevatorEntranceSides(input: Pick<LiftDesignInput, "entranceSides">): ElevatorEntranceSide[] {
  const valid: ElevatorEntranceSide[] = ["front", "rear", "left", "right"];
  const supplied = Array.isArray(input.entranceSides) ? input.entranceSides : ["front"];
  return valid.filter(side => supplied.includes(side));
}

export function getElevatorEntranceArrangement(sides: ElevatorEntranceSide[]): ElevatorEntranceArrangement {
  if (sides.length <= 1) return "single";
  if (sides.length === 2 && ((sides.includes("front") && sides.includes("rear")) || (sides.includes("left") && sides.includes("right")))) return "opposite";
  if (sides.length === 2) return "adjacent";
  return "custom";
}

export function validateElevatorEntranceConfiguration(input: Pick<LiftDesignInput, "entranceSides" | "doorWidthMm" | "carWidthMm" | "carDepthMm" | "doorOpeningFraction" | "doorOpening">): string[] {
  const sides = resolveElevatorEntranceSides(input);
  const errors: string[] = [];
  if (Array.isArray(input.entranceSides) && (input.entranceSides.length < 1 || input.entranceSides.length > 4 || new Set(input.entranceSides).size !== input.entranceSides.length || input.entranceSides.some(side => !["front", "rear", "left", "right"].includes(side)))) errors.push("تعداد و سمت ورودی‌ها باید شامل یک تا چهار سمت یکتا باشد.");
  if (input.doorOpeningFraction !== undefined && (!Number.isFinite(input.doorOpeningFraction) || input.doorOpeningFraction < 0 || input.doorOpeningFraction > 1)) errors.push("درصد بازشدگی درب باید بین صفر و یک باشد.");
  if (input.doorOpening === "telescopic" && (input.doorOpeningFraction ?? 0) > 0) errors.push("حرکت لته‌های تلسکوپی تا ورود نسبت حرکت و ابعاد معتبر سازنده قابل محاسبه نیست.");
  if (!Number.isFinite(input.doorWidthMm) || input.doorWidthMm <= 0) errors.push("عرض درب باید عددی و بزرگ‌تر از صفر باشد.");
  if (sides.some(side => (side === "front" || side === "rear" ? input.carWidthMm : input.carDepthMm) < input.doorWidthMm)) errors.push("عرض درب در یکی از سمت‌های انتخاب‌شده از عرض همان وجه کابین بیشتر است.");
  return errors;
}

export type LiftDesignInput = {
  system: "passenger" | "freight" | "hospital" | "panoramic" | "home" | "car_lift" | "industrial";
  drive: "traction" | "hydraulic";
  tractionMachineType?: "gearless" | "geared";
  /** Entrance sides are the single source of truth; count and arrangement are derived. */
  entranceSides?: ElevatorEntranceSide[];
  doorOpening?: ElevatorDoorOpening;
  /** 0 = closed, 1 = fully open; layout kinematics only until manufacturer motion data is supplied. */
  doorOpeningFraction?: number;
  doorSlideDirection?: ElevatorDoorSlideDirection;
  /** Selected Yaran catalogue references; IDs identify models, not certified mechanical geometry. */
  yaranCabinDoorModelId?: string;
  yaranLandingDoorModelId?: string;
  /** Cabin finish/configuration metadata, consumed by the central CAD model and exports. */
  cabinFinish?: "stainless" | "painted" | "mirror" | "glass";
  cabinFloorFinish?: "vinyl" | "granite" | "rubber" | "stainless";
  cabinMirrorSide?: "none" | "rear" | "full";
  cabinHandrailSides?: "none" | "one" | "three";
  cabinLighting?: "standard" | "led" | "indirect";
  /** Central traction drive arrangement. Undefined legacy projects are treated as MRL. */
  machineRoomArrangement?: "mr" | "mrl";
  machineRoomWidthMm?: number;
  machineRoomDepthMm?: number;
  machineRoomHeightMm?: number;
  /** User-entered, source-backed maintenance access geometry; no regulatory default is assumed. */
  machineServiceAccessSide?: "x-min" | "x-max" | "y-min" | "y-max";
  machineServiceClearanceMm?: number;
  machineServiceRouteWidthMm?: number;
  machineAccessDoorWidthMm?: number;
  machineExtractionPathWidthMm?: number;
  machineExtractionPathHeightMm?: number;
  /** Explicit MR/MRL access hardware and vertical route envelopes; all dimensions are project/drawing inputs. */
  machineAccessDoorHeightMm?: number;
  machineAccessDoorThicknessMm?: number;
  machineAccessDoorXmm?: number;
  machineAccessDoorYmm?: number;
  machineAccessDoorZmm?: number;
  machineAccessDoorOpen?: boolean;
  machineVerticalAccessXmm?: number;
  machineVerticalAccessYmm?: number;
  machineVerticalAccessZmm?: number;
  machineVerticalAccessWidthMm?: number;
  machineVerticalAccessDepthMm?: number;
  machineVerticalAccessHeightMm?: number;
  machineMaintenancePlatformXmm?: number;
  machineMaintenancePlatformYmm?: number;
  machineMaintenancePlatformZmm?: number;
  machineMaintenancePlatformWidthMm?: number;
  machineMaintenancePlatformDepthMm?: number;
  machineMaintenancePlatformThicknessMm?: number;
  machineVerticalExtractionXmm?: number;
  machineVerticalExtractionYmm?: number;
  machineVerticalExtractionZmm?: number;
  machineVerticalExtractionWidthMm?: number;
  machineVerticalExtractionDepthMm?: number;
  machineVerticalExtractionHeightMm?: number;
  machineHoistXmm?: number;
  machineHoistYmm?: number;
  machineHoistZmm?: number;
  machineHoistWidthMm?: number;
  machineHoistDepthMm?: number;
  machineHoistHeightMm?: number;
  machineHoistCapacityKg?: number;
  tractionMachineMassKg?: number;
  tractionMachineWidthMm?: number;
  tractionMachineDepthMm?: number;
  tractionMachineHeightMm?: number;
  /** Machine plan position in mm; defaults are derived from the selected room/shaft envelope. */
  tractionMachineXmm?: number;
  tractionMachineYmm?: number;
  /** Optional central traction reeving inputs; blank values remain explicitly unselected. */
  tractionRopeCount?: number;
  tractionRopeDiameterMm?: number;
  /** Center-to-center distance between adjacent ropes across the sheave face. */
  tractionRopeSpacingMm?: number;
  tractionRopeMinimumClearanceMm?: number;
  /** Minimum clearance from the rope envelope to the moving car/counterweight body. */
  tractionRopeAnchorClearanceMm?: number;
  tractionSheaveDiameterMm?: number;
  tractionSheaveFaceWidthMm?: number;
  tractionSheaveGrooveCount?: number;
  /** Configured anchor termination envelope; omitted dimensions do not invent hardware geometry. */
  tractionRopeAnchorWidthMm?: number;
  tractionRopeAnchorDepthMm?: number;
  tractionRopeAnchorHeightMm?: number;
  tractionSuspensionRatio?: 1 | 2;
  /** Optional exact manufacturer machine record; published ratings are used only when explicit values are absent. */
  tractionMachineCatalogId?: string;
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
  /** Central hydraulic jack/cylinder and power-unit selection; missing values remain unselected. */
  hydraulicJackType?: "direct-acting" | "roped" | "telescopic";
  hydraulicCylinderConstruction?: "plunger" | "piston";
  hydraulicCylinderCatalogId?: string;
  hydraulicCylinderCount?: number;
  hydraulicCylinderBoreMm?: number;
  hydraulicRodDiameterMm?: number;
  hydraulicCylinderStrokeMm?: number;
  hydraulicRopingRatio?: 1 | 2;
  hydraulicCylinderPlacement?: "center" | "side" | "twin-side";
  /** Axis along which a verified two-jack twin-side pair is separated. */
  hydraulicCylinderPairAxis?: "x" | "y";
  /** Manufacturer/structural evidence and anchor data; omitted values remain unapproved. */
  hydraulicJackMountingDrawingRef?: string;
  hydraulicJackStructuralApprovalRef?: string;
  hydraulicStructuralCalculationRef?: string;
  hydraulicReinforcementDrawingRef?: string;
  hydraulicJack1DesignLoadKN?: number;
  hydraulicJack2DesignLoadKN?: number;
  hydraulicConcreteStrengthMPa?: number;
  hydraulicAnchorEdgeDistanceMm?: number;
  hydraulicAnchorSpacingMm?: number;
  hydraulicAnchorTensionDemandKN?: number;
  hydraulicAnchorShearDemandKN?: number;
  hydraulicAnchorTensionCapacityKN?: number;
  hydraulicAnchorShearCapacityKN?: number;
  hydraulicSupportBearingDemandMPa?: number;
  hydraulicSupportBearingCapacityMPa?: number;
  hydraulicAnchorBoltDiameterMm?: number;
  hydraulicAnchorEmbedmentMm?: number;
  hydraulicAnchorBoltGrade?: string;
  hydraulicJackSupportWidthMm?: number;
  hydraulicJackSupportDepthMm?: number;
  hydraulicJackSupportThicknessMm?: number;
  hydraulicCylinderXmm?: number;
  hydraulicCylinderYmm?: number;
  hydraulicCylinderSpacingMm?: number;
  hydraulicCylinderUnsupportedLengthMm?: number;
  hydraulicCylinderEndConditionFactor?: number;
  hydraulicCylinderElasticModulusMPa?: number;
  hydraulicCylinderYieldStrengthMPa?: number;
  hydraulicPumpEfficiency?: number;
  hydraulicMaxPressureBar?: number;
  hydraulicMotorRpm?: number;
  hydraulicPowerUnitCatalogId?: string;
  hydraulicValveCatalogId?: string;
  hydraulicRuptureValveCatalogId?: string;
  hydraulicPowerUnitXmm?: number;
  hydraulicPowerUnitYmm?: number;
  hydraulicPipeInnerDiameterMm?: number;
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
  /** Terminal-stop and buffer-contact datums; must come from the approved lift layout. */
  carLowestStopZMm?: number;
  counterweightLowestStopZMm?: number;
  carBufferContactZMm?: number;
  counterweightBufferContactZMm?: number;
  bufferCompressionStrokeMm?: number;
  bufferRatedSpeedMs?: number;
  bufferEnergyCapacityKJ?: number;
  carBufferXmm?: number;
  carBufferYmm?: number;
  counterweightBufferXmm?: number;
  counterweightBufferYmm?: number;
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
  { id: "steady-state-power", value: "traction: worst full/empty load imbalance × gravity × speed / efficiency; hydraulic: pressure × pump flow / pump efficiency, with pressure from car load, reeving and total effective cylinder area", scope: "steady-state power estimate", limitation: "Preliminary only; excludes acceleration, pressure losses, friction, oil temperature, valve dynamics, duty cycle, unequal cylinder loading and safety factors." },
  { id: "hydraulic-reeving", value: "1:1: jack force equals supported car load; 2:1 with a jack-mounted moving sheave: jack force ×2, ram speed and stroke ÷2", scope: "hydraulic kinematic assumption", limitation: "The 2:1 relation is valid only for the defined moving-sheave-on-jack rope topology; rope anchorage and reeving must be confirmed from the approved drawing." },
  { id: "counterweight-estimate", value: "car mass + rated load × balance factor", scope: "counterweight mass estimate", limitation: "Does not replace manufacturer-specific suspension and balance calculations." },
  { id: "shaft-clearance-envelope", value: "shaft dimensions − car dimensions", scope: "nominal envelope clearance", limitation: "Does not check rails, brackets, counterweight, buffers, doors or installation tolerances." },
] as const;

export type LiftDesignResult = {
  calculationModelVersion: "preliminary-2";
  driveArrangement: "mr" | "mrl" | "hydraulic";
  tractionConfiguration: null | { machineCatalogId: string | null; machineManufacturer: string | null; machineDesignation: string | null; machineSourceDocument: string | null; machineSourceRevision: string | null; ropeCount: number | null; ropeDiameterMm: number | null; sheaveDiameterMm: number | null; sheaveGrooveCount: number | null; suspensionRatio: 1 | 2 | null; machineRatedRpm: number | null; machineRatedPowerKw: number | null; machineRatedTorqueNm: number | null; ropeLinearMassKgPerM: number | null; ropeMinimumBreakingLoadKN: number | null; ropeDynamicFactor: number | null; ropeTerminationEfficiency: number | null; grooveFrictionCoefficient: number | null; wrapAngleDeg: number | null; completeness: "unselected" | "partial" | "input-complete"; status: "preliminary" };
  hydraulicConfiguration: null | { jackType: LiftDesignInput["hydraulicJackType"] | null; cylinderConstruction: LiftDesignInput["hydraulicCylinderConstruction"] | null; cylinderCatalogId: string | null; cylinderCount: number | null; boreMm: number | null; rodDiameterMm: number | null; strokeMm: number | null; ropingRatio: 1 | 2 | null; placement: LiftDesignInput["hydraulicCylinderPlacement"] | null; powerUnitCatalogId: string | null; valveCatalogId: string | null; ruptureValveCatalogId: string | null; pumpEfficiency: number | null; maxPressureBar: number | null; completeness: "unselected" | "partial" | "input-complete"; status: "preliminary" };
  hydraulicCalculation: null | { construction: LiftDesignInput["hydraulicCylinderConstruction"] | null; ropingRatio: 1 | 2 | null; cylinderCount: number | null; effectiveAreaPerCylinderMm2: number | null; totalEffectiveAreaMm2: number | null; annularReturnAreaPerCylinderMm2: number | null; requiredCarForceN: number; requiredJackForcePerCylinderN: number | null; requiredPressureBar: number | null; carSpeedMs: number; cylinderSpeedMs: number | null; requiredFlowLMin: number | null; pumpEfficiency: number | null; estimatedMotorPowerKw: number | null; requiredCylinderStrokeMm: number | null; pressureLimitBar: number | null; powerUnitFlowRangeLMin: { minimum: number | null; maximum: number | null } | null; powerUnitMotorPowerRangeKw: { minimum: number | null; maximum: number | null } | null; ruptureValveFlowRangeLMin: { minimum: number | null; maximum: number | null } | null; powerUnitFlowCompatibility: "not-calculated" | "unavailable" | "within-range" | "below-range" | "above-range"; powerUnitMotorPowerCompatibility: "not-calculated" | "unavailable" | "within-range" | "below-range" | "above-range"; ruptureValveFlowCompatibility: "not-calculated" | "unavailable" | "within-range" | "below-range" | "above-range"; status: "unselected" | "partial" | "calculated" | "pressure-limit-exceeded"; basis: "catalogue-effective-area" | "input-dimensions" | "incomplete" };
  tractionCalculation: null | {
    status: "unselected" | "partial" | "calculated";
    reevingFactor: 1 | 2 | null;
    maximumStaticTensionPerRopeKN: number | null;
    dynamicTensionPerRopeKN: number | null;
    estimatedTotalRopeMassKg: number | null;
    estimatedRopeLengthPerRopeM: number | null;
    staticCarSideTensionPerRopeKN: number | null;
    staticCounterweightSideTensionPerRopeKN: number | null;
    accelerationAdjustedTensionPerRopeKN: number | null;
    tensionRatio: number | null;
    capstanCapacityRatio: number | null;
    capstanScreeningReserve: number | null;
    steadySheaveTorqueNm: number | null;
    accelerationIncrementPerRopeKN: number | null;
    peakSheaveTorqueNm: number | null;
    steadySheaveMechanicalPowerKw: number | null;
    peakSheaveMechanicalPowerKw: number | null;
    steadyDriveInputPowerKw: number | null;
    sheaveToRopeDiameterRatio: number | null;
    effectiveBreakingLoadPerRopeKN: number | null;
    screeningStrengthRatio: number | null;
    requiredSheaveTorqueNm: number | null;
    requiredSheaveSpeedRpm: number | null;
    estimatedSheaveMechanicalPowerKw: number | null;
    estimatedDriveInputPowerKw: number | null;
    limitations: string[];
  };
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

export function liftDesignEngine(input: LiftDesignInput, accelerationMs2 = DEFAULT_TRACTION_ACCELERATION_MS2): LiftDesignResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const tractionMachineCatalog = input.drive === "traction" && input.tractionMachineCatalogId
    ? MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === input.tractionMachineCatalogId && item.category === "traction-machine")
    : undefined;
  const tractionMachineCatalogNumber = (label: string): number | undefined => {
    const value = tractionMachineCatalog?.values.find(item => item.label === label)?.value;
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
  };
  const tractionMachineRatedRpm = input.tractionMachineRatedRpm ?? tractionMachineCatalogNumber("Reference rated speed");
  const tractionMachineRatedPowerKw = input.tractionMachineRatedPowerKw ?? tractionMachineCatalogNumber("Reference rated power");
  const tractionMachineRatedTorqueNm = input.tractionMachineRatedTorqueNm ?? tractionMachineCatalogNumber("Rated torque");
  if (input.tractionMachineCatalogId && input.drive === "traction" && !tractionMachineCatalog) {
    errors.push("Selected traction machine catalog record is missing or is not a traction-machine reference.");
  }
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
    const positiveTractionInputs = [input.tractionRopeCount,input.tractionRopeDiameterMm,input.tractionRopeSpacingMm,input.tractionRopeMinimumClearanceMm,input.tractionRopeAnchorClearanceMm,input.tractionSheaveDiameterMm,input.tractionSheaveFaceWidthMm,input.tractionRopeAnchorWidthMm,input.tractionRopeAnchorDepthMm,input.tractionRopeAnchorHeightMm,input.tractionSheaveGrooveCount,tractionMachineRatedRpm,tractionMachineRatedPowerKw,tractionMachineRatedTorqueNm,input.tractionRopeLinearMassKgPerM,input.tractionRopeMinimumBreakingLoadKN,input.tractionRopeDynamicFactor,input.tractionRopeTerminationEfficiency,input.tractionGrooveFrictionCoefficient,input.tractionWrapAngleDeg];
    if (positiveTractionInputs.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) errors.push("Optional traction rope, sheave and machine ratings must be finite values greater than zero.");
    if (input.tractionRopeCount !== undefined && !Number.isInteger(input.tractionRopeCount)) errors.push("Traction rope count must be a whole number.");
    if (input.tractionSheaveGrooveCount !== undefined && !Number.isInteger(input.tractionSheaveGrooveCount)) errors.push("Traction sheave groove count must be a whole number.");
    if (input.tractionRopeCount !== undefined && input.tractionSheaveGrooveCount !== undefined && input.tractionSheaveGrooveCount < input.tractionRopeCount) errors.push("Traction sheave groove count cannot be less than the configured rope count.");
    if (input.tractionSuspensionRatio !== undefined && input.tractionSuspensionRatio !== 1 && input.tractionSuspensionRatio !== 2) errors.push("Traction suspension ratio must be 1:1 or 2:1.");
    if (input.tractionRopeDynamicFactor !== undefined && input.tractionRopeDynamicFactor < 1) errors.push("Traction rope dynamic factor must be at least 1.");
    if (input.tractionRopeTerminationEfficiency !== undefined && input.tractionRopeTerminationEfficiency > 1) errors.push("Traction rope termination efficiency cannot exceed 1.");
    if (input.tractionGrooveFrictionCoefficient !== undefined && input.tractionGrooveFrictionCoefficient > 1.5) errors.push("Traction groove friction coefficient exceeds the supported screening range.");
    if (input.tractionWrapAngleDeg !== undefined && input.tractionWrapAngleDeg > 360) errors.push("Traction wrap angle cannot exceed 360 degrees.");
  } else {
    if(input.hydraulicCylinderCount!==undefined&&(!Number.isInteger(input.hydraulicCylinderCount)||input.hydraulicCylinderCount<1||input.hydraulicCylinderCount>8))errors.push("Hydraulic cylinder count must be an integer from 1 to 8.");
    if(input.hydraulicCylinderBoreMm!==undefined&&(!Number.isFinite(input.hydraulicCylinderBoreMm)||input.hydraulicCylinderBoreMm<20||input.hydraulicCylinderBoreMm>500))errors.push("Hydraulic cylinder bore must be between 20 and 500 mm.");
    if(input.hydraulicRodDiameterMm!==undefined&&(!Number.isFinite(input.hydraulicRodDiameterMm)||input.hydraulicRodDiameterMm<=0||input.hydraulicRodDiameterMm>= (input.hydraulicCylinderBoreMm??Infinity)))errors.push("Hydraulic rod diameter must be positive and smaller than the cylinder bore.");
    if(input.hydraulicCylinderStrokeMm!==undefined&&(!Number.isFinite(input.hydraulicCylinderStrokeMm)||input.hydraulicCylinderStrokeMm<=0||input.hydraulicCylinderStrokeMm>50000))errors.push("Hydraulic cylinder stroke must be positive and at most 50000 mm.");
    if(input.hydraulicRopingRatio!==undefined&&input.hydraulicRopingRatio!==1&&input.hydraulicRopingRatio!==2)errors.push("Hydraulic roping ratio must be 1:1 or 2:1.");
    if(input.hydraulicCylinderPlacement==="twin-side"&&(input.hydraulicCylinderCount??0)<2)errors.push("Twin-side cylinder placement requires at least two cylinders.");
    if((input.hydraulicCylinderCount??0)>1&&input.hydraulicCylinderSpacingMm===undefined)errors.push("Multiple hydraulic cylinders require a documented centerline spacing.");
    if(input.hydraulicCylinderBoreMm!==undefined&&input.hydraulicCylinderPlacement){
      const count=input.hydraulicCylinderCount??1,spacing=input.hydraulicCylinderSpacingMm??0;
      const centerX=input.hydraulicCylinderXmm??(input.hydraulicCylinderPlacement==="center"?input.shaftWidthMm/2:undefined);
      const centerY=input.hydraulicCylinderYmm??(input.hydraulicCylinderPlacement==="center"?input.shaftDepthMm/2:undefined);
      if(centerX!==undefined&&centerY!==undefined){
        for(let index=0;index<count;index++){
          const x=centerX+(index-(count-1)/2)*spacing-input.hydraulicCylinderBoreMm/2,y=centerY-input.hydraulicCylinderBoreMm/2;
          if(x<0||y<0||x+input.hydraulicCylinderBoreMm>input.shaftWidthMm||y+input.hydraulicCylinderBoreMm>input.shaftDepthMm)errors.push("Hydraulic cylinder envelope falls outside the shaft; review centerline coordinates and spacing.");
        }
      }
    }
    if(input.hydraulicCylinderSpacingMm!==undefined&&(!Number.isFinite(input.hydraulicCylinderSpacingMm)||input.hydraulicCylinderSpacingMm<=0))errors.push("Hydraulic cylinder spacing must be positive.");
    if(input.hydraulicCylinderXmm!==undefined&&(!Number.isFinite(input.hydraulicCylinderXmm)||input.hydraulicCylinderXmm<0))errors.push("Hydraulic cylinder X position must be non-negative.");
    if(input.hydraulicCylinderYmm!==undefined&&(!Number.isFinite(input.hydraulicCylinderYmm)||input.hydraulicCylinderYmm<0))errors.push("Hydraulic cylinder Y position must be non-negative.");
    if(input.hydraulicPumpEfficiency!==undefined&&(!Number.isFinite(input.hydraulicPumpEfficiency)||input.hydraulicPumpEfficiency<.1||input.hydraulicPumpEfficiency>1))errors.push("Hydraulic pump efficiency must be between 0.1 and 1.");
    if(input.hydraulicMaxPressureBar!==undefined&&(!Number.isFinite(input.hydraulicMaxPressureBar)||input.hydraulicMaxPressureBar<10||input.hydraulicMaxPressureBar>500))errors.push("Hydraulic maximum pressure must be between 10 and 500 bar.");
    if(input.hydraulicMotorRpm!==undefined&&(!Number.isFinite(input.hydraulicMotorRpm)||input.hydraulicMotorRpm<1||input.hydraulicMotorRpm>10000))errors.push("Hydraulic motor RPM must be between 1 and 10000.");
    if(input.hydraulicCylinderUnsupportedLengthMm!==undefined&&(!Number.isFinite(input.hydraulicCylinderUnsupportedLengthMm)||input.hydraulicCylinderUnsupportedLengthMm<=0))errors.push("Hydraulic cylinder unsupported length must be positive.");
    if(input.hydraulicCylinderEndConditionFactor!==undefined&&(!Number.isFinite(input.hydraulicCylinderEndConditionFactor)||input.hydraulicCylinderEndConditionFactor<.5||input.hydraulicCylinderEndConditionFactor>2))errors.push("Hydraulic cylinder end-condition factor must be between 0.5 and 2.");
    if(input.hydraulicCylinderElasticModulusMPa!==undefined&&(!Number.isFinite(input.hydraulicCylinderElasticModulusMPa)||input.hydraulicCylinderElasticModulusMPa<=0))errors.push("Hydraulic cylinder elastic modulus must be positive.");
    if(input.hydraulicCylinderYieldStrengthMPa!==undefined&&(!Number.isFinite(input.hydraulicCylinderYieldStrengthMPa)||input.hydraulicCylinderYieldStrengthMPa<=0))errors.push("Hydraulic cylinder yield strength must be positive.");
    if(input.hydraulicPowerUnitXmm!==undefined&&(!Number.isFinite(input.hydraulicPowerUnitXmm)||input.hydraulicPowerUnitXmm<0))errors.push("Hydraulic power unit X position must be non-negative.");
    if(input.hydraulicPowerUnitYmm!==undefined&&(!Number.isFinite(input.hydraulicPowerUnitYmm)||input.hydraulicPowerUnitYmm<0))errors.push("Hydraulic power unit Y position must be non-negative.");
    if(input.hydraulicPipeInnerDiameterMm!==undefined&&(!Number.isFinite(input.hydraulicPipeInnerDiameterMm)||input.hydraulicPipeInnerDiameterMm<=0))errors.push("Hydraulic pipe inner diameter must be positive.");
    if(input.hydraulicJackType==="direct-acting"&&input.hydraulicRopingRatio!==undefined&&input.hydraulicRopingRatio!==1)errors.push("Direct-acting hydraulic jacks require a 1:1 ratio in this preliminary model.");
    if(input.hydraulicJackType==="roped"&&input.hydraulicRopingRatio!==undefined&&input.hydraulicRopingRatio!==2)errors.push("Roped hydraulic jacks require a 2:1 ratio in this preliminary model.");
    if(input.hydraulicCylinderStrokeMm!==undefined&&input.hydraulicRopingRatio!==undefined&&input.hydraulicJackType!=="telescopic"&&input.hydraulicCylinderStrokeMm<input.travelMm/input.hydraulicRopingRatio)errors.push("Hydraulic cylinder stroke is shorter than the theoretical travel divided by the selected roping ratio.");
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
  const hydraulicCatalog = input.hydraulicCylinderCatalogId ? MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === input.hydraulicCylinderCatalogId) : undefined;
  const hydraulicCatalogNumber = (label: string): number | undefined => {
    const value = hydraulicCatalog?.values.find(item => item.label === label)?.value;
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
  };
  const hydraulicAreaFromCatalog = input.drive === "hydraulic" && input.hydraulicCylinderConstruction === "plunger"
    ? hydraulicCatalogNumber("Ram effective area") : undefined;
  const hydraulicDiameterFromCatalog = input.drive === "hydraulic" && input.hydraulicCylinderConstruction === "plunger"
    ? hydraulicCatalogNumber("Ram diameter") : undefined;
  const hydraulicDiameter = hydraulicDiameterFromCatalog ?? input.hydraulicCylinderBoreMm;
  const hydraulicAreaPerCylinder = input.drive !== "hydraulic" || !input.hydraulicCylinderConstruction || !hydraulicDiameter
    ? null
    : hydraulicAreaFromCatalog ?? Math.PI * hydraulicDiameter * hydraulicDiameter / 4;
  const hydraulicAnnularReturnArea = input.drive === "hydraulic" && input.hydraulicCylinderConstruction === "piston" && input.hydraulicCylinderBoreMm && input.hydraulicRodDiameterMm
    ? Math.PI * (input.hydraulicCylinderBoreMm ** 2 - input.hydraulicRodDiameterMm ** 2) / 4 : null;
  const hydraulicCount = input.hydraulicCylinderCount ?? null;
  const hydraulicRatio = input.hydraulicRopingRatio ?? null;
  const hydraulicTotalArea = hydraulicAreaPerCylinder !== null && hydraulicCount !== null ? hydraulicAreaPerCylinder * hydraulicCount : null;
  const hydraulicRequiredCarForceN = (input.carMassKg + ratedLoadKg) * 9.80665;
  // A jack-mounted moving sheave in 2:1 roping halves ram stroke/speed and doubles the force transmitted to the jack.
  const hydraulicRequiredJackForcePerCylinderN = hydraulicCount && hydraulicRatio ? hydraulicRequiredCarForceN * hydraulicRatio / hydraulicCount : null;
  const hydraulicRequiredPressureBar = hydraulicTotalArea && hydraulicRequiredJackForcePerCylinderN !== null
    ? (hydraulicRequiredJackForcePerCylinderN / (hydraulicAreaPerCylinder as number)) * 10 : null;
  const hydraulicCylinderSpeedMs = hydraulicRatio ? input.speedMs / hydraulicRatio : null;
  const hydraulicRequiredFlowLMin = hydraulicTotalArea !== null && hydraulicCylinderSpeedMs !== null
    ? hydraulicTotalArea * hydraulicCylinderSpeedMs * 1000 * 60 / 1_000_000 : null;
  const hydraulicPumpEfficiency = input.hydraulicPumpEfficiency ?? null;
  const hydraulicEstimatedMotorPowerKw = hydraulicRequiredPressureBar !== null && hydraulicRequiredFlowLMin !== null && hydraulicPumpEfficiency !== null
    ? hydraulicRequiredPressureBar * hydraulicRequiredFlowLMin / 600 / hydraulicPumpEfficiency : null;
  const hydraulicRequiredCylinderStrokeMm = hydraulicRatio && input.hydraulicJackType !== "telescopic" ? input.travelMm / hydraulicRatio : null;
  const hydraulicMaxStaticPressureBar = hydraulicCatalogNumber("Maximum static pressure") !== undefined ? (hydraulicCatalogNumber("Maximum static pressure") as number) * 10 : null;
  const hydraulicValveCatalog = input.hydraulicValveCatalogId ? MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === input.hydraulicValveCatalogId) : undefined;
  const hydraulicPowerUnitCatalog = input.hydraulicPowerUnitCatalogId ? MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === input.hydraulicPowerUnitCatalogId) : undefined;
  const hydraulicRangeBounds = (catalog: typeof MANUFACTURER_REFERENCE_CATALOG[number] | undefined, label: string): { minimum: number | null; maximum: number | null } | null => {
    const value = catalog?.values.find(item => item.label === label)?.value;
    if (typeof value === "number" && Number.isFinite(value) && value > 0) return { minimum: value, maximum: value };
    if (typeof value !== "string") return null;
    const range = value.match(/([0-9]+(?:\.[0-9]+)?)\s*[–-]\s*([0-9]+(?:\.[0-9]+)?)/);
    if (range) return { minimum: Number(range[1]), maximum: Number(range[2]) };
    const upper = value.match(/(?:up to|تا)\s*([0-9]+(?:\.[0-9]+)?)/i);
    return upper ? { minimum: null, maximum: Number(upper[1]) } : null;
  };
  const hydraulicRangeMaximum = (catalog: typeof MANUFACTURER_REFERENCE_CATALOG[number] | undefined, label: string): number | undefined =>
    hydraulicRangeBounds(catalog, label)?.maximum ?? undefined;
  const hydraulicRuptureValveCatalog = input.hydraulicRuptureValveCatalogId ? MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === input.hydraulicRuptureValveCatalogId) : undefined;
  const hydraulicPowerUnitFlowRangeLMin = hydraulicRangeBounds(hydraulicPowerUnitCatalog, "Pump flow range");
  const hydraulicPowerUnitMotorPowerRangeKw = hydraulicRangeBounds(hydraulicPowerUnitCatalog, "Motor power range");
  const hydraulicRuptureValveFlowRangeLMin = hydraulicRangeBounds(hydraulicRuptureValveCatalog, "Flow range");
  const hydraulicRangeCompatibility = (required: number | null, range: { minimum: number | null; maximum: number | null } | null): "not-calculated" | "unavailable" | "within-range" | "below-range" | "above-range" => {
    if (required === null || !Number.isFinite(required)) return "not-calculated";
    if (!range) return "unavailable";
    if (range.minimum !== null && required < range.minimum) return "below-range";
    if (range.maximum !== null && required > range.maximum) return "above-range";
    return "within-range";
  };
  const hydraulicPowerUnitFlowCompatibility = hydraulicRangeCompatibility(hydraulicRequiredFlowLMin, hydraulicPowerUnitFlowRangeLMin);
  const hydraulicPowerUnitMotorPowerCompatibility = hydraulicRangeCompatibility(hydraulicEstimatedMotorPowerKw, hydraulicPowerUnitMotorPowerRangeKw);
  const hydraulicRuptureValveFlowCompatibility = hydraulicRangeCompatibility(hydraulicRequiredFlowLMin, hydraulicRuptureValveFlowRangeLMin);
  const hydraulicValvePressureLimitBar = hydraulicRangeMaximum(hydraulicValveCatalog, "Valve pressure range") ?? hydraulicRangeMaximum(hydraulicValveCatalog, "Working pressure");
  const hydraulicPowerUnitPressureLimitBar = hydraulicRangeMaximum(hydraulicPowerUnitCatalog, "Operating pressure");
  const hydraulicRuptureValvePressureLimitBar = hydraulicRangeMaximum(hydraulicRuptureValveCatalog, "Working pressure");
  const hydraulicPressureLimits = [input.hydraulicMaxPressureBar, hydraulicMaxStaticPressureBar, hydraulicValvePressureLimitBar, hydraulicPowerUnitPressureLimitBar, hydraulicRuptureValvePressureLimitBar]
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value > 0);
  const hydraulicPressureLimit = hydraulicPressureLimits.length ? Math.min(...hydraulicPressureLimits) : null;
  const hydraulicPressureExceeded = hydraulicRequiredPressureBar !== null && hydraulicPressureLimit !== null && hydraulicRequiredPressureBar > hydraulicPressureLimit;
  const hydraulicCalculation = input.drive !== "hydraulic" ? null : {
    construction: input.hydraulicCylinderConstruction ?? null, ropingRatio: hydraulicRatio, cylinderCount: hydraulicCount,
    effectiveAreaPerCylinderMm2: hydraulicAreaPerCylinder, totalEffectiveAreaMm2: hydraulicTotalArea,
    annularReturnAreaPerCylinderMm2: hydraulicAnnularReturnArea, requiredCarForceN: hydraulicRequiredCarForceN,
    requiredJackForcePerCylinderN: hydraulicRequiredJackForcePerCylinderN, requiredPressureBar: hydraulicRequiredPressureBar,
    carSpeedMs: input.speedMs, cylinderSpeedMs: hydraulicCylinderSpeedMs, requiredFlowLMin: hydraulicRequiredFlowLMin,
    pumpEfficiency: hydraulicPumpEfficiency, estimatedMotorPowerKw: hydraulicEstimatedMotorPowerKw,
    requiredCylinderStrokeMm: hydraulicRequiredCylinderStrokeMm, pressureLimitBar: hydraulicPressureLimit,
    powerUnitFlowRangeLMin: hydraulicPowerUnitFlowRangeLMin,
    powerUnitMotorPowerRangeKw: hydraulicPowerUnitMotorPowerRangeKw,
    ruptureValveFlowRangeLMin: hydraulicRuptureValveFlowRangeLMin,
    powerUnitFlowCompatibility: hydraulicPowerUnitFlowCompatibility,
    powerUnitMotorPowerCompatibility: hydraulicPowerUnitMotorPowerCompatibility,
    ruptureValveFlowCompatibility: hydraulicRuptureValveFlowCompatibility,
    status: hydraulicPressureExceeded ? "pressure-limit-exceeded" as const : hydraulicRequiredPressureBar !== null && hydraulicRequiredFlowLMin !== null
      ? hydraulicEstimatedMotorPowerKw !== null ? "calculated" as const : "partial" as const : hydraulicAreaPerCylinder !== null || hydraulicCount !== null || hydraulicRatio !== null ? "partial" as const : "unselected" as const,
    basis: hydraulicAreaFromCatalog !== undefined ? "catalogue-effective-area" as const : hydraulicAreaPerCylinder !== null ? "input-dimensions" as const : "incomplete" as const,
  };
  if (input.drive === "hydraulic" && input.hydraulicPowerUnitCatalogId && hydraulicPowerUnitFlowCompatibility === "below-range") warnings.push("دبی محاسبه‌شده کمتر از حداقل دبی منتشرشده پاوریونیت انتخابی است؛ انتخاب پمپ/سرعت باید بازبینی شود.");
  if (input.drive === "hydraulic" && input.hydraulicPowerUnitCatalogId && hydraulicPowerUnitFlowCompatibility === "above-range") warnings.push("دبی محاسبه‌شده از حداکثر دبی منتشرشده پاوریونیت انتخابی بیشتر است؛ این ترکیب در محدوده کاتالوگ قرار ندارد.");
  if (input.drive === "hydraulic" && input.hydraulicPowerUnitCatalogId && hydraulicPowerUnitMotorPowerCompatibility === "below-range") warnings.push("توان موتور محاسبه‌شده کمتر از بازه توان منتشرشده پاوریونیت است؛ این مقایسه فقط غربالگری است و توان نامی سفارش باید تأیید شود.");
  if (input.drive === "hydraulic" && input.hydraulicPowerUnitCatalogId && hydraulicPowerUnitMotorPowerCompatibility === "above-range") warnings.push("توان موتور محاسبه‌شده از حداکثر بازه منتشرشده پاوریونیت بیشتر است؛ این ترکیب در محدوده کاتالوگ قرار ندارد.");
  if (input.drive === "hydraulic" && input.hydraulicRuptureValveCatalogId && hydraulicRuptureValveFlowCompatibility === "above-range") warnings.push("دبی محاسبه‌شده از حداکثر دبی منتشرشده شیر ترکیدگی انتخابی بیشتر است؛ شیر مناسب باید از نظر دبی و اتصال دوباره انتخاب شود.");
  if (input.drive === "hydraulic" && input.hydraulicPowerUnitCatalogId === "blain-pu60") warnings.push("Blain PU60 به‌دلیل اختلاف ابعاد در مراجع منتشرشده، فقط مرجع حل‌نشده است و نباید به‌عنوان پاوریونیت تأییدشده یا هندسه ساخت انتخاب شود.");
  if (input.drive === "hydraulic" && input.hydraulicPowerUnitCatalogId === "hydronic-mhy4-ev10-3-4" && input.hydraulicValveCatalogId && input.hydraulicValveCatalogId !== "hydronic-ev10-3-4") warnings.push("پاوریونیت MHY4 در مرجع انتخابی با شیر EV10 یکپارچه است؛ انتخاب شیر جداگانه متفاوت نیازمند نقشه پیکربندی سفارش است.");
  if (input.drive === "hydraulic" && hydraulicPowerUnitCatalog?.geometryStatus === "published-envelope-only") warnings.push("ابعاد پاوریونیت فقط پاکت بیرونی کاتالوگی است؛ محل دقیق پورت‌ها، اتصالات و اجزای داخلی برای CAD تأیید نشده‌اند.");
  if (input.drive === "hydraulic" && hydraulicValveCatalog?.id === "hydronic-ev10-3-4") warnings.push("شیر EV10 مرجع شماتیک مدار دارد، اما فشار کاری و مختصات سه‌بعدی پورت‌های آن در سند موجود نیست.");
  if (input.drive === "hydraulic" && hydraulicPressureExceeded) errors.push("Calculated hydraulic operating pressure exceeds the configured or selected manufacturer's pressure limit.");
  if (input.drive === "hydraulic" && hydraulicCount !== null && hydraulicCount > 1) warnings.push("Equal load sharing between hydraulic cylinders is assumed; cylinder synchronization and unequal load distribution are not modelled.");
  if (input.drive === "hydraulic" && hydraulicAreaPerCylinder !== null && hydraulicRequiredFlowLMin !== null && hydraulicPumpEfficiency === null) warnings.push("Hydraulic motor power is not calculated because hydraulic pump efficiency has not been specified.");

  const effectiveMovingMassKg = input.drive === "hydraulic" ? input.carMassKg + ratedLoadKg : ratedLoadKg * Math.max(input.balanceFactor, 1 - input.balanceFactor);
  const tractionInputsComplete = input.drive === "traction" && Number.isFinite(accelerationMs2) && accelerationMs2 >= 0 && accelerationMs2 < 9.80665 && input.efficiency > 0 && input.efficiency <= 1 && input.speedMs > 0 && input.travelMm > 0 && ratedLoadKg > 0 && input.carMassKg >= 0 &&
    input.tractionSuspensionRatio !== undefined && input.tractionRopeCount !== undefined &&
    input.tractionRopeDiameterMm !== undefined && input.tractionSheaveGrooveCount !== undefined &&
    input.tractionRopeLinearMassKgPerM !== undefined && input.tractionRopeMinimumBreakingLoadKN !== undefined &&
    input.tractionRopeDynamicFactor !== undefined && input.tractionRopeTerminationEfficiency !== undefined &&
    input.tractionSheaveDiameterMm !== undefined;
  const centralTractionModel = tractionInputsComplete ? calculateTractionDriveModel({
    ratedLoadKg, carMassKg: input.carMassKg, balanceFactor: input.balanceFactor, travelMm: input.travelMm,
    carSpeedMs: input.speedMs, driveEfficiency: input.efficiency, suspensionRatio: input.tractionSuspensionRatio as 1 | 2,
    ropeCount: input.tractionRopeCount as number, ropeDiameterMm: input.tractionRopeDiameterMm as number,
    sheaveGrooveCount: input.tractionSheaveGrooveCount as number,
    ropeLinearMassKgPerM: input.tractionRopeLinearMassKgPerM as number,
    ropeMinimumBreakingLoadKN: input.tractionRopeMinimumBreakingLoadKN as number,
    ropeDynamicFactor: input.tractionRopeDynamicFactor as number,
    ropeTerminationEfficiency: input.tractionRopeTerminationEfficiency as number,
    sheaveDiameterMm: input.tractionSheaveDiameterMm as number,
    grooveFrictionCoefficient: input.tractionGrooveFrictionCoefficient,
    wrapAngleDeg: input.tractionWrapAngleDeg,
    accelerationMs2,
  }) : null;
  const steadyStatePowerEstimateKw = input.drive === "hydraulic" && hydraulicEstimatedMotorPowerKw !== null
    ? hydraulicEstimatedMotorPowerKw
    : centralTractionModel ? centralTractionModel.steadySheaveMechanicalPowerKw / input.efficiency
      : input.efficiency > 0 ? Math.abs(effectiveMovingMassKg * 9.80665 * input.speedMs / input.efficiency) / 1000 : 0;
  const tractionRatio = input.drive === "traction" ? input.tractionSuspensionRatio ?? null : null;
  const tractionCalculation = input.drive !== "traction" ? null : {
    status: centralTractionModel ? "calculated" as const :
      tractionRatio === null && input.tractionRopeCount === undefined && input.tractionSheaveDiameterMm === undefined
        ? "unselected" as const : "partial" as const,
    reevingFactor: tractionRatio,
    maximumStaticTensionPerRopeKN: centralTractionModel?.maximumStaticTensionPerRopeKN ?? null,
    dynamicTensionPerRopeKN: centralTractionModel?.designTensionPerRopeKN ?? null,
    estimatedTotalRopeMassKg: centralTractionModel?.estimatedTotalRopeMassKg ?? null,
    estimatedRopeLengthPerRopeM: centralTractionModel?.estimatedRopeLengthPerRopeM ?? null,
    staticCarSideTensionPerRopeKN: centralTractionModel?.staticCarSideTensionPerRopeKN ?? null,
    staticCounterweightSideTensionPerRopeKN: centralTractionModel?.staticCounterweightSideTensionPerRopeKN ?? null,
    accelerationAdjustedTensionPerRopeKN: centralTractionModel?.accelerationAdjustedTensionPerRopeKN ?? null,
    tensionRatio: centralTractionModel?.tensionRatio ?? null,
    capstanCapacityRatio: centralTractionModel?.capstanCapacityRatio ?? null,
    capstanScreeningReserve: centralTractionModel?.capstanScreeningReserve ?? null,
    steadySheaveTorqueNm: centralTractionModel?.steadySheaveTorqueNm ?? null,
    accelerationIncrementPerRopeKN: centralTractionModel?.accelerationIncrementPerRopeKN ?? null,
    peakSheaveTorqueNm: centralTractionModel?.peakSheaveTorqueNm ?? null,
    steadySheaveMechanicalPowerKw: centralTractionModel?.steadySheaveMechanicalPowerKw ?? null,
    peakSheaveMechanicalPowerKw: centralTractionModel?.peakSheaveMechanicalPowerKw ?? null,
    steadyDriveInputPowerKw: centralTractionModel?.steadyDriveInputPowerKw ?? null,
    sheaveToRopeDiameterRatio: centralTractionModel?.sheaveToRopeDiameterRatio ?? null,
    effectiveBreakingLoadPerRopeKN: centralTractionModel?.effectiveBreakingLoadPerRopeKN ?? null,
    screeningStrengthRatio: centralTractionModel?.screeningStrengthRatio ?? null,
    requiredSheaveTorqueNm: centralTractionModel?.steadySheaveTorqueNm ?? null,
    requiredSheaveSpeedRpm: centralTractionModel?.requiredSheaveSpeedRpm ?? null,
    estimatedSheaveMechanicalPowerKw: centralTractionModel?.steadySheaveMechanicalPowerKw ?? null,
    estimatedDriveInputPowerKw: centralTractionModel?.estimatedDriveInputPowerKw ?? null,
    limitations: centralTractionModel?.limitations ?? [
      "Traction calculation is incomplete until rope count, rope diameter, groove count, reeving, rope mass, MBL, dynamic factor, termination efficiency and sheave diameter are supplied.",
      "No output is a standards acceptance, certified rope selection or final machine-sizing result.",
    ],
  };

  if (input.drive === "traction" && tractionMachineCatalog?.id === "montanari-mgv25m-mgv25152803b700" &&
      (input.tractionSheaveDiameterMm === 210 || input.tractionSheaveDiameterMm === 240 || input.tractionSheaveDiameterMm === 320)) {
    const diameter = input.tractionSheaveDiameterMm;
    const ropeCount = input.tractionRopeCount;
    const ropeDiameter = input.tractionRopeDiameterMm;
    const grooveCount = input.tractionSheaveGrooveCount;
    const pitch = input.tractionRopeSpacingMm;
    const faceWidth = input.tractionSheaveFaceWidthMm;
    const close = (actual: number, expected: number) => Math.abs(actual - expected) <= 0.1;
    const reject = (message: string) => errors.push("MGV25M manufacturer table mismatch: " + message);
    if (ropeDiameter !== undefined && !close(ropeDiameter, diameter === 320 ? 8 : 6.5)) {
      reject("the selected sheave variant requires " + (diameter === 320 ? "8 mm" : "6.5 mm") + " rope.");
    }
    if (ropeCount !== undefined && grooveCount !== undefined && grooveCount !== ropeCount) {
      reject("the selected MGV25M rope-count configuration requires the configured groove count to equal the rope count.");
    }
    const allowed = diameter === 210
      ? [{ face: 106, min: 3, max: 8, pitch: 12 }, { face: 106, min: 9, max: 10, pitch: 9.5 }]
      : diameter === 240
        ? [
            { face: 70, min: 3, max: 5, pitch: 12 }, { face: 70, min: 3, max: 7, pitch: 9.5 },
            { face: 106, min: 6, max: 8, pitch: 12 }, { face: 106, min: 8, max: 10, pitch: 9.5 },
          ]
        : [
            { face: 80, min: 3, max: 4, pitch: 17 }, { face: 80, min: 3, max: 5, pitch: 13 }, { face: 80, min: 3, max: 6, pitch: 12 },
            { face: 115, min: 5, max: 6, pitch: 17 }, { face: 115, min: 6, max: 8, pitch: 13 }, { face: 115, min: 7, max: 8, pitch: 12 },
          ];
    if (faceWidth !== undefined && !allowed.some(option => close(faceWidth, option.face))) {
      reject("the entered sheave face width is not one of the published F variants.");
    }
    if (ropeCount !== undefined && pitch !== undefined) {
      const matching = allowed.some(option =>
        ropeCount >= option.min && ropeCount <= option.max &&
        close(pitch, option.pitch) &&
        (faceWidth === undefined || close(faceWidth, option.face)));
      if (!matching) reject("rope count, center pitch and face-width combination is not listed in MGV25M Rev11 Table 14.");
    } else {
      warnings.push("MGV25M Table 14 compatibility remains partial until rope count and rope center pitch are entered.");
    }
    if ((diameter === 240 || diameter === 320) && faceWidth === undefined) {
      warnings.push("MGV25M " + diameter + " mm sheave has multiple F face-width variants; select the exact published variant before compatibility review.");
    }
    warnings.push("MGV25M Rev11 publishes discrete rope diameter/count/pitch/face-width combinations, but not the complete groove cross-section; actual groove contact and Capstan results remain unverified.");
  }
  if (input.drive === "traction" && tractionMachineCatalog && input.tractionSheaveDiameterMm === undefined) warnings.push("سازنده و مدل محرکه به مرجع رسمی متصل شده‌اند، اما قطر و پیکربندی فلکهٔ مجاز هنوز انتخاب نشده است؛ از جدول شیار/طناب همان مدل انتخاب شود.");
  if (input.drive === "traction" && tractionMachineCatalog?.id === "montanari-mgv25m-mgv25152803b700" && input.tractionSheaveDiameterMm !== undefined && ![210, 240, 320].includes(input.tractionSheaveDiameterMm)) errors.push("قطر فلکه انتخابی در گزینه‌های منتشرشده برای MGV25M (210، 240 یا 320 میلی‌متر) وجود ندارد.");
  if (widthClearanceMm <= 0 || depthClearanceMm <= 0) warnings.push("The entered car envelope does not fit inside the entered shaft envelope.");
  if (input.doorWidthMm >= input.carWidthMm) warnings.push("Door width is equal to or greater than car width; review the entrance geometry.");
  if (input.travelMm / 1000 / input.speedMs < 2) warnings.push("Ideal travel time is very short; acceleration, leveling and door times are not included.");
  if (input.system === "hospital" && input.ratedPersons < 13) warnings.push("Hospital bed-lift dimensions and load need a dedicated bed/stretcher layout review.");
  if (input.system === "home") warnings.push("Home-lift layout, travel, access, drive and rescue arrangements require a dedicated project review.");
  if (input.system === "car_lift") warnings.push("Vehicle platform dimensions, axle loads, vehicle envelope and loading geometry are not evaluated by this passenger-car model.");
  if (input.system === "industrial") warnings.push("Industrial lift duty, impact loads, goods handling and environmental conditions require application-specific calculations.");
  if (input.drive === "hydraulic" && input.speedMs > 1) warnings.push("Hydraulic drive speed selection needs specialist review for the selected duty and system architecture.");
  if (input.drive === "hydraulic") warnings.push("Hydraulic sizing is preliminary: pressure is based on static car load and ideal reeving; pump flow uses effective cylinder area and cylinder speed. Pressure losses, acceleration, oil temperature, valve dynamics, emergency descent, duty cycle and safety factors are not modelled.");
  if(input.drive==="hydraulic"){
    if(!input.hydraulicJackType)warnings.push("نوع جک هیدرولیک انتخاب نشده است؛ مدل جک و کورس واقعی هنوز تعیین نشده‌اند.");
    if(!input.hydraulicCylinderConstruction)warnings.push("ساختار پلانجری یا پیستونی سیلندر مشخص نشده است؛ مساحت مؤثر هیدرولیک قابل تعیین نیست.");
    if(input.hydraulicCylinderCount===undefined||input.hydraulicCylinderBoreMm===undefined)warnings.push("تعداد و قطر داخلی سیلندر هیدرولیک در مدل مرکزی ثبت نشده‌اند.");
    if(!input.hydraulicCylinderPlacement)warnings.push("آرایش نصب جک هیدرولیک انتخاب نشده است.");
    if(!input.hydraulicPowerUnitCatalogId)warnings.push("پاور یونیت از کاتالوگ سازنده انتخاب نشده است؛ حجم مخزن، دبی و توان نامی در دسترس نیستند.");
    if(!input.hydraulicValveCatalogId)warnings.push("شیر کنترل هیدرولیک از کاتالوگ سازنده انتخاب نشده است.");
    if(!input.hydraulicRuptureValveCatalogId)warnings.push("شیر ترکیدگی/پاراشوت هیدرولیک از کاتالوگ سازنده انتخاب نشده است.");
  }
  if (input.carMassKg === 0) warnings.push("Enter the measured or manufacturer-specified empty car mass before using the drive-load estimate.");
  if (personRatedSystem) warnings.push("The 75 kg/person value is a preliminary project assumption, not a code-approved capacity or car-area rule.");
  warnings.push(input.drive === "hydraulic" ? "Hydraulic power is a simplified car-plus-load estimate; pressure losses, pump flow, cylinder geometry, oil temperature, valve behaviour, duty cycle and safety factors are excluded." : "Traction steady-state power is a worst-case imbalance estimate; a separate acceleration-adjusted peak estimate is available when the central rope and sheave inputs are complete. Actual friction, sheave losses, drivetrain inertia, duty cycle and standards safety factors remain outside this preliminary model.");
  warnings.push("Shaft clearances are envelope differences only; guide rails, brackets, counterweight, buffers, doors and installation tolerances are not checked.");

  const driveArrangement = input.drive === "hydraulic" ? "hydraulic" : (input.machineRoomArrangement ?? "mrl");
  const positive = (value: number | undefined, fallback: number) => value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;
  const roomWidth = positive(input.machineRoomWidthMm, input.shaftWidthMm);
  const roomDepth = positive(input.machineRoomDepthMm, input.shaftDepthMm);
  const catalogMachineWidth = tractionMachineCatalogNumber("Machine dimension A");
  const catalogMachineDepth = input.tractionSheaveDiameterMm === 320
    ? tractionMachineCatalogNumber("Machine dimension B · 320 mm sheave")
    : input.tractionSheaveDiameterMm === 210 || input.tractionSheaveDiameterMm === 240
      ? tractionMachineCatalogNumber("Machine dimension B · 210/240 mm sheave")
      : undefined;
  const catalogMachineHeight = tractionMachineCatalogNumber("Figure 4 overall vertical dimension");
  const machineWidth = positive(input.tractionMachineWidthMm, catalogMachineWidth ?? 600);
  const machineDepth = positive(input.tractionMachineDepthMm, catalogMachineDepth ?? 700);
  const machineHeight = positive(input.tractionMachineHeightMm, catalogMachineHeight ?? 500);
  const tractionValues = [input.tractionRopeCount,input.tractionRopeDiameterMm,input.tractionSheaveDiameterMm,input.tractionSheaveGrooveCount,input.tractionSuspensionRatio,tractionMachineRatedRpm,tractionMachineRatedPowerKw,tractionMachineRatedTorqueNm,input.tractionRopeLinearMassKgPerM,input.tractionRopeMinimumBreakingLoadKN,input.tractionRopeDynamicFactor,input.tractionRopeTerminationEfficiency,input.tractionGrooveFrictionCoefficient,input.tractionWrapAngleDeg];
  const selectedTractionValues = tractionValues.filter(value => value !== undefined).length;
  const tractionConfiguration = input.drive === "hydraulic" ? null : {
    machineCatalogId: tractionMachineCatalog?.id ?? null,
    machineManufacturer: tractionMachineCatalog?.manufacturer ?? null,
    machineDesignation: tractionMachineCatalog?.designation ?? null,
    machineSourceDocument: tractionMachineCatalog?.sourceDocument ?? null,
    machineSourceRevision: tractionMachineCatalog?.sourceRevision ?? null,
    ropeCount: input.tractionRopeCount ?? null, ropeDiameterMm: input.tractionRopeDiameterMm ?? null,
    sheaveDiameterMm: input.tractionSheaveDiameterMm ?? null, sheaveGrooveCount: input.tractionSheaveGrooveCount ?? null,
    suspensionRatio: input.tractionSuspensionRatio ?? null, machineRatedRpm: tractionMachineRatedRpm ?? null,
    machineRatedPowerKw: tractionMachineRatedPowerKw ?? null, machineRatedTorqueNm: tractionMachineRatedTorqueNm ?? null, ropeLinearMassKgPerM: input.tractionRopeLinearMassKgPerM ?? null, ropeMinimumBreakingLoadKN: input.tractionRopeMinimumBreakingLoadKN ?? null, ropeDynamicFactor: input.tractionRopeDynamicFactor ?? null, ropeTerminationEfficiency: input.tractionRopeTerminationEfficiency ?? null, grooveFrictionCoefficient: input.tractionGrooveFrictionCoefficient ?? null, wrapAngleDeg: input.tractionWrapAngleDeg ?? null,
    completeness: (selectedTractionValues === 0 ? "unselected" : selectedTractionValues === tractionValues.length ? "input-complete" : "partial") as "unselected" | "partial" | "input-complete",
    status: "preliminary" as const,
  };
  const hydraulicValues=[input.hydraulicJackType,input.hydraulicCylinderConstruction,input.hydraulicCylinderCount,input.hydraulicCylinderBoreMm,input.hydraulicRodDiameterMm,input.hydraulicCylinderStrokeMm,input.hydraulicRopingRatio,input.hydraulicCylinderPlacement,input.hydraulicPowerUnitCatalogId,input.hydraulicValveCatalogId,input.hydraulicRuptureValveCatalogId,input.hydraulicPumpEfficiency,input.hydraulicMaxPressureBar];
  const selectedHydraulicValues=hydraulicValues.filter(value=>value!==undefined).length;
  const hydraulicConfiguration=input.drive!=="hydraulic"?null:{
    jackType:input.hydraulicJackType??null,cylinderConstruction:input.hydraulicCylinderConstruction??null,cylinderCatalogId:input.hydraulicCylinderCatalogId??null,cylinderCount:input.hydraulicCylinderCount??null,boreMm:input.hydraulicCylinderBoreMm??null,
    rodDiameterMm:input.hydraulicRodDiameterMm??null,strokeMm:input.hydraulicCylinderStrokeMm??null,ropingRatio:input.hydraulicRopingRatio??null,
    placement:input.hydraulicCylinderPlacement??null,powerUnitCatalogId:input.hydraulicPowerUnitCatalogId??null,valveCatalogId:input.hydraulicValveCatalogId??null,ruptureValveCatalogId:input.hydraulicRuptureValveCatalogId??null,
    pumpEfficiency:input.hydraulicPumpEfficiency??null,maxPressureBar:input.hydraulicMaxPressureBar??null,
    completeness:(selectedHydraulicValues===0?"unselected":selectedHydraulicValues===hydraulicValues.length?"input-complete":"partial") as "unselected"|"partial"|"input-complete",
    status:"preliminary" as const,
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
  return { calculationModelVersion: "preliminary-2", tractionConfiguration, tractionCalculation, hydraulicConfiguration, hydraulicCalculation, assumptions: LIFT_CALCULATION_ASSUMPTIONS, valid: errors.length === 0, errors, warnings, driveArrangement, driveEnvelope, ratedLoadKg, ratedLoadBasis: ratedLoad.basis, effectiveMovingMassKg, carAreaM2, shaftAreaM2, widthClearanceMm, depthClearanceMm, averageFloorRiseMm, idealTravelSeconds, counterweightMassEstimateKg, steadyStatePowerEstimateKw };
}