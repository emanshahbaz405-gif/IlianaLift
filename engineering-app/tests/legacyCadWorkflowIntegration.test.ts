/* global describe, expect, it */
import {
  createEngineeringProject,
  deriveEngineeringProject,
  updateElevatorParametersAndLegacyDesign,
  updateLegacyDesignProfile,
  parseEngineeringProjectModel,
  serializeEngineeringProject,
} from "../src/engineering/engineeringProjectModel";
import { buildDefaultSpecs } from "../src/engineering/elevatorCatalog";

describe("legacy lift data migration into the canonical engineering model", () => {
  it("maps legacy dimensions, finish and door selection into central parameters without keeping a duplicate profile", () => {
    const project = createEngineeringProject("elevator");
    const specs = { ...buildDefaultSpecs("passenger"), cabinWidthMm: 1250, cabinDepthMm: 1550, stops: 8, floorHeightMm: 3200, finish: "mirror", doorType: "center_open" };
    const updated = updateLegacyDesignProfile(project, "passenger", specs);
    const derived = deriveEngineeringProject(updated);
    expect(updated.parameters).toMatchObject({ system: "passenger", carWidthMm: 1250, carDepthMm: 1550, floors: 8, travelMm: 22400, cabinFinish: "mirror", doorOpening: "center" });
    expect(updated.legacyDesign).toBeUndefined();
    expect(derived.calculation).toMatchObject({ carAreaM2: 1.9375, averageFloorRiseMm: 3200 });
    expect(derived.parts.find(part => part.id === "car-main")?.width).toBe(1250);
    expect(derived.parts.find(part => part.id === "car-main")?.material).toContain("cabin-mirror");
    expect(derived.drawings.plan).not.toBe(deriveEngineeringProject(project).drawings.plan);
  });

  it("applies central wizard edits without recreating a legacy specification store", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateElevatorParametersAndLegacyDesign(project, { carWidthMm: 1300, carDepthMm: 1600, shaftWidthMm: 1950, floors: 7, travelMm: 18000, pitMm: 1600, overheadMm: 4400 });
    expect(updated.legacyDesign).toBeUndefined();
    expect(updated.revision).toBe(project.revision + 1);
    const derived = deriveEngineeringProject(updated);
    expect(derived.sourceRevision).toBe(updated.revision);
    expect(derived.parts.find(part => part.id === "car-main")?.width).toBe(1300);
    expect(derived.parts.find(part => part.id === "shaft-main")?.width).toBe(1950);
    expect(derived.drawings.plan).not.toBe(deriveEngineeringProject(project).drawings.plan);
  });

  it("migrates category-specific cabin height and MR arrangement into central CAD parameters", () => {
    const specs = { ...buildDefaultSpecs("freight"), cabinHeightMm: 2550, arrangement: "machine_room" };
    const updated = updateLegacyDesignProfile(createEngineeringProject("elevator"), "freight", specs);
    expect(updated.parameters).toMatchObject({ system: "freight", carHeightMm: 2550, machineRoomArrangement: "mr", tractionMachineType: "geared" });
    expect(deriveEngineeringProject(updated).parts.find(part => part.id === "car-main")?.height).toBe(2550);
    expect(deriveEngineeringProject(updated).parts.find(part => part.id === "traction-machine-main")?.name).toContain("geared");
  });

  it("normalizes passenger capacity to 75 kg per person during legacy data migration", () => {
    const specs = { ...buildDefaultSpecs("passenger"), persons: 8, loadKg: 630 };
    const updated = updateLegacyDesignProfile(createEngineeringProject("elevator"), "passenger", specs);
    expect(updated.parameters).toMatchObject({ ratedPersons: 8, ratedLoadKg: 600 });
    expect((deriveEngineeringProject(updated).calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(600);
  });

  it("preserves exact freight rated-load kilograms without rounding to passenger increments", () => {
    const updated = updateLegacyDesignProfile(createEngineeringProject("elevator"), "freight", { ...buildDefaultSpecs("freight"), loadKg: 2750 });
    expect(updated.parameters).toMatchObject({ system: "freight", ratedPersons: 37, ratedLoadKg: 2750 });
    expect((deriveEngineeringProject(updated).calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(2750);
  });

  it("migrates a serialized legacy project once and removes the duplicated legacy profile", () => {
    const base = createEngineeringProject("elevator");
    const legacy = { ...base, legacyDesign: { category: "passenger" as const, specs: { ...buildDefaultSpecs("passenger"), cabinWidthMm: 1275, finish: "glass", doorType: "telescopic" } } };
    const parsed = parseEngineeringProjectModel(JSON.parse(JSON.stringify(legacy)));
    expect(parsed.parameters).toMatchObject({ carWidthMm: 1275, cabinFinish: "glass", doorOpening: "telescopic" });
    expect(parsed.legacyDesign).toBeUndefined();
    expect(JSON.parse(serializeEngineeringProject(parsed)).legacyDesign).toBeUndefined();
  });

  it("rejects applying elevator wizard parameters to an escalator project", () => {
    expect(() => updateElevatorParametersAndLegacyDesign(createEngineeringProject("escalator"), { floors: 5 })).toThrow();
  });
});
