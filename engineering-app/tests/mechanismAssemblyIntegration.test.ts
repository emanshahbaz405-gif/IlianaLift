/* global describe, expect, it */
import type { EngineeringPart } from "../src/engineering/engineeringProjectModel";
import { buildDoorMechanismAssembly, buildHydraulicJackAssembly, buildEscalatorChainAssembly, sampleDoorMechanismSweep, simulateDoorMechanismMotion, simulateHydraulicJackMotion } from "../src/engineering/mechanismAssemblyIntegration";
import { simulateAssemblyMotion } from "../src/engineering/cadKernel";
import { createEngineeringProject, updateEngineeringParameters, updateElevatorParametersAndLegacyDesign, updateEngineeringMechanism, updateEngineeringJoints, updateEngineeringPart, updateHydraulicPipeRoutes, updateHydraulicPortReferences, serializeEngineeringProject, parseEngineeringProjectModel, deriveEngineeringProject } from "../src/engineering/engineeringProjectModel";
import { solveEscalatorChainPose, type EscalatorTrackDefinition } from "../src/engineering/mechanismKinematics";
import { validateHydraulicPipeRoute, type HydraulicPipeRoute, type HydraulicPortReference } from "../src/engineering/hydraulicJackGeometry";

const part = (id: string, kind: string, values: Partial<EngineeringPart> = {}): EngineeringPart => ({
  id, kind, name: id, x: 0, y: 0, z: 0, width: 100, depth: 40, height: 2000,
  material: "layout-envelope-unverified", editable: false, ...values,
});
const escalator: EscalatorTrackDefinition = {
  kind: "escalator-chain",
  closedPath: [{x:0,y:0,z:0},{x:600,y:0,z:0},{x:600,y:0,z:600},{x:0,y:0,z:600},{x:0,y:0,z:0}],
  chainPitchMm: 100, sprocketToothCount: 12,
  driveSprocketCenter: {x:0,y:0,z:0}, idlerSprocketCenter: {x:600,y:0,z:600},
  chainSpacingMm: 800, rollerAxleOffsetMm: 200,
};

describe("independent mechanism assemblies and motion evidence", () => {
  it("moves explicit center-opening door leaves and their attached hanger/shoe references", () => {
    const parts = [
      part("door", "door", { doorAssemblyId: "door" }),
      part("track", "door-track", { doorAssemblyId: "door", x: 0 }),
      part("leaf-a", "door-leaf", { doorAssemblyId: "door", doorOpening: "center", motionAxis: "x", motionDirection: -1, motionRatio: 1, width: 400 }),
      part("leaf-b", "door-leaf", { doorAssemblyId: "door", doorOpening: "center", motionAxis: "x", motionDirection: 1, motionRatio: 1, x: 400, width: 400 }),
      part("hanger-a", "door-hanger", { doorAssemblyId: "door", attachmentPartId: "leaf-a", x: 10 }),
      part("shoe-a", "door-shoe", { doorAssemblyId: "door", attachmentPartId: "leaf-a", x: 20 }),
    ];
    const result = buildDoorMechanismAssembly(parts, 100);
    expect(result.status).toBe("review");
    expect(result.assemblies[0].partIds).toContain("leaf-a");
    expect(result.joints.filter(joint => joint.kind === "slider")).toHaveLength(2);
    expect(result.parts.find(item => item.id === "leaf-a")?.x).toBe(-100);
    expect(result.parts.find(item => item.id === "leaf-b")?.x).toBe(500);
    expect(result.parts.find(item => item.id === "hanger-a")?.x).toBe(-90);
    expect(result.parts.find(item => item.id === "shoe-a")?.x).toBe(-80);
    expect(result.reason).toMatch(/operator synchronization/);
  });

  it("drives configured door-leaf ratios through the shared assembly solver and enforces each leaf travel limit", () => {
    const parts = [
      part("ratio-track", "door-track", { doorAssemblyId: "ratio-door", x: 0, y: 100, z: 2020, width: 1200, depth: 20, height: 20 }),
      part("ratio-leaf-a", "door-leaf", { doorAssemblyId: "ratio-door", doorOpening: "center", motionAxis: "x", motionDirection: -1, motionRatio: 1, x: 0, y: 100, z: 0, width: 400, depth: 20, height: 2000 }),
      part("ratio-leaf-b", "door-leaf", { doorAssemblyId: "ratio-door", doorOpening: "center", motionAxis: "x", motionDirection: 1, motionRatio: 2, x: 400, y: 100, z: 0, width: 400, depth: 20, height: 2000 }),
    ];
    const motion = simulateDoorMechanismMotion(parts, 0, 100, 7);
    expect(motion.status).toBe("review");
    expect(motion.frames.every(frame => frame.status.solved)).toBe(true);
    expect(motion.joints.find(joint => joint.childPartId === "ratio-leaf-b")?.ratio).toBe(-2);
    expect(motion.frames[6].parts.find(item => item.id === "ratio-leaf-a")?.x).toBeCloseTo(-100, 2);
    expect(motion.frames[6].parts.find(item => item.id === "ratio-leaf-b")?.x).toBeCloseTo(600, 2);
    expect(motion.reason).toMatch(/manufacturer verification/);
    expect(simulateDoorMechanismMotion(parts, 0, 201, 7).status).toBe("blocked");
  });

  it("blocks door motion when direction or telescopic operator ratio is unverified", () => {
    const noDirection = [part("track", "door-track", { doorAssemblyId: "d" }), part("leaf", "door-leaf", { doorAssemblyId: "d", doorOpening: "side" })];
    expect(buildDoorMechanismAssembly(noDirection, 20).status).toBe("blocked");
    const telescopic = [part("track", "door-track", { doorAssemblyId: "t" }), part("leaf", "door-leaf", { doorAssemblyId: "t", doorOpening: "telescopic", motionAxis: "x", motionDirection: 1 })];
    expect(buildDoorMechanismAssembly(telescopic, 20).reason).toMatch(/not manufacturer-verified/);
  });

  it("creates a bounded hydraulic ram slider without upgrading the envelope to a manufacturing solid", () => {
    const parts = [
      part("hydraulic-mini80x5-cylinder-shell", "hydraulic-cylinder", { height: 10500, geometryStatus: "layout-envelope-unverified" }),
      part("hydraulic-mini80x5-ram", "hydraulic-ram", { z: 10500, height: 10000, geometryStatus: "layout-envelope-unverified", attachmentPartId: "hydraulic-mini80x5-cylinder-shell" }),
      part("hydraulic-mini80x5-head", "hydraulic-head", { z: 10000, height: 100, attachmentPartId: "hydraulic-mini80x5-ram" }),
      part("hydraulic-mini80x5-foot-plate", "hydraulic-footplate", { z: -100, height: 100, attachmentPartId: "hydraulic-mini80x5-cylinder-shell" }),
    ];
    const result = buildHydraulicJackAssembly(parts, 10000, 2500);
    expect(result.status).toBe("review");
    expect(result.joints[0]).toMatchObject({ kind: "slider", axis: "z", value: -2500, motionDriven: true });
    expect(result.parts.find(item => item.id === "hydraulic-mini80x5-ram")?.z).toBe(8000);
    expect(result.parts.find(item => item.id === "hydraulic-mini80x5-head")?.z).toBe(7500);
    expect(result.joints.some(joint => joint.id.endsWith("head-fixed") && joint.kind === "fixed")).toBe(true);
    expect(result.joints.some(joint => joint.id.endsWith("footplate-fixed") && joint.kind === "fixed")).toBe(true);
    expect(result.sourceEvidenceState).toBe("drawing-reconstructed-partial");
    expect(buildHydraulicJackAssembly(parts, 10000, 11000).status).toBe("blocked");
  });

  it("samples a synchronized door opening and return path and flags leaf-envelope collisions", () => {
    const parts = [
      part("door", "door", { doorAssemblyId: "door" }),
      part("track", "door-track", { doorAssemblyId: "door" }),
      part("leaf-a", "door-leaf", { doorAssemblyId: "door", doorOpening: "center", motionAxis: "x", motionDirection: -1, motionRatio: 1, width: 400 }),
      part("leaf-b", "door-leaf", { doorAssemblyId: "door", doorOpening: "center", motionAxis: "x", motionDirection: 1, motionRatio: 1, x: 400, width: 400 }),
    ];
    const sweep = sampleDoorMechanismSweep(parts, 200, 11);
    expect(sweep.status).toBe("review");
    expect(sweep.frames).toHaveLength(21);
    expect(sweep.frames[0].commandMm).toBe(0);
    expect(sweep.frames[10].commandMm).toBe(200);
    expect(sweep.frames[10].phase).toBe("opening");
    expect(sweep.frames[20].commandMm).toBe(0);
    expect(sweep.frames[20].phase).toBe("closing");
    expect(sweep.frames.every(frame => frame.collisions.length === 0)).toBe(true);
    expect(sampleDoorMechanismSweep(parts, 401, 11).status).toBe("blocked");
    const overlapping = parts.map(item => item.id === "leaf-b" ? { ...item, x: 250 } : item);
    const blockedSweep = sampleDoorMechanismSweep(overlapping, 100, 5);
    expect(blockedSweep.status).toBe("blocked");
    expect(blockedSweep.frames[0].collisions).toHaveLength(1);
  });

  it("drives the hydraulic ram through the configured stroke and reverses to its saved baseline", () => {
    const cylinder = part("hydraulic-mini80x5-cylinder-shell", "hydraulic-cylinder", { width: 100, depth: 100, height: 11000 });
    const ram = part("hydraulic-mini80x5-ram", "hydraulic-ram", { z: 10000, width: 60, depth: 60, height: 10000, attachmentPartId: cylinder.id });
    const joint = { id: "hydraulic-mini80x5::ram-slider", kind: "slider" as const, parentPartId: cylinder.id, childPartId: ram.id, offset: { x: 0, y: 0, z: 10000 }, axis: "z" as const, value: 0, motionDriven: true };
    const forward = simulateAssemblyMotion([cylinder, ram], [joint], joint.id, 0, -10000, 9);
    expect(forward.every(frame => frame.status.solved)).toBe(true);
    expect(forward[0].parts.find(item => item.id === ram.id)?.z).toBeCloseTo(10000, 4);
    expect(forward[8].parts.find(item => item.id === ram.id)?.z).toBeCloseTo(0, 3);
    expect(forward.every(frame => frame.status.sweptCollisionPairs?.length === 0)).toBe(true);
    const reverse = simulateAssemblyMotion(forward[8].parts, [joint], joint.id, -10000, 0, 9);
    expect(reverse.every(frame => frame.status.solved)).toBe(true);
    expect(reverse[8].parts.find(item => item.id === ram.id)?.z).toBeCloseTo(10000, 3);
  });

  it("samples hydraulic jack stroke and blocks collisions with external obstacles", () => {
    const base = [
      part("hydraulic-mini80x5-cylinder-shell", "hydraulic-cylinder", { width: 100, depth: 100, height: 11000 }),
      part("hydraulic-mini80x5-ram", "hydraulic-ram", { z: 10000, width: 60, depth: 60, height: 10000, attachmentPartId: "hydraulic-mini80x5-cylinder-shell" }),
      part("hydraulic-mini80x5-head", "hydraulic-head", { z: 10000, width: 80, depth: 80, height: 100, attachmentPartId: "hydraulic-mini80x5-ram" }),
      part("hydraulic-mini80x5-foot-plate", "hydraulic-footplate", { z: -100, width: 120, depth: 120, height: 100, attachmentPartId: "hydraulic-mini80x5-cylinder-shell" }),
      part("clear-obstacle", "fixture", { x: 500, y: 500, z: 5000, width: 100, depth: 100, height: 100 }),
    ];
    const clear = simulateHydraulicJackMotion(base, 10000, 0, 10000, 9);
    expect(clear.status).toBe("review");
    expect(clear.frames.every(frame => frame.status.solved)).toBe(true);
    expect(clear.frames[8].parts.find(item => item.id === "hydraulic-mini80x5-ram")?.z).toBeCloseTo(0, 2);
    const obstacle = base.map(item => item.id === "clear-obstacle" ? { ...item, x: 20, y: 20 } : item);
    expect(simulateHydraulicJackMotion(obstacle, 10000, 0, 10000, 9).status).toBe("blocked");
    expect(simulateHydraulicJackMotion(base, 10000, 0, 10001, 9).status).toBe("blocked");
  });

  it("synchronizes multiple slider joints with explicit ratios and returns to the baseline", () => {
    const track = part("sync-track", "door-track", { width: 1200, depth: 40, height: 20 });
    const leafA = part("sync-leaf-a", "door-leaf", { x: 0, y: 100, width: 400, depth: 20, height: 2000 });
    const leafB = part("sync-leaf-b", "door-leaf", { x: 400, y: 100, width: 400, depth: 20, height: 2000 });
    const driver = { id: "sync-slider-a", kind: "slider" as const, parentPartId: track.id, childPartId: leafA.id, offset: { x: 0, y: 100, z: 0 }, axis: "x" as const, value: 0, motionDriven: true };
    const follower = { id: "sync-slider-b", kind: "slider" as const, parentPartId: track.id, childPartId: leafB.id, offset: { x: 400, y: 100, z: 0 }, axis: "x" as const, value: 0, motionDriven: true };
    const parts = [track, leafA, leafB];
    const forward = simulateAssemblyMotion(parts, [driver, follower], driver.id, 0, -100, 7, { synchronizedSliderRatios: { [follower.id]: -1 } });
    expect(forward.every(frame => frame.status.solved)).toBe(true);
    expect(forward[6].parts.find(item => item.id === leafA.id)?.x).toBeCloseTo(-100, 2);
    expect(forward[6].parts.find(item => item.id === leafB.id)?.x).toBeCloseTo(500, 2);
    const leafContactIds = new Set([leafA.id, leafB.id]);
    expect(forward.every(frame => frame.status.sweptCollisionPairs?.every(pair =>
      leafContactIds.has(pair.firstId) && leafContactIds.has(pair.secondId)
    ))).toBe(true);
    const reverse = simulateAssemblyMotion(forward[6].parts, [driver, follower], driver.id, -100, 0, 7, { synchronizedSliderRatios: { [follower.id]: -1 } });
    expect(reverse.every(frame => frame.status.solved)).toBe(true);
    expect(reverse[6].parts.find(item => item.id === leafA.id)?.x).toBeCloseTo(0, 2);
    expect(reverse[6].parts.find(item => item.id === leafB.id)?.x).toBeCloseTo(400, 2);
  });

  it("keeps unresolved manufacturer ports blocked from hydraulic hose routing", () => {
    const configurationKey = "hydraulic-config-current";
    const ports: HydraulicPortReference[] = [
      {
        id: "mini80x5-pressure-inlet",
        ownerPartId: "hydraulic-mini80x5-cylinder-shell",
        position: null,
        connector: null,
        status: "unresolved-manufacturer-detail",
        evidence: "unverified",
        sourceConfigurationKey: configurationKey,
      },
      {
        id: "power-unit-pressure-outlet",
        ownerPartId: "hydraulic-power-unit-main",
        position: null,
        connector: null,
        status: "unresolved-manufacturer-detail",
        evidence: "unverified",
        sourceConfigurationKey: configurationKey,
      },
    ];
    const route: HydraulicPipeRoute = {
      id: "blocked-pressure-route",
      service: "pressure",
      fromPortId: "mini80x5-pressure-inlet",
      toPortId: "power-unit-pressure-outlet",
      innerDiameterMm: 12,
      outerDiameterMm: 18,
      minimumBendRadiusMm: 120,
      workingPressureBar: 80,
      ratedWorkingPressureBar: 100,
      centerline: [{ x: 0, y: 0, z: 0 }, { x: 500, y: 0, z: 0 }],
      specificationEvidence: "manufacturer-datasheet",
      hoseManufacturer: "Test Manufacturer",
      hosePartNumber: "TEST-HOSE-UNAPPROVED",
      specificationReference: "TEST-DATASHEET",
      specificationRevision: "TEST-REV-1",
      sourceConfigurationKey: configurationKey,
    };
    const issues = validateHydraulicPipeRoute(route, new Map(ports.map(port => [port.id, port])));
    expect(ports.every(port => port.position === null && port.connector === null)).toBe(true);
    expect(issues.some(issue => issue.severity === "error" && /پورت هیدرولیک/.test(issue.message))).toBe(true);
  });

  it("persists source-bound hydraulic ports and hose routes and invalidates them after a hardware configuration change", () => {
    let project = updateEngineeringParameters(
      createEngineeringProject("elevator", "Hydraulic route persistence"),
      {
        drive: "hydraulic", hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
        hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicPowerUnitCatalogId: "hydronic-mhy4-ev10-3-4",
        hydraulicCylinderCount: 1, hydraulicCylinderStrokeMm: 18000, hydraulicRopingRatio: 1,
        hydraulicCylinderPlacement: "center", hydraulicCylinderXmm: 900, hydraulicCylinderYmm: 950,
        hydraulicPowerUnitXmm: 2000, hydraulicPowerUnitYmm: 100,
      },
    );
    const ports: HydraulicPortReference[] = [
      {
        id: "mini80x5-pressure-inlet", ownerPartId: "hydraulic-mini80x5-cylinder-shell",
        position: { x: 900, y: 950, z: 500 }, connector: "test-drawing-connector",
        status: "verified-manufacturer-detail", evidence: "approved-project-drawing",
        sourceDocument: "TEST-JACK-PORT-DRAWING", sourceRevision: "TEST-REV-1",
      },
      {
        id: "power-unit-pressure-outlet", ownerPartId: "hydraulic-power-unit-main",
        position: { x: 2000, y: 100, z: 500 }, connector: "test-drawing-connector",
        status: "verified-manufacturer-detail", evidence: "approved-project-drawing",
        sourceDocument: "TEST-POWER-UNIT-PORT-DRAWING", sourceRevision: "TEST-REV-1",
      },
    ];
    project = updateHydraulicPortReferences(project, ports);
    const routes: HydraulicPipeRoute[] = [{
      id: "pressure-line-1", service: "pressure",
      fromPortId: "mini80x5-pressure-inlet", toPortId: "power-unit-pressure-outlet",
      innerDiameterMm: 10, outerDiameterMm: 14, minimumBendRadiusMm: 100,
      workingPressureBar: 80,
      centerline: [{ x: 900, y: 950, z: 500 }, { x: 2000, y: 100, z: 500 }],
      specificationEvidence: "manufacturer-datasheet",
      hoseManufacturer: "Test Manufacturer", hosePartNumber: "TEST-HOSE-01",
      specificationReference: "TEST-HOSE-DATASHEET", specificationRevision: "TEST-REV-1",
      ratedWorkingPressureBar: 100,
      designFlowLMin: 12, ratedFlowMinLMin: 1, ratedFlowMaxLMin: 1000,
    }];
    project = updateHydraulicPipeRoutes(project, routes);
    expect(project.hydraulicPipeRoutes?.[0]?.designFlowLMin).toBe(deriveEngineeringProject(project).calculation.hydraulicCalculation?.requiredFlowLMin);
    expect(project.mechanismAssemblySourceRevision).toBe(project.revision);
    const hoseFeature = project.featureHistory.find(feature => feature.id === "hydraulic-hose-sweep-pressure-line-1");
    expect(hoseFeature?.operation).toBe("sweep-solid");
    expect(hoseFeature?.status).toBe("active");
    expect(hoseFeature?.outputPartId).toBe("hydraulic-hose-pressure-line-1");
    expect((project.sketches || []).some(sketch => sketch.id === "hydraulic-hose-profile-pressure-line-1")).toBe(true);
    expect(project.additionalParts.find(part => part.id === "hydraulic-hose-pressure-line-1")?.geometryStatus).toBe("stale");

    const restored = parseEngineeringProjectModel(JSON.parse(serializeEngineeringProject(project)));
    expect(restored.hydraulicPortReferences).toEqual(project.hydraulicPortReferences);
    expect(restored.hydraulicPipeRoutes).toEqual(project.hydraulicPipeRoutes);
    const derived = deriveEngineeringProject(restored);
    expect(derived.elevatorCadModel?.hydraulicPortReferences?.map(port => port.id)).toEqual([
      "mini80x5-pressure-inlet", "power-unit-pressure-outlet",
    ]);
    expect(derived.elevatorCadModel?.hydraulicPipeRoutes?.[0]).toMatchObject({
      id: "pressure-line-1", specificationEvidence: "manufacturer-datasheet",
    });

    const changed = updateEngineeringParameters(restored, { hydraulicCylinderStrokeMm: 19000 });
    const changedDerived = deriveEngineeringProject(changed);
    expect(changedDerived.elevatorCadModel?.hydraulicPortReferences?.every(port =>
      port.status === "unresolved-manufacturer-detail" && port.position === null && port.connector === null && port.evidence === "unverified",
    )).toBe(true);
    expect(changedDerived.elevatorCadModel?.hydraulicPipeRoutes?.[0]?.specificationEvidence).toBe("unverified");
    expect(changed.featureHistory.some(feature => feature.id === "hydraulic-hose-sweep-pressure-line-1")).toBe(false);
    expect(changed.additionalParts.some(part => part.id === "hydraulic-hose-pressure-line-1")).toBe(false);
  });

  it("persists generated assembly membership and evidence state across project serialization", () => {
    let project = createEngineeringProject("elevator", "mechanism persistence");
    project = updateEngineeringParameters(project, { doorWidthMm: 900 });
    expect(project.mechanismAssemblyRecords?.some(record => record.id === "door-main")).toBe(true);
    expect(project.mechanismAssemblyRecords?.find(record => record.id === "door-main")?.motionStatus).toBe("blocked");
    const restored = parseEngineeringProjectModel(JSON.parse(serializeEngineeringProject(project)));
    expect(restored.mechanismAssemblyRecords?.map(record => record.id)).toEqual(project.mechanismAssemblyRecords?.map(record => record.id));
    expect(restored.mechanismAssemblySourceRevision).toBe(project.mechanismAssemblySourceRevision);
    expect(restored.mechanismAssemblyBlockedReasons?.some(reason => reason.includes("positive motion ratio"))).toBe(true);
    const leaf = deriveEngineeringProject(project).parts.find(item => item.kind === "door-leaf");
    expect(leaf).toBeDefined();
    const allLeaves = deriveEngineeringProject(project).parts.filter(item => item.kind === "door-leaf");
    project = allLeaves.reduce((current, item, index) => updateEngineeringPart(current, item.id, { motionAxis: "x", motionDirection: index === 0 ? -1 : 1, motionRatio: 1 }), project);
    const configured = project.mechanismAssemblyRecords?.find(record => record.id === "door-main");
    expect(configured?.motionStatus).toBe("review");
    expect(configured?.jointDefinitions?.some(joint => joint.kind === "slider" && joint.motionDriven)).toBe(true);
    expect(configured?.jointDefinitions?.some(joint => joint.kind === "fixed")).toBe(true);
    expect(project.joints?.some(joint => joint.id.startsWith("door-mechanism::") && joint.kind === "slider")).toBe(false);
  });

  it("refreshes mechanism assembly provenance after user joint edits", () => {
    let project = createEngineeringProject("elevator", "joint revision synchronization");
    project = updateEngineeringParameters(project, { doorWidthMm: 900 });
    expect(project.mechanismAssemblySourceRevision).toBe(project.revision);
    const updated = updateEngineeringJoints(project, [...(project.joints || [])]);
    expect(updated.revision).toBe(project.revision + 1);
    expect(updated.mechanismAssemblySourceRevision).toBe(updated.revision);
    expect(updated.mechanismAssemblyRecords?.every(record => record.sourceRevision === updated.revision)).toBe(true);
    expect(updated.mechanismAssemblyRecords?.map(record => record.id)).toEqual(project.mechanismAssemblyRecords?.map(record => record.id));
  });

  it("persists escalator chain assemblies as centerline references while keeping sprocket contact blocked", () => {
    let project = createEngineeringProject("escalator", "chain persistence");
    project = updateEngineeringMechanism(project, escalator, 0);
    const derived = deriveEngineeringProject(project);
    expect(project.mechanismAssemblyRecords).toHaveLength(2);
    const movedProject = updateEngineeringMechanism(project, escalator, 100);
    const moved = deriveEngineeringProject(movedProject);
    const returnedProject = updateEngineeringMechanism(movedProject, escalator, 0);
    const returned = deriveEngineeringProject(returnedProject);
    expect(moved.parts.find(item => item.kind === "chain-link-reference")?.x).not.toBe(derived.parts.find(item => item.kind === "chain-link-reference")?.x);
    expect(returned.parts.filter(item => item.kind === "chain-link-reference").map(item => [item.x,item.y,item.z])).toEqual(derived.parts.filter(item => item.kind === "chain-link-reference").map(item => [item.x,item.y,item.z]));
    project = returnedProject;
    const chainPose = derived.mechanismGeometry?.escalatorChain?.pose;
    expect(chainPose).toBeDefined();
    expect(derived.parts.filter(item => item.kind === "chain-link-reference")).toHaveLength((chainPose?.linkCount ?? 0) * 2);
    expect(project.mechanismAssemblyBlockedReasons?.some(reason => reason.includes("sprocket tooth contact"))).toBe(true);
    const restored = parseEngineeringProjectModel(JSON.parse(serializeEngineeringProject(project)));
    expect(restored.mechanismAssemblyRecords?.every(record => record.evidenceState === "centerline-only")).toBe(true);
  });

  it("creates independent left/right chain-link references and follows chain motion around the closed loop", () => {
    const first = solveEscalatorChainPose(escalator, 0);
    const moved = solveEscalatorChainPose(escalator, 100);
    const firstAssembly = buildEscalatorChainAssembly(first);
    const movedAssembly = buildEscalatorChainAssembly(moved);
    expect(firstAssembly.assemblies).toHaveLength(2);
    expect(firstAssembly.assemblies[0].partIds).toHaveLength(first.linkCount);
    expect(firstAssembly.assemblies[1].partIds).toHaveLength(first.linkCount);
    expect(firstAssembly.parts[0].x).not.toBe(movedAssembly.parts[0].x);
    expect(firstAssembly.parts.every(item => item.width === 0 && item.height === 0)).toBe(true);
    expect(firstAssembly.parts.every(item =>
      item.manufacturer === "Hangzhou Donghua Chain Group Co., Ltd." &&
      item.manufacturerPartNumber === "C-13T-14.29" &&
      item.manufacturerEvidence?.status === "unverified" &&
      item.sourceReference?.includes("dhchain.us") &&
      item.description?.includes("pitch point"),
    )).toBe(true);
    expect(firstAssembly.sourceEvidenceState).toBe("centerline-only");
    const looped = buildEscalatorChainAssembly(solveEscalatorChainPose(escalator, first.pathLengthMm));
    expect(looped.parts.map(item => [item.x,item.y,item.z])).toEqual(firstAssembly.parts.map(item => [item.x,item.y,item.z]));
  });

  it("persists the elevator traction rope, sheave and moving-car reference assembly from the central model", () => {
    const initial = updateElevatorParametersAndLegacyDesign(
      createEngineeringProject("elevator", "Traction assembly integration"),
      { tractionRopeCount: 4, tractionRopeDiameterMm: 10, tractionSuspensionRatio: 2,
        tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 4 },
    );
    const definition = {
      kind: "elevator-traction" as const, reeving: "2:1" as const,
      sheavePitchRadiusMm: 200, ropeCount: 4,
      carSuspensionPoints: [
        { x: 250, y: 250, z: 0 }, { x: 750, y: 250, z: 0 },
        { x: 250, y: 750, z: 0 }, { x: 750, y: 750, z: 0 },
      ],
      counterweightSuspensionPoints: [
        { x: 1500, y: 250, z: 0 }, { x: 1600, y: 250, z: 0 },
        { x: 1500, y: 750, z: 0 }, { x: 1600, y: 750, z: 0 },
      ],
      initialCarZMm: 9000, initialCounterweightZMm: 9000,
      carTravelMinZMm: 500, carTravelMaxZMm: 17500,
      counterweightTravelMinZMm: 500, counterweightTravelMaxZMm: 17500,
      shaftPitFloorZMm: -1400, shaftOverheadCeilingZMm: 22200,
      carHeightMm: 2200, requiredPitClearanceMm: 500, requiredOverheadClearanceMm: 1800,
    };
    const project = updateEngineeringMechanism(initial, definition, 0.5);
    const record = project.mechanismAssemblyRecords?.find(item => item.id === "elevator-traction::main");
    expect(record).toBeDefined();
    expect(record?.evidenceState).toBe("centerline-only");
    expect(record?.motionStatus).toBe("review");
    expect(record?.sourceRevision).toBe(project.revision);
    expect(record?.partIds).toEqual(expect.arrayContaining([
      "shaft-main", "car-main", "counterweight-main", "traction-machine-main",
      "traction-sheave-drive", "traction-sheave-car", "traction-sheave-counterweight",
    ]));
    expect(record?.jointDefinitions?.filter(joint => joint.kind === "slider").map(joint => joint.childPartId).sort())
      .toEqual(["car-main", "counterweight-main"]);
    expect(record?.jointDefinitions?.filter(joint => joint.kind === "fixed")).toHaveLength(3);
    expect(record?.blockedReason).toContain("نقشه سازنده");
    const restored = parseEngineeringProjectModel(JSON.parse(serializeEngineeringProject(project)));
    expect(restored.mechanismAssemblyRecords?.find(item => item.id === "elevator-traction::main")?.jointDefinitions)
      .toEqual(record?.jointDefinitions);
    const derived = deriveEngineeringProject(project);
    expect(derived.mechanismPose && "carDisplacementMm" in derived.mechanismPose).toBe(true);
    expect(derived.elevatorCadModel?.paths.filter(item => item.kind === "traction-rope")).toHaveLength(4);
  }, 15_000);

});
