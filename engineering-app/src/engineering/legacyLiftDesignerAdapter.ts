import type { ElevatorCategory, Specs } from "./elevatorCatalog";
import type { LiftDesignInput } from "./liftDesignEngine";

export function legacySpecsToLiftParameters(
  category: Exclude<ElevatorCategory, "escalator">,
  specs: Specs,
): Partial<LiftDesignInput> {
  const value = (key: string, fallback: number) => {
    const parsed = Number(specs[key]);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const carWidthMm = value(category === "car_lift" ? "platformWidthMm" : "cabinWidthMm", 1100);
  const carDepthMm = value(category === "car_lift" ? "platformLengthMm" : "cabinDepthMm", 1400);
  const floors = value("stops", 2);
  const loadKg = value("loadKg", 600);
  const ratedPersons = value("persons", Math.max(1, Math.ceil(loadKg / 75)));
  const personRatedCategory = category === "passenger" || category === "home";
  const ratedLoadKg = personRatedCategory ? ratedPersons * 75 : loadKg;
  return {
    system: category,
    drive: specs.driveType === "hydraulic" ? "hydraulic" : "traction",
    doorOpening: specs.doorType === "center_open" ? "center" : specs.doorType === "telescopic" ? "telescopic" : "side",
    cabinFinish: ["stainless", "painted", "mirror", "glass"].includes(String(specs.finish)) ? specs.finish as LiftDesignInput["cabinFinish"] : "stainless",
    floors,
    travelMm: Math.max(0, (floors - 1) * value("floorHeightMm", 3000)),
    ratedPersons,
    ratedLoadKg,
    carWidthMm,
    carDepthMm,
    shaftWidthMm: carWidthMm + value("shaftClearanceWidthMm", 350),
    shaftDepthMm: carDepthMm + value("shaftClearanceDepthMm", 950),
    doorWidthMm: value("doorWidthMm", Math.min(800, Math.max(300, carWidthMm - 100))),
    pitMm: value("pitDepthMm", 1400),
    overheadMm: value("overheadHeightMm", 3600),
    speedMs: value("speedMps", 1),
    carMassKg: value("carMassKg", 900),
    balanceFactor: value("balanceRatio", 0.45),
    efficiency: value("efficiencyPercent", 80) / 100,
  };
}


/**
 * Synchronize shared elevator dimensions back into the legacy designer profile.
 * Category-specific fields and manufacturer selections are intentionally preserved.
 * Passenger/home capacity is synchronized as persons × 75 kg. Freight, hospital,
 * vehicle and industrial capacity remains an explicit kg value.
 */
export function liftParametersToLegacySpecs(
  category: Exclude<ElevatorCategory, "escalator">,
  parameters: LiftDesignInput,
  currentSpecs: Specs,
): Specs {
  const next: Specs = { ...currentSpecs };
  const setExisting = (key: string, value: number | string) => {
    if (Object.prototype.hasOwnProperty.call(currentSpecs, key)) next[key] = value;
  };
  const floorHeight = parameters.floors > 1
    ? parameters.travelMm / (parameters.floors - 1)
    : parameters.travelMm;

  setExisting("stops", parameters.floors);
  setExisting("floorHeightMm", floorHeight);
  setExisting("speedMps", parameters.speedMs);
  if (category === "car_lift") {
    setExisting("platformWidthMm", parameters.carWidthMm);
    setExisting("platformLengthMm", parameters.carDepthMm);
  } else {
    setExisting("cabinWidthMm", parameters.carWidthMm);
    setExisting("cabinDepthMm", parameters.carDepthMm);
  }
  setExisting("shaftClearanceWidthMm", parameters.shaftWidthMm - parameters.carWidthMm);
  setExisting("shaftClearanceDepthMm", parameters.shaftDepthMm - parameters.carDepthMm);
  setExisting("doorWidthMm", parameters.doorWidthMm);
  setExisting("pitDepthMm", parameters.pitMm);
  setExisting("overheadHeightMm", parameters.overheadMm);
  setExisting("carMassKg", parameters.carMassKg);
  setExisting("balanceRatio", parameters.balanceFactor);
  setExisting("efficiencyPercent", parameters.efficiency * 100);
  if (parameters.drive === "hydraulic") setExisting("driveType", "hydraulic");
  else if (currentSpecs.driveType === "hydraulic") setExisting("driveType", "gearless");
  if (Object.prototype.hasOwnProperty.call(currentSpecs, "persons")) next.persons = parameters.ratedPersons;
  if (category === "passenger" || category === "home") setExisting("loadKg", parameters.ratedPersons * 75);
  else if (parameters.ratedLoadKg !== undefined) setExisting("loadKg", parameters.ratedLoadKg);
  return next;
}
