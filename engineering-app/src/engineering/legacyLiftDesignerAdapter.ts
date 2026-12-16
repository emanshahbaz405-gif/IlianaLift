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
  return {
    system: category,
    drive: specs.driveType === "hydraulic" ? "hydraulic" : "traction",
    floors,
    travelMm: Math.max(0, (floors - 1) * value("floorHeightMm", 3000)),
    ratedPersons: value("persons", Math.max(1, Math.ceil(loadKg / 75))),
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
