/* global describe, expect, it */
import {
  createEngineeringProject,
  deriveEngineeringProject,
  DEFAULT_ELEVATOR_PARAMETERS,
  getProjectParameterIssues,
  updateEngineeringParameterDefinitions,
  updateEngineeringMechanism,
  updateEngineeringEquipmentGroup,
  auditEngineeringEquipmentGroup,
  updateLegacyDesignProfile,
  type EngineeringPart,
} from "../src/engineering/engineeringProjectModel";
import { buildDefaultSpecs } from "../src/engineering/elevatorCatalog";
import { calculateAdvancedEngineering } from "../src/engineering/engineeringAnalysis";
import { buildCabinInteriorParts } from "../src/engineering/doorMechanismGeometry";

describe("central engineering parameter propagation", () => {
  it("keeps cabin wall and mirror envelopes non-negative for undersized input geometry", () => {
    const parts = buildCabinInteriorParts(
      { id: "tiny-car", x: 0, y: 0, z: 0, width: 50, depth: 50, height: 2000 },
      {
        doorThicknessMm: 35,
        entranceSides: [],
        cabinMirrorSide: "full",
        cabinLighting: "standard",
      } as unknown as import("../src/engineering/liftDesignEngine").LiftDesignInput,
    );
    expect(parts.length).toBeGreaterThan(0);
    expect(parts.every(part => [part.width, part.depth, part.height].every(value => Number.isFinite(value) && value > 0))).toBe(true);
  });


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
    expect(deriveEngineeringProject(updated).parts.some(part => part.id === outputPart.id)).toBe(false);
  });


  it("rebuilds central door assemblies from changed opening parameters without retaining prior leaf geometry", () => {
    const project = createEngineeringProject("elevator", "Door propagation", {
      ...DEFAULT_ELEVATOR_PARAMETERS, doorOpening: "center",
      yaranCabinDoorModelId: "yaran-cabin-h1-1-m2p",
    });
    const first = deriveEngineeringProject(project);
    const firstLeaf = first.parts.find(part => part.id === "door-main--leaf-1");
    expect(firstLeaf).toBeDefined();
    expect(first.mechanismGeometry?.sourceRevision).toBe(project.revision);
    expect(first.mechanismGeometry?.doorAssemblies.some(item => item.assemblyId === "door-main" && item.partIds.includes("door-main--leaf-1"))).toBe(true);

    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "door-width-change", name: "doorWidth", expression: "1000 mm", dimension: "length", targetParameter: "doorWidthMm" },
      { id: "door-height-change", name: "doorHeight", expression: "2200 mm", dimension: "length", targetParameter: "doorHeightMm" },
    ]);
    const rebuilt = deriveEngineeringProject(updated);
    const rebuiltLeaf = rebuilt.parts.find(part => part.id === "door-main--leaf-1");
    expect(rebuilt.sourceRevision).toBe(updated.revision);
    expect(rebuiltLeaf?.width).not.toBe(firstLeaf?.width);
    expect(rebuiltLeaf?.height).toBe(2200);
    expect(rebuilt.mechanismGeometry?.sourceRevision).toBe(updated.revision);
  });

  it("derives Hydronic jack envelopes and unresolved port evidence from central hydraulic parameters", () => {
    const project = createEngineeringProject("elevator", "Hydraulic central geometry", {
      ...DEFAULT_ELEVATOR_PARAMETERS, drive: "hydraulic",
      hydraulicCylinderConstruction: "plunger", hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5",
      hydraulicJackType: "direct-acting", hydraulicCylinderStrokeMm: 10000,
      hydraulicRopingRatio: 1, hydraulicCylinderPlacement: "center",
    });
    const first = deriveEngineeringProject(project);
    expect(first.mechanismGeometry?.hydraulicJack?.geometryStatus).toBe("drawing-reconstructed-partial");
    expect(first.mechanismGeometry?.hydraulicJack?.ports[0].status).toBe("unresolved-manufacturer-detail");
    const cylinder = first.parts.find(part => part.id === "hydraulic-mini80x5-cylinder-shell");
    expect(cylinder?.height).toBeGreaterThan(10000);

    const updated = updateEngineeringParameterDefinitions(project, [
      { id: "hydraulic-stroke-change", name: "jackStroke", expression: "12000 mm", dimension: "length", targetParameter: "hydraulicCylinderStrokeMm" },
    ]);
    const rebuilt = deriveEngineeringProject(updated);
    expect(rebuilt.sourceRevision).toBe(updated.revision);
    expect(rebuilt.mechanismGeometry?.hydraulicJack?.strokeMm).toBe(12000);
    expect(rebuilt.parts.find(part => part.id === cylinder?.id)?.height).toBeGreaterThan(cylinder?.height ?? 0);
    expect(rebuilt.mechanismGeometry?.hydraulicJack?.ports[0].position).toBeNull();
  });

  it("keeps escalator chain pitch geometry and manufacturer evidence synchronized to the central mechanism revision", () => {
    const project = createEngineeringProject("escalator", "Central chain geometry");
    const definition = {
      kind: "escalator-chain" as const,
      closedPath: [
        { x: 0, y: 0, z: 0 }, { x: 900, y: 0, z: 0 },
        { x: 900, y: 0, z: 468 }, { x: 0, y: 0, z: 468 },
        { x: 0, y: 0, z: 0 },
      ],
      chainPitchMm: 68.4, sprocketToothCount: 12,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: 900, y: 0, z: 468 },
      chainSpacingMm: 200, rollerAxleOffsetMm: 200,
      manufacturerProfileId: "donghua-c-13t-14-29", rollerDiameterMm: 32,
    };
    const firstProject = updateEngineeringMechanism(project, definition, 0);
    const first = deriveEngineeringProject(firstProject);
    const movedProject = updateEngineeringMechanism(firstProject, definition, 100);
    const moved = deriveEngineeringProject(movedProject);
    expect(first.mechanismGeometry?.escalatorChain?.manufacturerProfile?.pitchMm).toBe(68.4);
    expect(first.mechanismGeometry?.escalatorChain?.pose.linkCount).toBe(40);
    expect(first.mechanismGeometry?.escalatorChain?.sprocketToothProfileStatus).toBe("not-published-in-sourced-chain-datasheet");
    const pinEnvelopes = first.parts.filter(part => part.kind === "chain-pin-envelope");
    expect(pinEnvelopes).toHaveLength(80);
    expect(pinEnvelopes.every(part => part.width === 14.29 && part.depth === 45 && part.cadGeometry?.kind === "revolve")).toBe(true);
    expect(first.drawings.chainReference).toContain("d3=23.5 mm");
    expect(first.drawings.chainLoop).toContain("NOT FOR MANUFACTURE");
    expect(moved.mechanismGeometry?.sourceRevision).toBe(movedProject.revision);
    expect(moved.mechanismGeometry?.escalatorChain?.pose.linkPositions[0]).not.toEqual(first.mechanismGeometry?.escalatorChain?.pose.linkPositions[0]);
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


  it("audits group shaft spacing, inter-instance equipment collisions and missing service access", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateEngineeringEquipmentGroup(project, { count: 2, clearSpacingMm: 300, axis: "x" });
    const derived = deriveEngineeringProject(updated);
    expect(derived.equipmentGroupAudit?.instanceCount).toBe(2);
    expect(derived.equipmentGroupAudit?.minimumMeasuredShaftGapMm).toBe(300);
    expect(derived.equipmentGroupAudit?.minimumMeasuredCabinGapMm).toBe(1000);
    expect(derived.equipmentGroupAudit?.minimumMeasuredEquipmentClearanceMm).not.toBeNull();
    expect(derived.equipmentGroupAudit?.status).toBe("review-required");
    expect(derived.equipmentGroupAudit?.maintenanceAccessConfiguredInstances).toBe(0);
    const secondCar = derived.parts.find(part => part.id === "car-main--group-2")!;
    const collided = derived.parts.map(part => part.id === secondCar.id ? { ...part, x: derived.parts.find(item => item.id === "car-main")!.x } : part);
    const collisionAudit = auditEngineeringEquipmentGroup(collided, { count: 2, clearSpacingMm: 300, axis: "x" }, updated.parameters as import("../src/engineering/liftDesignEngine").LiftDesignInput);
    expect(collisionAudit.status).toBe("blocked");
    expect(collisionAudit.interferencePairs.length).toBeGreaterThan(0);
  });

  it("derives multiple elevator instances from one central project without storing duplicate parts", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateEngineeringEquipmentGroup(project, { count: 3, clearSpacingMm: 300, axis: "x" });
    const derived = deriveEngineeringProject(updated);
    const baseShaft = derived.parts.find(part => part.id === "shaft-main")!;
    const secondShaft = derived.parts.find(part => part.id === "shaft-main--group-2")!;
    const thirdCar = derived.parts.find(part => part.id === "car-main--group-3")!;
    expect(updated.additionalParts).toHaveLength(0);
    expect(updated.equipmentGroup).toEqual({ count: 3, clearSpacingMm: 300, axis: "x" });
    expect(secondShaft.x).toBe(baseShaft.width + 300);
    expect(thirdCar.x).toBe(baseShaft.width * 2 + 600 + derived.parts.find(part => part.id === "car-main")!.x);
    expect(derived.parts.filter(part => part.groupId === "elevator-group" && part.groupIndex === 2)).toHaveLength(derived.parts.filter(part => !part.groupId).length);
    expect(derived.bounds.width).toBeGreaterThan(baseShaft.width * 2);
    expect(derived.drawings.plan).toContain("SHAFT");
  });

  it("derives the elevator group along the selected Y axis and validates spacing", () => {
    const project = createEngineeringProject("elevator");
    const updated = updateEngineeringEquipmentGroup(project, { count: 2, clearSpacingMm: 250, axis: "y" });
    const derived = deriveEngineeringProject(updated);
    expect(derived.parts.find(part => part.id === "shaft-main--group-2")?.y).toBe(1900 + 250);
    expect(derived.bounds.depth).toBe(4050);
    expect(() => updateEngineeringEquipmentGroup(project, { count: 9, clearSpacingMm: 0, axis: "x" })).toThrow();
    expect(() => updateEngineeringEquipmentGroup(project, { count: 2, clearSpacingMm: -1, axis: "x" })).toThrow();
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
