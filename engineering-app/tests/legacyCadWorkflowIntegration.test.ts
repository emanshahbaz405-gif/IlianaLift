/* global describe, expect, it */
import {
  createEngineeringProject,
  deriveEngineeringProject,
  updateElevatorParametersAndLegacyDesign,
  updateLegacyDesignProfile,
} from "../src/engineering/engineeringProjectModel";
import { buildDefaultSpecs } from "../src/engineering/elevatorCatalog";

describe("legacy lift designer and advanced CAD workflow integration", () => {
  it("pushes legacy dimensions into the central CAD project without dropping legacy-only fields", () => {
    const project = createEngineeringProject("elevator");
    const specs = { ...buildDefaultSpecs("passenger"), cabinWidthMm: 1250, cabinDepthMm: 1550, stops: 8, floorHeightMm: 3200, finish: "mirror", doorType: "center_open" };
    const updated = updateLegacyDesignProfile(project, "passenger", specs);
    const derived = deriveEngineeringProject(updated);
    expect(updated.parameters).toMatchObject({ system: "passenger", carWidthMm: 1250, carDepthMm: 1550, floors: 8, travelMm: 22400 });
    expect(updated.legacyDesign?.specs.finish).toBe("mirror");
    expect(updated.legacyDesign?.specs.doorType).toBe("center_open");
    expect(derived.calculation).toMatchObject({ carAreaM2: 1.9375, averageFloorRiseMm: 3200 });
    expect(derived.parts.find(part => part.id === "car-main")?.width).toBe(1250);
    expect(derived.drawings.plan).not.toBe(deriveEngineeringProject(project).drawings.plan);
  });

  it("pushes central CAD wizard edits back to the legacy profile while preserving legacy selections", () => {
    const project = createEngineeringProject("elevator");
    const legacy = updateLegacyDesignProfile(project, "passenger", { ...buildDefaultSpecs("passenger"), finish: "glass", doorType: "telescopic" });
    const updated = updateElevatorParametersAndLegacyDesign(legacy, { carWidthMm: 1300, carDepthMm: 1600, shaftWidthMm: 1950, floors: 7, travelMm: 18000, pitMm: 1600, overheadMm: 4400 });
    expect(updated.legacyDesign?.specs).toMatchObject({ cabinWidthMm: 1300, cabinDepthMm: 1600, stops: 7, floorHeightMm: 3000, shaftClearanceWidthMm: 650, pitDepthMm: 1600, overheadHeightMm: 4400, finish: "glass", doorType: "telescopic" });
    expect(updated.revision).toBe(legacy.revision + 1);
    const derived = deriveEngineeringProject(updated);
    expect(derived.sourceRevision).toBe(updated.revision);
    expect(derived.parts.find(part => part.id === "car-main")?.width).toBe(1300);
    expect(derived.parts.find(part => part.id === "shaft-main")?.width).toBe(1950);
    expect(derived.drawings.plan).not.toBe(deriveEngineeringProject(legacy).drawings.plan);
  });

  it("normalizes passenger capacity to 75 kg per person in both legacy and central models", () => {
    const project = createEngineeringProject("elevator");
    const specs = { ...buildDefaultSpecs("passenger"), persons: 8, loadKg: 630 };
    const updated = updateLegacyDesignProfile(project, "passenger", specs);
    expect(updated.legacyDesign?.specs.loadKg).toBe(600);
    expect(updated.parameters).toMatchObject({ ratedPersons: 8, ratedLoadKg: 600 });
    expect((deriveEngineeringProject(updated).calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(600);
  });

  it("preserves exact freight rated-load kilograms without rounding to passenger increments", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateLegacyDesignProfile(project, "freight", { ...buildDefaultSpecs("freight"), loadKg: 2750 });
    expect(updated.legacyDesign?.specs.loadKg).toBe(2750);
    expect(updated.parameters).toMatchObject({ system: "freight", ratedPersons: 37, ratedLoadKg: 2750 });
    expect((deriveEngineeringProject(updated).calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(2750);
  });

  it("rejects applying elevator wizard parameters to an escalator project", () => {
    expect(() => updateElevatorParametersAndLegacyDesign(createEngineeringProject("escalator"), { floors: 5 })).toThrow();
  });
});
