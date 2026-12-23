/* global describe, expect, it */
import {
  createEngineeringProject,
  deriveEngineeringProject,
  getProjectParameterIssues,
  updateEngineeringParameterDefinitions,
  updateLegacyDesignProfile,
  type EngineeringPart,
} from "../src/engineering/engineeringProjectModel";
import { buildDefaultSpecs } from "../src/engineering/elevatorCatalog";
import { calculateAdvancedEngineering } from "../src/engineering/engineeringAnalysis";

describe("central engineering parameter propagation", () => {

  it("invalidates active OCCT feature outputs when parametric definitions change", () => {
    const project = createEngineeringProject("elevator");
    const outputPart: EngineeringPart = {
      id: "parametric-feature-output", kind: "extrusion", name: "Parametric feature output",
      x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
      material: "test", editable: true, geometryStatus: "current",
      occtMesh: {
        positions: [0,0,0, 10,0,0, 0,10,0],
        normals: [0,0,1, 0,0,1, 0,0,1],
        indices: [0,1,2], brep: "current-brep", volumeMm3: 1,
      },
      geometryProvenance: {
        featureId: "parametric-feature", sourceProjectRevision: project.revision,
        committedProjectRevision: project.revision, sourceSketchRevisions: {},
      },
    };
    project.additionalParts = [outputPart];
    project.featureHistory = [{
      id: "parametric-feature", operation: "extrusion", label: "Parametric extrusion",
      outputPartId: outputPart.id, inputPartIds: [],
      parameters: { partSnapshot: outputPart, operationParameters: {} },
      createdAt: "2026-12-23T00:00:00.000Z", status: "active",
    }];

    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "shaft-width", name: "shaftWidth", expression: "2100 mm", dimension: "length", targetParameter: "shaftWidthMm" },
    ]);

    expect(updated.additionalParts[0]).toMatchObject({ geometryStatus: "stale" });
    expect(updated.additionalParts[0].occtMesh).toBeUndefined();
    expect(updated.additionalParts[0].geometryProvenance).toBeUndefined();
    const snapshot = updated.featureHistory?.[0].parameters?.partSnapshot as EngineeringPart;
    expect(snapshot).toMatchObject({ geometryStatus: "stale" });
    expect(snapshot.occtMesh).toBeUndefined();
    expect(snapshot.geometryProvenance).toBeUndefined();
  });

  it("propagates elevator expressions into geometry, rated load, analysis and drawings", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "shaft-width", name: "shaftWidth", expression: "2000 mm", dimension: "length", targetParameter: "shaftWidthMm" },
      { id: "car-height", name: "carHeight", expression: "2500 mm", dimension: "length", targetParameter: "carHeightMm" },
      { id: "door-height", name: "doorHeight", expression: "2050 mm", dimension: "length", targetParameter: "doorHeightMm" },
      { id: "door-thickness", name: "doorThickness", expression: "45 mm", dimension: "length", targetParameter: "doorThicknessMm" },
      { id: "rail-width", name: "railWidth", expression: "80 mm", dimension: "length", targetParameter: "railWidthMm" },
      { id: "counterweight-width", name: "counterweightWidth", expression: "160 mm", dimension: "length", targetParameter: "counterweightWidthMm" },
      { id: "buffer-height", name: "bufferHeight", expression: "350 mm", dimension: "length", targetParameter: "bufferHeightMm" },
      { id: "rated-persons", name: "ratedPersons", expression: "10", dimension: "scalar", targetParameter: "ratedPersons" },
    ]);
    const derived = deriveEngineeringProject(updated);
    const analysis = calculateAdvancedEngineering(updated);

    expect(derived.sourceRevision).toBe(updated.revision);
    expect(derived.parameterIssues).toHaveLength(0);
    expect(derived.parts.find(part => part.id === "shaft-main")?.width).toBe(2000);
    expect(derived.parts.find(part => part.id === "car-main")?.height).toBe(2500);
    expect(derived.parts.find(part => part.id === "door-main")?.height).toBe(2050);
    expect(derived.parts.find(part => part.id === "door-main")?.depth).toBe(45);
    expect(derived.parts.find(part => part.id === "rail-left")?.width).toBe(80);
    expect(derived.parts.find(part => part.id === "counterweight-main")?.width).toBe(160);
    expect(derived.parts.find(part => part.id === "buffer-car")?.height).toBe(350);
    expect((derived.calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(750);
    expect(analysis.sourceRevision).toBe(updated.revision);
    expect(analysis.metrics.find(item => item.label === "بار نامی")?.value).toBe(750);
    expect(derived.drawings.plan).not.toBe(deriveEngineeringProject(project).drawings.plan);
  });

  it("propagates escalator expressions to its calculation, component envelopes and drawings", () => {
    const project = createEngineeringProject("escalator");
    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "rise", name: "rise", expression: "6000 mm", dimension: "length", targetParameter: "riseMm" },
      { id: "width", name: "stepWidth", expression: "800 mm", dimension: "length", targetParameter: "stepWidthMm" },
    ]);
    const derived = deriveEngineeringProject(updated);
    const report = derived.calculation as { horizontalProjectionMm: number };

    expect(derived.parameterIssues).toHaveLength(0);
    expect(derived.parts.find(part => part.id === "truss-main")?.height).toBe(6000);
    expect(derived.parts.find(part => part.id === "truss-main")?.depth).toBe(800);
    expect(derived.parts.find(part => part.id === "truss-main")?.width).toBe(report.horizontalProjectionMm);
    expect(derived.drawings.elevation).not.toBe(deriveEngineeringProject(project).drawings.elevation);
  });

  it("does not apply fractional passenger counts to the 75 kg rated-load calculation", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "fractional-persons", name: "fractionalPersons", expression: "10.5", dimension: "scalar", targetParameter: "ratedPersons" },
    ]);
    const derived = deriveEngineeringProject(updated);
    expect(derived.parameterIssues.some(issue => issue.code === "invalid-value")).toBe(true);
    expect((derived.calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(600);
  });

  it("applies explicit ratedLoadKg expressions for freight without passenger rounding", () => {
    const base = updateLegacyDesignProfile(createEngineeringProject("elevator"), "freight", { ...buildDefaultSpecs("freight"), loadKg: 2750 });
    const updated = updateEngineeringParameterDefinitions(base, [
      { id: "freight-load", name: "freightLoad", expression: "3000 kg", dimension: "mass", targetParameter: "ratedLoadKg" },
    ]);
    expect(deriveEngineeringProject(updated).parameterIssues).toHaveLength(0);
    expect((deriveEngineeringProject(updated).calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(3000);
  });

  it("rejects a separate ratedLoadKg expression for passenger systems and keeps persons × 75 kg", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "passenger-load", name: "passengerLoad", expression: "900 kg", dimension: "mass", targetParameter: "ratedLoadKg" },
    ]);
    expect(getProjectParameterIssues(updated).some(issue => issue.parameter === "passengerLoad" && issue.code === "invalid-value")).toBe(true);
    expect((deriveEngineeringProject(updated).calculation as { ratedLoadKg: number }).ratedLoadKg).toBe(600);
  });

  it("reports invalid target dimensions instead of silently treating them as applied", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "bad-shaft", name: "badShaft", expression: "1800 kg", dimension: "mass", targetParameter: "shaftWidthMm" },
    ]);
    const issues = getProjectParameterIssues(updated);
    const derived = deriveEngineeringProject(updated);

    expect(issues.some(issue => issue.parameter === "badShaft" && issue.code === "dimension")).toBe(true);
    expect(derived.parameterIssues.some(issue => issue.parameter === "badShaft")).toBe(true);
    expect(derived.parts.find(part => part.id === "shaft-main")?.width).toBe(1800);
  });
});
