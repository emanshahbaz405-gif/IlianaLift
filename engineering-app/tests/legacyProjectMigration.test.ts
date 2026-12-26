import { describe, expect, it } from "vitest";
import { legacyProjectToEngineeringModel } from "../src/engineering/legacyProjectMigration";
import { engineeringModelToLegacyDesignerSpecs } from "../src/engineering/legacyDesignerWorkspaceAdapter";
import type { ElevatorProject } from "../src/lib/projects";
import { createProjectDocument } from "../src/lib/projectDocument";

function legacyProject(category: ElevatorProject["category"], specs: ElevatorProject["specs"]): ElevatorProject {
  return {
    id: "legacy-project-42",
    name: "Legacy lift project",
    category,
    specs,
    schemaVersion: 1,
    revision: 7,
    document: createProjectDocument(category, specs),
    user_id: "user-1",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-02T00:00:00.000Z",
  };
}

describe("legacy project migration and designer parity", () => {
  it("maps elevator parameters and preserves the exact legacy specification and source revision", () => {
    const specs = {
      persons: 6, loadKg: 450, stops: 8, cabinWidthMm: 1200, cabinDepthMm: 1500,
      cabinHeightMm: 2200, doorWidthMm: 900, pitDepthMm: 1500, overheadHeightMm: 4300,
      speedMps: 1.6, driveType: "gearless", arrangement: "mrl",
    };
    const migrated = legacyProjectToEngineeringModel(legacyProject("passenger", specs));
    expect(migrated.equipmentType).toBe("elevator");
    expect(migrated.parameters).toMatchObject({
      system: "passenger", ratedPersons: 6, ratedLoadKg: 450, floors: 8,
      carWidthMm: 1200, carDepthMm: 1500, doorWidthMm: 900, pitMm: 1500,
      overheadMm: 4300, speedMs: 1.6, drive: "traction", machineRoomArrangement: "mrl",
    });
    expect(migrated.legacySourceProjectId).toBe("legacy-project-42");
    expect(migrated.legacySourceRevision).toBe(7);
    expect(migrated.legacyDesign).toEqual({ category: "passenger", specs });
  });

  it("does not mutate the source project while creating its central representation", () => {
    const source = legacyProject("freight", { loadKg: 2500, stops: 4, cabinWidthMm: 1800 });
    const before = JSON.parse(JSON.stringify(source));
    legacyProjectToEngineeringModel(source);
    expect(source).toEqual(before);
  });

  it("maps escalator inputs while retaining all original legacy fields", () => {
    const specs = { riseMm: 6200, angleDeg: 35, stepWidthMm: 1000, speedMps: 0.5, stops: 2, customCatalogNote: "ref-only" };
    const migrated = legacyProjectToEngineeringModel(legacyProject("escalator", specs));
    expect(migrated.equipmentType).toBe("escalator");
    expect(migrated.parameters).toMatchObject({ riseMm: 6200, inclinationDeg: 35, stepWidthMm: 1000, speedMs: 0.5 });
    expect(migrated.legacyDesign).toEqual({ category: "escalator", specs });
    expect(migrated.legacySourceProjectId).toBe("legacy-project-42");
    const roundTrip = engineeringModelToLegacyDesignerSpecs(migrated);
    expect(roundTrip.category).toBe("escalator");
    expect(roundTrip.specs).toMatchObject({ riseMm: 6200, angleDeg: 35, stepWidthMm: 1000, speedMps: 0.5, customCatalogNote: "ref-only" });
  });

  it("rebuilds the old reporting inputs from current central parameters without dropping unmapped source fields", () => {
    const specs = { persons: 6, loadKg: 450, stops: 8, cabinWidthMm: 1200, cabinDepthMm: 1500, ropeCount: 6, customManufacturerNote: "catalog-reference" };
    const migrated = legacyProjectToEngineeringModel(legacyProject("passenger", specs));
    const edited = {
      ...migrated,
      parameters: { ...migrated.parameters, floors: 5, travelMm: 12000, carWidthMm: 1300, speedMs: 1.2 },
    };
    const roundTrip = engineeringModelToLegacyDesignerSpecs(edited);
    expect(roundTrip.category).toBe("passenger");
    expect(roundTrip.specs).toMatchObject({
      stops: 5, floorHeightMm: 3000, cabinWidthMm: 1300, speedMps: 1.2,
      ropeCount: 6, customManufacturerNote: "catalog-reference",
    });
  });

  it("follows a category change in the central model instead of keeping the legacy source category", () => {
    const migrated = legacyProjectToEngineeringModel(legacyProject("passenger", { persons: 6, stops: 5, cabinWidthMm: 1200 }));
    const edited = {
      ...migrated,
      parameters: { ...migrated.parameters, system: "freight", drive: "hydraulic", ratedLoadKg: 1800 },
    };
    const roundTrip = engineeringModelToLegacyDesignerSpecs(edited);
    expect(roundTrip.category).toBe("freight");
    expect(roundTrip.specs).toMatchObject({ loadKg: 1800, driveType: "hydraulic" });
  });
});
