import { buildDefaultSpecs, type ElevatorCategory, type Specs } from "./elevatorCatalog";
import type { EngineeringProjectModel } from "./engineeringProjectModel";

/**
 * Rebuilds the legacy report/quotation view from the canonical engineering parameters.
 * Unknown legacy fields remain intact; mapped fields always follow the current central model.
 */
export function engineeringModelToLegacyDesignerSpecs(project: EngineeringProjectModel): { category: ElevatorCategory; specs: Specs } {
  const parameters = project.parameters as unknown as Record<string, unknown>;
  const system = String(parameters.system || "passenger");
  const systemCategory = ["passenger", "freight", "hospital", "home", "car_lift", "industrial"].includes(system)
    ? system as ElevatorCategory
    : undefined;
  const category: ElevatorCategory = project.equipmentType === "escalator"
    ? "escalator"
    : systemCategory || (project.legacyDesign?.category && project.legacyDesign.category !== "escalator" ? project.legacyDesign.category : "passenger");
  const specs: Specs = {
    ...buildDefaultSpecs(category),
    ...(project.legacyDesign?.specs || {}),
  };
  const number = (key: string, fallback: number) => {
    const value = Number(parameters[key]);
    return Number.isFinite(value) ? value : fallback;
  };

  if (project.equipmentType === "escalator") {
    return {
      category: "escalator",
      specs: {
        ...specs,
        riseMm: number("riseMm", Number(specs.riseMm) || 4000),
        angleDeg: number("inclinationDeg", Number(specs.angleDeg) || 30),
        stepWidthMm: number("stepWidthMm", Number(specs.stepWidthMm) || 800),
        speedMps: number("speedMs", Number(specs.speedMps) || 0.5),
      },
    };
  }

  const floors = Math.max(2, number("floors", Number(specs.stops) || 2));
  const carWidth = number("carWidthMm", Number(specs.cabinWidthMm) || 1100);
  const carDepth = number("carDepthMm", Number(specs.cabinDepthMm) || 1400);
  const doorOpening = String(parameters.doorOpening || "side");
  const drive = String(parameters.drive || "traction");
  return {
    category,
    specs: {
      ...specs,
      persons: number("ratedPersons", Number(specs.persons) || 8),
      loadKg: number("ratedLoadKg", Number(specs.loadKg) || 600),
      stops: floors,
      floorHeightMm: Math.max(1, number("travelMm", (floors - 1) * (Number(specs.floorHeightMm) || 3000)) / (floors - 1)),
      speedMps: number("speedMs", Number(specs.speedMps) || 1),
      cabinWidthMm: carWidth,
      cabinDepthMm: carDepth,
      ...(parameters.carHeightMm !== undefined ? { cabinHeightMm: number("carHeightMm", Number(specs.cabinHeightMm) || 2200) } : {}),
      platformWidthMm: category === "car_lift" ? carWidth : Number(specs.platformWidthMm) || carWidth,
      platformLengthMm: category === "car_lift" ? carDepth : Number(specs.platformLengthMm) || carDepth,
      doorWidthMm: number("doorWidthMm", Number(specs.doorWidthMm) || 800),
      doorType: doorOpening === "center" ? "center_open" : doorOpening === "telescopic" ? "telescopic" : "side_open",
      driveType: drive === "hydraulic" ? "hydraulic" : parameters.tractionMachineType === "geared" ? "geared" : "gearless",
      arrangement: parameters.machineRoomArrangement === "mr" ? "machine_room" : "mrl",
      finish: String(parameters.cabinFinish || specs.finish || "stainless"),
      pitDepthMm: number("pitMm", Number(specs.pitDepthMm) || 1400),
      overheadHeightMm: number("overheadMm", Number(specs.overheadHeightMm) || 3600),
      carMassKg: number("carMassKg", Number(specs.carMassKg) || 900),
      balanceRatio: number("balanceFactor", Number(specs.balanceRatio) || 0.45),
      efficiencyPercent: number("efficiency", Number(specs.efficiencyPercent) / 100 || 0.8) * 100,
      shaftClearanceWidthMm: Math.max(0, number("shaftWidthMm", carWidth + 350) - carWidth),
      shaftClearanceDepthMm: Math.max(0, number("shaftDepthMm", carDepth + 950) - carDepth),
    },
  };
}
