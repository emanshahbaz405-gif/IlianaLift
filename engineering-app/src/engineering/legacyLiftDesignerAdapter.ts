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
  const carHeightMm = specs.cabinHeightMm !== undefined ? value("cabinHeightMm", 2200) : undefined;
  const floors = value("stops", 2);
  const machineRoomArrangement = specs.arrangement === "machine_room" ? "mr" as const : specs.arrangement === "mrl" ? "mrl" as const : undefined;
  const loadKg = value("loadKg", 600);
  const ratedPersons = value("persons", Math.max(1, Math.ceil(loadKg / 75)));
  const personRatedCategory = category === "passenger" || category === "home";
  const ratedLoadKg = personRatedCategory ? ratedPersons * 75 : loadKg;
  return {
    system: category,
    drive: specs.driveType === "hydraulic" ? "hydraulic" : "traction",
    tractionMachineType: specs.driveType === "geared" ? "geared" : "gearless",
    doorOpening: specs.doorType === "center_open" ? "center" : specs.doorType === "telescopic" ? "telescopic" : "side",
    cabinFinish: ["stainless", "painted", "mirror", "glass"].includes(String(specs.finish)) ? specs.finish as LiftDesignInput["cabinFinish"] : "stainless",
    floors,
    travelMm: Math.max(0, (floors - 1) * value("floorHeightMm", 3000)),
    ratedPersons,
    ratedLoadKg,
    carWidthMm,
    carDepthMm,
    ...(carHeightMm !== undefined ? { carHeightMm } : {}),
    ...(machineRoomArrangement ? { machineRoomArrangement } : {}),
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
