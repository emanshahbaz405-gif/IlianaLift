export type LiftDesignInput = {
  system: "passenger" | "freight" | "hospital" | "panoramic" | "home" | "car_lift" | "industrial";
  drive: "traction" | "hydraulic";
  floors: number;
  travelMm: number;
  ratedPersons: number;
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
  { id: "rated-load-per-person", value: "75 kg/person", scope: "rated load estimate", limitation: "Preliminary project assumption; not a code-approved capacity or car-area rule." },
  { id: "ideal-travel-time", value: "travel distance / rated speed", scope: "ideal travel time", limitation: "Excludes acceleration, deceleration, leveling, stops and door time." },
  { id: "steady-state-power", value: "load imbalance × gravity × speed / efficiency", scope: "steady-state power estimate", limitation: "Excludes acceleration, friction, rope mass, sheave losses, duty cycle and safety factors." },
  { id: "counterweight-estimate", value: "car mass + rated load × balance factor", scope: "counterweight mass estimate", limitation: "Does not replace manufacturer-specific suspension and balance calculations." },
  { id: "shaft-clearance-envelope", value: "shaft dimensions − car dimensions", scope: "nominal envelope clearance", limitation: "Does not check rails, brackets, counterweight, buffers, doors or installation tolerances." },
] as const;

export type LiftDesignResult = {
  calculationModelVersion: "preliminary-1";
  assumptions: typeof LIFT_CALCULATION_ASSUMPTIONS;
  valid: boolean;
  errors: string[];
  warnings: string[];
  ratedLoadKg: number;
  carAreaM2: number;
  shaftAreaM2: number;
  widthClearanceMm: number;
  depthClearanceMm: number;
  averageFloorRiseMm: number;
  idealTravelSeconds: number;
  counterweightMassEstimateKg: number;
  steadyStatePowerEstimateKw: number;
};

export function liftDesignEngine(input: LiftDesignInput): LiftDesignResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const numeric = Object.entries(input).filter(([, value]) => typeof value === "number") as [string, number][];
  if (numeric.some(([, value]) => !Number.isFinite(value))) errors.push("All numeric parameters must be finite numbers.");
  if (input.floors < 2) errors.push("At least two floors are required.");
  if (input.travelMm <= 0) errors.push("Travel height must be greater than zero.");
  if (input.ratedPersons <= 0) errors.push("Rated passenger count must be greater than zero.");
  if (!Number.isInteger(input.ratedPersons)) errors.push("Rated passenger count must be a whole number of persons.");
  if ([input.carWidthMm, input.carDepthMm, input.shaftWidthMm, input.shaftDepthMm, input.doorWidthMm].some(value => value <= 0)) errors.push("Car, shaft and door dimensions must be greater than zero.");
  if (input.carHeightMm !== undefined && (!Number.isFinite(input.carHeightMm) || input.carHeightMm <= 0)) errors.push("Car clear height must be a finite value greater than zero.");
  const optionalDimensions = [input.doorHeightMm,input.doorThicknessMm,input.railOffsetMm,input.railWidthMm,input.railDepthMm,input.counterweightWidthMm,input.counterweightDepthMm,input.counterweightHeightMm,input.bufferWidthMm,input.bufferDepthMm,input.bufferHeightMm];
  if (optionalDimensions.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) errors.push("Optional component dimensions must be finite values greater than zero.");
  if (input.speedMs <= 0) errors.push("Rated speed must be greater than zero.");
  if (input.pitMm < 0 || input.overheadMm < 0 || input.carMassKg < 0) errors.push("Pit, overhead and car mass cannot be negative.");
  if (input.balanceFactor < 0 || input.balanceFactor > 1) errors.push("Balance factor must be between 0 and 1.");
  if (input.efficiency <= 0 || input.efficiency > 1) errors.push("Drive efficiency must be greater than 0 and at most 1.");

  const ratedLoadKg = input.ratedPersons * 75;
  const carAreaM2 = input.carWidthMm * input.carDepthMm / 1_000_000;
  const shaftAreaM2 = input.shaftWidthMm * input.shaftDepthMm / 1_000_000;
  const widthClearanceMm = input.shaftWidthMm - input.carWidthMm;
  const depthClearanceMm = input.shaftDepthMm - input.carDepthMm;
  const averageFloorRiseMm = input.travelMm / Math.max(1, input.floors - 1);
  const idealTravelSeconds = input.speedMs > 0 ? input.travelMm / 1000 / input.speedMs : 0;
  const counterweightMassEstimateKg = input.carMassKg + ratedLoadKg * input.balanceFactor;
  const steadyStatePowerEstimateKw = input.efficiency > 0 ? Math.abs(ratedLoadKg * (1 - input.balanceFactor) * 9.80665 * input.speedMs / input.efficiency) / 1000 : 0;

  if (widthClearanceMm <= 0 || depthClearanceMm <= 0) warnings.push("The entered car envelope does not fit inside the entered shaft envelope.");
  if (input.doorWidthMm >= input.carWidthMm) warnings.push("Door width is equal to or greater than car width; review the entrance geometry.");
  if (input.travelMm / 1000 / input.speedMs < 2) warnings.push("Ideal travel time is very short; acceleration, leveling and door times are not included.");
  if (input.system === "hospital" && input.ratedPersons < 13) warnings.push("Hospital bed-lift dimensions and load need a dedicated bed/stretcher layout review.");
  if (input.system === "home") warnings.push("Home-lift layout, travel, access, drive and rescue arrangements require a dedicated project review.");
  if (input.system === "car_lift") warnings.push("Vehicle platform dimensions, axle loads, vehicle envelope and loading geometry are not evaluated by this passenger-car model.");
  if (input.system === "industrial") warnings.push("Industrial lift duty, impact loads, goods handling and environmental conditions require application-specific calculations.");
  if (input.drive === "hydraulic" && input.speedMs > 1) warnings.push("Hydraulic drive speed selection needs specialist review for the selected duty and system architecture.");
  if (input.carMassKg === 0) warnings.push("Enter the measured or manufacturer-specified empty car mass before using the drive-load estimate.");
  warnings.push("The 75 kg/person value is a preliminary project assumption, not a code-approved capacity or car-area rule.");
  warnings.push("Power is a steady-state imbalance estimate only; acceleration, friction, sheave losses, rope mass, duty cycle and safety factors are excluded.");
  warnings.push("Shaft clearances are envelope differences only; guide rails, brackets, counterweight, buffers, doors and installation tolerances are not checked.");

  return { calculationModelVersion: "preliminary-1", assumptions: LIFT_CALCULATION_ASSUMPTIONS, valid: errors.length === 0, errors, warnings, ratedLoadKg, carAreaM2, shaftAreaM2, widthClearanceMm, depthClearanceMm, averageFloorRiseMm, idealTravelSeconds, counterweightMassEstimateKg, steadyStatePowerEstimateKw };
}