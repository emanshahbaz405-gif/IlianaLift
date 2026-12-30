/* global describe, expect, it */
import { buildHydronicMini80x5Geometry, hydraulicConfigurationKey, validateHydraulicPipeRoute, type HydraulicPortReference } from "../src/engineering/hydraulicJackGeometry";
import {
  buildLiftCadModel,
  auditLiftClearances,
  createLibraryPart,
  editCadPart,
  exportCadDxf,
  renderCadElevation,
  renderCadIsometric,
  renderCadPlan,
  LIFT_PART_LIBRARY,
  validateCadAssembly,
} from "../src/engineering/liftCadCore";

describe("lift CAD core regression cases migrated from Floot snapshot", () => {
  const input = {
    system: "passenger" as const,
    drive: "traction" as const,
    floors: 6,
    travelMm: 18000,
    ratedPersons: 8,
    carWidthMm: 1100,
    carDepthMm: 1400,
    shaftWidthMm: 1800,
    shaftDepthMm: 1900,
    doorWidthMm: 800,
    pitMm: 1400,
    overheadMm: 4200,
    speedMs: 1,
    carMassKg: 900,
    balanceFactor: 0.45,
    efficiency: 0.8,
  };



  it("binds the selected MGV25M traction-machine envelope to the manufacturer Figure 4 drawing", () => {
    const model = buildLiftCadModel({
      ...input,
      tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700",
      tractionSheaveDiameterMm: 240,
      tractionSheaveFaceWidthMm: 106,
    });
    const machine = model.parts.find(part => part.id === "traction-machine-main");
    expect(machine).toMatchObject({
      kind: "traction-machine",
      width: 568,
      depth: 303,
      height: 345,
      manufacturerReferenceId: "montanari-mgv25m-mgv25152803b700",
      sourceRevision: "Rev11_04_2026",
      material: "manufacturer-published-envelope-not-native-brep",
      geometryStatus: "layout-envelope-unverified",
    });
    const wideSheave = buildLiftCadModel({
      ...input,
      tractionMachineCatalogId: "montanari-mgv25m-mgv25152803b700",
      tractionSheaveDiameterMm: 320,
      tractionSheaveFaceWidthMm: 115,
    }).parts.find(part => part.id === "traction-machine-main");
    expect(wideSheave).toMatchObject({ width: 568, depth: 370, height: 345 });
  });

  it("derives door layout envelopes and keeps motion disabled until supplier kinematics are verified", () => {
    const closed = buildLiftCadModel({ ...input, doorOpening: "center", doorOpeningFraction: 0 });
    const opened = buildLiftCadModel({ ...input, doorOpening: "center", doorOpeningFraction: 1 });
    const closedLeaves = closed.parts.filter(part => part.kind === "door-leaf" && part.doorAssemblyId === "door-main");
    const openedLeaves = opened.parts.filter(part => part.kind === "door-leaf" && part.doorAssemblyId === "door-main");
    expect(closedLeaves).toHaveLength(2);
    expect(openedLeaves).toHaveLength(2);
    expect(openedLeaves.map(part => part.x)).toEqual(closedLeaves.map(part => part.x));
    expect(openedLeaves.every(part => part.motionTravelMm === undefined && part.motionFraction === undefined && part.motionStatus === "unverified")).toBe(true);
    expect(opened.parts.filter(part => part.doorAssemblyId === "door-main" && part.kind === "door-track")).toHaveLength(2);
    expect(opened.parts.filter(part => part.doorAssemblyId === "door-main" && part.kind === "door-hanger")).toHaveLength(2);
    expect(opened.parts.filter(part => part.doorAssemblyId === "door-main" && part.kind === "door-shoe")).toHaveLength(2);
    expect(opened.parts.some(part => part.doorAssemblyId === "door-main" && part.kind === "door-operator")).toBe(true);
    expect(openedLeaves.every(part => part.geometryStatus === "layout-envelope-unverified")).toBe(true);
    expect(openedLeaves.every(part => part.geometryStatus === "layout-envelope-unverified")).toBe(true);
  });


  it("creates selectable cabin floor, wall, mirror, handrail, ceiling and light CAD components from central parameters", () => {
    const model = buildLiftCadModel({ ...input, entranceSides: ["front"], cabinMirrorSide: "rear", cabinHandrailSides: "three", cabinLighting: "led", cabinFloorFinish: "granite" });
    const components = model.parts.filter(part => part.id.startsWith("car-main--"));
    expect(components.map(part => part.kind)).toEqual(expect.arrayContaining(["cabin-floor","cabin-wall-panel","cabin-mirror","cabin-handrail","cabin-ceiling","cabin-light"]));
    expect(components.find(part => part.kind === "cabin-floor")?.material).toContain("granite");
    expect(components.every(part => part.attachmentPartId === "car-main" && part.geometryStatus === "layout-envelope-unverified")).toBe(true);
    expect(exportCadDxf(model)).toContain("CABIN-FLOOR");
  });


  it("detects door leaf overlap and rejects out-of-range opening fractions", () => {
    const model = buildLiftCadModel({ ...input, doorOpening: "center", doorOpeningFraction: 0.5 });
    const leaves = model.parts.filter(part => part.kind === "door-leaf" && part.doorAssemblyId === "door-main");
    const overlapped = { ...model, parts: model.parts.map(part => part.id === leaves[1].id ? { ...part, x: leaves[0].x } : part) };
    expect(validateCadAssembly(overlapped).some(issue => issue.category === "door-mechanism-interference" && issue.partId === leaves[0].id)).toBe(true);
    const invalid = buildLiftCadModel({ ...input, doorOpeningFraction: 1.2 });
    expect(validateCadAssembly(invalid).some(issue => issue.partId === "elevator-entrances" && issue.severity === "error")).toBe(true);
  });


  it("keeps telescopic leaf envelopes separated and blocks motion without supplier ratios", () => {
    const closed = buildLiftCadModel({ ...input, doorOpening: "telescopic", doorOpeningFraction: 0 });
    const leaves = closed.parts.filter(part => part.kind === "door-leaf" && part.doorAssemblyId === "door-main");
    expect(leaves).toHaveLength(2);
    expect(leaves[0].y).not.toBe(leaves[1].y);
    expect(leaves.every(part => part.motionTravelMm === undefined && part.motionFraction === undefined && part.motionStatus === "unverified")).toBe(true);
    const unsupported = buildLiftCadModel({ ...input, doorOpening: "telescopic", doorOpeningFraction: 0.5 });
    expect(validateCadAssembly(unsupported).some(issue => issue.partId === "elevator-entrances" && issue.severity === "error")).toBe(true);
  });

  it("generates one car entrance and one landing entrance per floor for each selected side", () => {
    const opposite = buildLiftCadModel({ ...input, entranceSides: ["front", "rear"], doorOpening: "center" });
    expect(opposite.parts.filter(part => part.kind === "door")).toHaveLength(2);
    expect(opposite.parts.filter(part => part.kind === "landing-door")).toHaveLength(12);
    expect(opposite.parts.find(part => part.id === "door-main")).toMatchObject({ side: "front", doorOpening: "center" });
    expect(opposite.parts.find(part => part.id === "door-car-rear")).toMatchObject({ side: "rear", doorOpening: "center" });
    expect(renderCadPlan(opposite)).toContain("#8db6d8");

    const adjacent = buildLiftCadModel({ ...input, entranceSides: ["front", "right"], doorOpening: "telescopic" });
    const right = adjacent.parts.find(part => part.id === "door-car-right")!;
    expect(adjacent.parts.filter(part => part.kind === "door")).toHaveLength(2);
    expect(right.x).toBeGreaterThan(adjacent.parts.find(part => part.id === "car-main")!.x);
    expect(right.depth).toBe(input.doorWidthMm);
    expect(right.width).toBe(35);
    expect(adjacent.parts.filter(part => part.kind === "landing-door")).toHaveLength(12);
  });

  it("propagates cabin finish choices into the canonical CAD part and drawings", () => {
    const model = buildLiftCadModel({ ...input, cabinFinish: "mirror", cabinFloorFinish: "granite", cabinMirrorSide: "rear", cabinHandrailSides: "three", cabinLighting: "indirect" });
    expect(model.parts.find(part => part.id === "car-main")?.material).toContain("cabin-mirror");
    expect(renderCadPlan(model)).toContain("#b8d2df");
    expect(renderCadIsometric(model)).toContain("#b8d2df");
  });

  it("measures car, counterweight, rail, buffer and machine clearances without inventing acceptance limits", () => {
    const model = buildLiftCadModel({ ...input, machineRoomArrangement: "mr", machineRoomWidthMm: 2200, machineRoomDepthMm: 2300, machineRoomHeightMm: 2400, tractionMachineWidthMm: 700, tractionMachineDepthMm: 800, tractionMachineHeightMm: 600 });
    const audit = auditLiftClearances(model);
    const byId = new Map(audit.measurements.map(item => [item.id, item]));
    expect(byId.get("car-left-rail")?.clearanceMm).toBeCloseTo(20, 6);
    expect(byId.get("counterweight-buffer")?.status).not.toBe("not-present");
    expect(byId.get("mr-machine-room-edge-clearance")?.clearanceMm).toBeCloseTo(550, 6);
    expect(audit.maintenance.arrangement).toBe("mr");
    expect(audit.maintenance.status).toBe("blocked");
    expect(audit.maintenance.findings.some(item => item.includes("مسیر افقی"))).toBe(true);
    expect(audit.maintenance.note).toMatch(/پاکت‌های افقی/);
  });

  it("models MR vertical access, an open access door, maintenance platform and rated hoist envelopes", () => {
    const model = buildLiftCadModel({
      ...input, machineRoomArrangement: "mr", machineRoomWidthMm: 2200, machineRoomDepthMm: 2300, machineRoomHeightMm: 2400,
      carLowestStopZMm: 500, counterweightLowestStopZMm: 500, carBufferContactZMm: 100, counterweightBufferContactZMm: 100,
      bufferCompressionStrokeMm: 100, bufferRatedSpeedMs: 1.6, bufferEnergyCapacityKJ: 12,
      tractionMachineWidthMm: 700, tractionMachineDepthMm: 800, tractionMachineHeightMm: 600,
      machineServiceAccessSide: "x-min", machineServiceClearanceMm: 500, machineServiceRouteWidthMm: 800,
      machineAccessDoorWidthMm: 900, machineExtractionPathWidthMm: 800, machineExtractionPathHeightMm: 800,
      machineAccessDoorHeightMm: 2200, machineAccessDoorThicknessMm: 50, machineAccessDoorXmm: 0, machineAccessDoorYmm: 0, machineAccessDoorZmm: 22200, machineAccessDoorOpen: true,
      machineVerticalAccessXmm: 1500, machineVerticalAccessYmm: 1000, machineVerticalAccessZmm: 22200, machineVerticalAccessWidthMm: 500, machineVerticalAccessDepthMm: 500, machineVerticalAccessHeightMm: 2400,
      machineMaintenancePlatformXmm: 1000, machineMaintenancePlatformYmm: 1000, machineMaintenancePlatformZmm: 23000, machineMaintenancePlatformWidthMm: 1000, machineMaintenancePlatformDepthMm: 1000, machineMaintenancePlatformThicknessMm: 100,
      machineVerticalExtractionXmm: 1000, machineVerticalExtractionYmm: 1000, machineVerticalExtractionZmm: 22200, machineVerticalExtractionWidthMm: 800, machineVerticalExtractionDepthMm: 800, machineVerticalExtractionHeightMm: 2400,
      machineHoistXmm: 1000, machineHoistYmm: 1000, machineHoistZmm: 24400, machineHoistWidthMm: 300, machineHoistDepthMm: 300, machineHoistHeightMm: 200, machineHoistCapacityKg: 1200, tractionMachineMassKg: 800,
    });
    expect(model.parts.map(part => part.kind)).toEqual(expect.arrayContaining(["machine-access-door","machine-vertical-access","machine-maintenance-platform","machine-vertical-extraction-path","machine-hoist"]));
    expect(auditLiftClearances(model).maintenance.findings.some(item => item.includes("ظرفیت سازه‌ای سکو"))).toBe(true);
    expect(auditLiftClearances(model).maintenance.status).toBe("review-required");
    const closedDoor = buildLiftCadModel({ ...model.parameters, machineAccessDoorOpen: false });
    expect(auditLiftClearances(closedDoor).maintenance.status).toBe("blocked");
  });

  it("reports MRL machine clearance to the shaft boundary without treating it as service-access approval", () => {
    const model = buildLiftCadModel({ ...input, machineRoomArrangement: "mrl" });
    const audit = auditLiftClearances(model);
    expect(audit.measurements.some(item => item.id === "mrl-machine-shaft-edge-clearance" && item.clearanceMm !== null)).toBe(true);
    expect(audit.maintenance.arrangement).toBe("mrl");
    expect(audit.maintenance.status).toBe("blocked");
    expect(audit.maintenance.findings.some(item => item.includes("پاکت کار تعمیراتی"))).toBe(true);
  });

  it("blocks an incomplete hydraulic jack layout and keeps service access unapproved", () => {
    const model = buildLiftCadModel({ ...input, drive: "hydraulic", hydraulicCylinderCount: 2, hydraulicJackType: "direct-acting", hydraulicCylinderBoreMm: 80, hydraulicCylinderStrokeMm: 9000, hydraulicCylinderPlacement: "twin-side" });
    const audit = auditLiftClearances(model);
    expect(audit.maintenance.arrangement).toBe("hydraulic");
    expect(audit.maintenance.status).toBe("blocked");
    expect(audit.maintenance.findings.some(item => item.includes("تعداد جک"))).toBe(true);
    expect(audit.maintenance.note).toMatch(/نقشه سازنده/);
  });

  it("places buffers at source-entered contact datums and blocks incomplete terminal-stop audits", () => {
    const model = buildLiftCadModel({
      ...input, carLowestStopZMm: 500, counterweightLowestStopZMm: 450,
      carBufferContactZMm: 100, counterweightBufferContactZMm: 50,
      bufferCompressionStrokeMm: 100, bufferRatedSpeedMs: 1.6, bufferEnergyCapacityKJ: 12,
      carBufferXmm: 900, carBufferYmm: 700, counterweightBufferXmm: 1600, counterweightBufferYmm: 700,
    });
    const carBuffer = model.parts.find(part => part.id === "buffer-car")!;
    const counterweightBuffer = model.parts.find(part => part.id === "buffer-counterweight")!;
    expect(carBuffer.z + carBuffer.height).toBe(100);
    expect(carBuffer.x + carBuffer.width / 2).toBe(900);
    expect(counterweightBuffer.z + counterweightBuffer.height).toBe(50);
    const audit = auditLiftClearances(model);
    expect(audit.measurements.find(item => item.id === "car-buffer-terminal-approach")?.clearanceMm).toBe(400);
    expect(audit.measurements.find(item => item.id === "counterweight-buffer-terminal-approach")?.clearanceMm).toBe(400);
    expect(audit.maintenance.findings.some(item => item.includes("داده انتهای کورس/بافر ناقص است"))).toBe(false);
  });

  it("allows only documented buffer compression within the configured stroke", () => {
    const valid = buildLiftCadModel({
      ...input, carLowestStopZMm: 500, counterweightLowestStopZMm: 500,
      carBufferContactZMm: 100, counterweightBufferContactZMm: 100,
      bufferCompressionStrokeMm: 100, bufferRatedSpeedMs: 1.5, bufferEnergyCapacityKJ: 10,
    }, 1, { carZMm: 50, counterweightZMm: 500 });
    expect(validateCadAssembly(valid).some(issue => issue.partId === "buffer-car" && issue.severity === "error")).toBe(false);
    const overCompressed = buildLiftCadModel({
      ...input, carLowestStopZMm: 500, counterweightLowestStopZMm: 500,
      carBufferContactZMm: 100, counterweightBufferContactZMm: 100,
      bufferCompressionStrokeMm: 100, bufferRatedSpeedMs: 1.5, bufferEnergyCapacityKJ: 10,
    }, 1, { carZMm: -50, counterweightZMm: 500 });
    expect(validateCadAssembly(overCompressed).some(issue => issue.partId === "buffer-car" && issue.severity === "error")).toBe(true);
  });

  it("builds MR maintenance work and extraction envelopes and keeps external access review open", () => {
    const model = buildLiftCadModel({
      ...input, machineRoomArrangement: "mr", machineRoomWidthMm: 2200, machineRoomDepthMm: 2300,
      machineRoomHeightMm: 2400, tractionMachineWidthMm: 700, tractionMachineDepthMm: 800, tractionMachineHeightMm: 600,
      machineServiceAccessSide: "x-min", machineServiceClearanceMm: 500,
      machineServiceRouteWidthMm: 800, machineAccessDoorWidthMm: 900,
      machineExtractionPathWidthMm: 800, machineExtractionPathHeightMm: 700,
      carLowestStopZMm: 500, counterweightLowestStopZMm: 500,
      carBufferContactZMm: 100, counterweightBufferContactZMm: 100,
      bufferCompressionStrokeMm: 100, bufferRatedSpeedMs: 1.6, bufferEnergyCapacityKJ: 12,
    });
    expect(model.parts.find(part => part.id === "machine-maintenance-work-envelope")).toBeDefined();
    expect(model.parts.find(part => part.id === "machine-extraction-path")).toBeDefined();
    const audit = auditLiftClearances(model);
    expect(audit.maintenance.status).toBe("blocked");
    expect(audit.maintenance.findings.some(item => item.includes("دسترسی عمودی MR/MRL ناقص است"))).toBe(true);
    expect(audit.measurements.find(item => item.id === "machine-access-door-width")?.clearanceMm).toBe(100);
    expect(validateCadAssembly(model).filter(issue => issue.partId === "machine-extraction-path" || issue.partId === "machine-maintenance-work-envelope")).toHaveLength(0);
  });

  it("creates one manufacturer-dimensioned footplate and support envelope per hydraulic jack", () => {
    const model = buildLiftCadModel({
      ...input, drive: "hydraulic", hydraulicJackType: "direct-acting",
      hydraulicCylinderConstruction: "plunger", hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5",
      hydraulicCylinderCount: 1, hydraulicCylinderStrokeMm: 18000, hydraulicRopingRatio: 1,
      hydraulicCylinderPlacement: "center", hydraulicCylinderXmm: 900, hydraulicCylinderYmm: 950,
      hydraulicJackMountingDrawingRef: "HL 10.01 Rev.08",
      hydraulicJackStructuralApprovalRef: "STR-REV-1",
      hydraulicAnchorBoltDiameterMm: 20, hydraulicAnchorEmbedmentMm: 200, hydraulicAnchorBoltGrade: "8.8",
      hydraulicJackSupportWidthMm: 400, hydraulicJackSupportDepthMm: 300, hydraulicJackSupportThicknessMm: 300,
    });
    expect(model.parts.filter(part => part.kind === "hydraulic-footplate")).toHaveLength(1);
    expect(model.parts.filter(part => part.kind === "hydraulic-support")).toHaveLength(1);
    expect(model.parts.find(part => part.kind === "hydraulic-support")?.attachmentPartId).toBe("hydraulic-footplate-main");
    const audit = auditLiftClearances(model);
    expect(audit.maintenance.status).toBe("blocked");
    expect(audit.maintenance.findings.some(item => item.includes("ممیزی سازه‌ای ناقص است"))).toBe(true);
  });

  it("builds a twin-side hydraulic pair on the explicitly selected Y axis", () => {
    const model = buildLiftCadModel({
      ...input, drive: "hydraulic", hydraulicJackType: "direct-acting",
      hydraulicCylinderCount: 2, hydraulicCylinderBoreMm: 100, hydraulicCylinderStrokeMm: 9000,
      hydraulicCylinderPlacement: "twin-side", hydraulicCylinderPairAxis: "y",
      hydraulicCylinderXmm: 900, hydraulicCylinderYmm: 950, hydraulicCylinderSpacingMm: 700,
    });
    const jacks = model.parts.filter(part => part.kind === "hydraulic-cylinder").sort((a,b) => a.y-b.y);
    expect(jacks).toHaveLength(2);
    expect(jacks[0].x).toBe(jacks[1].x);
    expect(jacks[1].y + jacks[1].depth/2 - (jacks[0].y + jacks[0].depth/2)).toBe(700);
    expect(auditLiftClearances(model).maintenance.status).toBe("blocked");
  });

  it("blocks a two-jack hydraulic layout incorrectly labelled as single-side", () => {
    const model = buildLiftCadModel({
      ...input, drive: "hydraulic", hydraulicJackType: "direct-acting",
      hydraulicCylinderCount: 2, hydraulicCylinderBoreMm: 100, hydraulicCylinderStrokeMm: 9000,
      hydraulicCylinderPlacement: "side", hydraulicCylinderXmm: 900, hydraulicCylinderYmm: 950,
      hydraulicCylinderSpacingMm: 700,
    });
    expect(model.parts.filter(part => part.kind === "hydraulic-cylinder")).toHaveLength(0);
    const audit = auditLiftClearances(model);
    expect(audit.maintenance.status).toBe("blocked");
    expect(audit.maintenance.findings.some(item => item.includes("آرایش جانبی تک‌جک"))).toBe(true);
  });

  it("builds one shared parametric assembly from input dimensions", () => {
    const model = buildLiftCadModel(input, 7);
    expect(model.revision).toBe(7);
    expect(model.parts.length).toBeGreaterThanOrEqual(7);
    expect(model.parts.find((part) => part.id === "car-main")?.x).toBe(350);
    expect(model.bounds.height).toBe(23600);
    expect(LIFT_PART_LIBRARY.length).toBe(21);
  });

  it("generates MR and MRL machine geometry from central parameters", () => {
    const mr = buildLiftCadModel({ ...input, machineRoomArrangement: "mr", machineRoomWidthMm: 2200, machineRoomDepthMm: 2300, machineRoomHeightMm: 2400, tractionMachineWidthMm: 700, tractionMachineDepthMm: 800, tractionMachineHeightMm: 600 });
    expect(mr.parts.find(part => part.kind === "machine-room")).toMatchObject({ width: 2200, depth: 2300, height: 2400 });
    expect(mr.parts.find(part => part.kind === "traction-machine")).toMatchObject({ x: 750, y: 550, width: 700, depth: 800, height: 600 });
    expect(mr.bounds.height).toBe(26000);
    const mrl = buildLiftCadModel({ ...input, machineRoomArrangement: "mrl" });
    expect(mrl.parts.some(part => part.kind === "machine-room")).toBe(false);
    expect(mrl.parts.find(part => part.kind === "traction-machine")?.z).toBe(21700);
  });

  it("derives 1:1 and 2:1 rope centerlines and drive sheave envelope from central parameters", () => {
    const common = { ...input, tractionRopeCount: 4, tractionRopeDiameterMm: 10, tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 4 };
    const oneToOne = buildLiftCadModel({ ...common, tractionSuspensionRatio: 1 });
    expect(oneToOne.parts.some(part => part.kind === "traction-sheave")).toBe(true);
    expect(oneToOne.paths).toHaveLength(4);
    expect(oneToOne.paths?.[0].points.length).toBeGreaterThan(8);
    expect(oneToOne.paths?.[0].diameterMm).toBe(10);
    const twoToOne = buildLiftCadModel({ ...common, tractionSuspensionRatio: 2 });
    expect(twoToOne.paths).toHaveLength(4);
    expect(twoToOne.paths?.[0].points.length).toBeGreaterThan(oneToOne.paths?.[0].points.length || 0);
    expect(exportCadDxf(twoToOne)).toContain("TRACTION_ROPE");
    expect(renderCadIsometric(twoToOne)).toContain("polyline");
    const noManufacturerGeometry = buildLiftCadModel({ ...input, tractionSuspensionRatio: 2, tractionRopeCount: 4, tractionRopeDiameterMm: 10 });
    expect(noManufacturerGeometry.paths).toEqual([]);
  });

  it("keeps rope lanes, moving anchors and anchor envelopes aligned over the full car travel", () => {
    const common = {
      ...input,
      tractionRopeCount: 4,
      tractionRopeDiameterMm: 10,
      tractionRopeSpacingMm: 30,
      tractionRopeMinimumClearanceMm: 15,
      tractionSheaveDiameterMm: 400,
      tractionSheaveFaceWidthMm: 120,
      tractionSheaveGrooveCount: 4,
      tractionSuspensionRatio: 1 as const,
      tractionRopeAnchorWidthMm: 80,
      tractionRopeAnchorDepthMm: 20,
      tractionRopeAnchorHeightMm: 20,
    };
    for (const [index, carZ] of [0, 4500, 9000, 13500, 18000].entries()) {
      const counterweightZ = input.travelMm - carZ;
      const model = buildLiftCadModel(common, index + 1, { carZMm: carZ, counterweightZMm: counterweightZ });
      expect(model.parts.find(part => part.id === "car-main")?.z).toBe(carZ);
      expect(model.parts.find(part => part.id === "counterweight-main")?.z).toBe(counterweightZ);
      expect(model.ropeLayout).toEqual({
        centerSpacingMm: 30,
        minimumSurfaceGapMm: 20,
        requiredFaceWidthMm: 100,
        availableFaceWidthMm: 120,
        fitsSheaveFace: true,
        spacingSource: "configured",
      });
      expect(model.paths).toHaveLength(4);
      const driveSheave = model.parts.find(part => part.id === "traction-sheave-drive")!;
      expect(driveSheave.y + driveSheave.depth/2).toBeCloseTo(input.shaftDepthMm/2,8);
      const lanes = model.paths!.map(rope => rope.points[0].y).sort((a,b)=>a-b);
      for (let lane = 1; lane < lanes.length; lane++) expect(lanes[lane]-lanes[lane-1]).toBeCloseTo(30,8);
      expect(model.parts.filter(part => part.kind === "rope-anchor")).toHaveLength(8);
      for (const rope of model.paths!) {
        expect(rope.startAnchorId).toBeTruthy();
        expect(rope.endAnchorId).toBeTruthy();
        expect(rope.startAnchorRole).toBe("car-moving");
        expect(rope.endAnchorRole).toBe("counterweight-moving");
        const startAnchor = model.parts.find(part => part.id === rope.startAnchorId)!;
        const endAnchor = model.parts.find(part => part.id === rope.endAnchorId)!;
        expect(startAnchor.attachmentPartId).toBe("car-main");
        expect(endAnchor.attachmentPartId).toBe("counterweight-main");
        expect(startAnchor.z + startAnchor.height).toBeCloseTo(rope.points[0].z,8);
        expect(endAnchor.z + endAnchor.height).toBeCloseTo(rope.points[rope.points.length-1].z,8);
      }
      const issues = validateCadAssembly(model);
      expect(issues.some(issue => issue.severity === "error" && issue.category === "rope-crossing")).toBe(false);
      expect(issues.some(issue => issue.severity === "error" && issue.category === "rope-interference")).toBe(false);
    }
  });

  it("records fixed overhead dead-end anchors and moving pulley references for 2:1 reeving", () => {
    const model = buildLiftCadModel({
      ...input,
      tractionRopeCount: 2,
      tractionRopeDiameterMm: 10,
      tractionRopeSpacingMm: 30,
      tractionSheaveDiameterMm: 300,
      tractionSheaveFaceWidthMm: 80,
      tractionSheaveGrooveCount: 2,
      tractionSuspensionRatio: 2,
      tractionRopeAnchorWidthMm: 80,
      tractionRopeAnchorDepthMm: 20,
      tractionRopeAnchorHeightMm: 20,
    }, 1, { carZMm: 5000, counterweightZMm: 11000 });
    expect(model.paths).toHaveLength(2);
    const driveSheave = model.parts.find(part => part.id === "traction-sheave-drive")!;
    const car = model.parts.find(part=>part.id==="car-main")!;
    expect(driveSheave.x + driveSheave.width/2).toBeCloseTo(car.x+car.width+50,8);
    expect(driveSheave.y + driveSheave.depth/2).toBeCloseTo(input.shaftDepthMm/2,8);
    for (const rope of model.paths!) {
      expect(rope.startAnchorRole).toBe("fixed-overhead");
      expect(rope.endAnchorRole).toBe("fixed-overhead");
      expect(rope.movingPulleyPartIds).toEqual(["traction-sheave-car", "traction-sheave-counterweight"]);
      expect(rope.pulleyContactZones?.map(zone => zone.bodyPartId)).toEqual([
        "traction-sheave-car", "traction-sheave-drive", "traction-sheave-counterweight",
      ]);
      expect(rope.pulleyContactZones?.every(zone =>
        zone.arcStartSegmentIndex <= zone.arcEndSegmentIndex &&
        zone.incomingTangentSegmentIndex < zone.arcStartSegmentIndex &&
        zone.outgoingTangentSegmentIndex > zone.arcEndSegmentIndex
      )).toBe(true);
      expect(model.parts.find(part => part.id === rope.startAnchorId)?.anchorRole).toBe("fixed-overhead");
      expect(model.parts.find(part => part.id === rope.endAnchorId)?.anchorRole).toBe("fixed-overhead");
    }
    expect(validateCadAssembly(model).some(issue=>issue.severity==="error"&&issue.category==="rope-crossing")).toBe(false);
  });

  it("keeps 2:1 dead-end anchors fixed while moving sheaves follow the full travel course", () => {
    const common = {
      ...input,
      tractionRopeCount: 2,
      tractionRopeDiameterMm: 10,
      tractionRopeSpacingMm: 30,
      tractionRopeMinimumClearanceMm: 15,
      tractionRopeAnchorClearanceMm: 5,
      tractionSheaveDiameterMm: 300,
      tractionSheaveFaceWidthMm: 80,
      tractionSheaveGrooveCount: 2,
      tractionSuspensionRatio: 2 as const,
      tractionRopeAnchorWidthMm: 80,
      tractionRopeAnchorDepthMm: 20,
      tractionRopeAnchorHeightMm: 20,
    };
    const ceilingZ = input.travelMm + input.overheadMm;
    for (const [index, carZ] of [0, 4500, 9000, 13500, 18000].entries()) {
      const counterweightZ = input.travelMm - carZ;
      const model = buildLiftCadModel(common, index + 1, { carZMm: carZ, counterweightZMm: counterweightZ });
      const carPulley = model.parts.find(part=>part.id==="traction-sheave-car")!;
      const counterweightPulley = model.parts.find(part=>part.id==="traction-sheave-counterweight")!;
      expect(carPulley.z).toBeCloseTo(carZ+2200+10,8);
      expect(counterweightPulley.z).toBeCloseTo(counterweightZ+1900+10,8);
      for (const rope of model.paths!) {
        expect(rope.startAnchorRole).toBe("fixed-overhead");
        expect(rope.endAnchorRole).toBe("fixed-overhead");
        const startAnchor = model.parts.find(part=>part.id===rope.startAnchorId)!;
        const endAnchor = model.parts.find(part=>part.id===rope.endAnchorId)!;
        expect(startAnchor.z+startAnchor.height).toBeCloseTo(ceilingZ,8);
        expect(endAnchor.z+endAnchor.height).toBeCloseTo(ceilingZ,8);
      }
      const issues = validateCadAssembly(model);
      expect(issues.some(issue=>issue.severity==="error"&&issue.category==="rope-crossing")).toBe(false);
      expect(issues.filter(issue=>issue.severity==="error"&&issue.category==="rope-interference")).toEqual([]);
    }
  });

  it("rejects rope spacing and sheave face-width combinations that cannot contain the rope set", () => {
    const model = buildLiftCadModel({
      ...input,
      tractionRopeCount: 4,
      tractionRopeDiameterMm: 10,
      tractionRopeSpacingMm: 8,
      tractionRopeMinimumClearanceMm: 10,
      tractionSheaveDiameterMm: 400,
      tractionSheaveFaceWidthMm: 30,
      tractionSheaveGrooveCount: 4,
      tractionSuspensionRatio: 1,
    });
    const issues = validateCadAssembly(model);
    expect(model.ropeLayout?.minimumSurfaceGapMm).toBe(-2);
    expect(model.ropeLayout?.fitsSheaveFace).toBe(false);
    expect(issues.some(issue=>issue.severity==="error"&&issue.category==="rope-crossing")).toBe(true);
    expect(issues.some(issue=>issue.severity==="error"&&issue.message.includes("عرض موردنیاز"))).toBe(true);
  });

  it("checks shaft containment in all three axes, including buffer envelopes and terminal spaces", () => {
    const baseline = buildLiftCadModel(input);
    const shaft = baseline.parts.find(part => part.kind === "shaft")!;
    const bufferOutsidePit = {
      ...baseline,
      parts: baseline.parts.map(part => part.id === "buffer-car" ? { ...part, z: shaft.z - 50, height: 100 } : part),
    };
    expect(validateCadAssembly(bufferOutsidePit).some(issue => issue.category === "shaft-boundary" && issue.partId === "buffer-car" && issue.severity === "error")).toBe(true);

    const carAboveOverhead = {
      ...baseline,
      parts: baseline.parts.map(part => part.id === "car-main" ? { ...part, z: shaft.z + shaft.height - 100, height: 200 } : part),
    };
    expect(validateCadAssembly(carAboveOverhead).some(issue => issue.category === "shaft-boundary" && issue.partId === "car-main")).toBe(true);

    const valid = validateCadAssembly(baseline);
    expect(valid.some(issue => issue.category === "shaft-boundary")).toBe(false);
  });

  it("reports 3D solid interferences with component identities while ignoring intended machine/sheave assembly contact", () => {
    const model = buildLiftCadModel({ ...input, tractionSheaveDiameterMm: 400 });
    const withObstruction = {
      ...model,
      parts: [...model.parts, {
        id: "rope-obstruction", kind: "buffer" as const, name: "Rope obstruction",
        x: model.parts.find(part => part.kind === "car")!.x + 100, y: model.parts.find(part => part.kind === "car")!.y + 100, z: model.parts.find(part => part.kind === "car")!.z + 100, width: 120, depth: 120, height: 300,
        material: "test", editable: true,
      }],
    };
    const issues = validateCadAssembly(withObstruction);
    expect(issues.some(issue => issue.category === "part-interference" && issue.otherPartId === "rope-obstruction")).toBe(true);
    const defaultIssues = validateCadAssembly(model);
    expect(defaultIssues.some(issue => issue.category === "part-interference" && issue.otherPartId === "traction-sheave-drive")).toBe(false);
  });

  it("detects rope-to-solid collisions and rope crossings but exempts intended sheave contact", () => {
    const common = { ...input, tractionRopeCount: 2, tractionRopeDiameterMm: 10, tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 2, tractionSuspensionRatio: 1 as const };
    const model = buildLiftCadModel(common);
    const rope = model.paths?.[0];
    expect(rope).toBeDefined();
    const point = rope!.points[1];
    const obstruction = {
      ...model,
      parts: [...model.parts, {
        id: "rope-block", kind: "buffer" as const, name: "Rope block",
        x: point.x-30, y: point.y-30, z: point.z-30, width: 60, depth: 60, height: 60,
        material: "test", editable: true,
      }],
    };
    expect(validateCadAssembly(obstruction).some(issue => issue.category === "rope-interference" && issue.otherPartId === "rope-block")).toBe(true);
    const crossing = {
      ...model,
      paths: [
        { ...rope!, id: "rope-a", ropeIndex: 1, points: [{x:0,y:0,z:1000},{x:100,y:100,z:1000}] },
        { ...rope!, id: "rope-b", ropeIndex: 2, points: [{x:0,y:100,z:1000},{x:100,y:0,z:1000}] },
      ],
    };
    expect(validateCadAssembly(crossing).some(issue => issue.category === "rope-crossing")).toBe(true);
    const intendedContact = validateCadAssembly(model);
    expect(intendedContact.some(issue => issue.category === "rope-interference" && issue.otherPartId?.includes("sheave"))).toBe(false);
    const tangentMidpoint = {
      x: (rope!.points[0].x + rope!.points[1].x) / 2,
      y: (rope!.points[0].y + rope!.points[1].y) / 2,
      z: (rope!.points[0].z + rope!.points[1].z) / 2,
    };
    const unrelatedSheaveBody = {
      id: "unrelated-sheave-body", kind: "traction-sheave" as const, name: "Unrelated sheave obstacle",
      x: tangentMidpoint.x - 20, y: tangentMidpoint.y - 20, z: tangentMidpoint.z - 20,
      width: 40, depth: 40, height: 40, material: "test", editable: false,
    };
    const withUnrelatedSheave = { ...model, parts: [...model.parts, unrelatedSheaveBody] };
    expect(validateCadAssembly(withUnrelatedSheave).some(issue =>
      issue.category === "rope-interference" && issue.otherPartId === "unrelated-sheave-body"
    )).toBe(true);
  });

  it("omits counterweight geometry for hydraulic lifts and rejects unsupported manual instances", () => {
    const hydraulic = buildLiftCadModel({ ...input, drive: "hydraulic" });
    expect(hydraulic.parts.some(part => part.kind === "counterweight")).toBe(false);
    expect(() => createLibraryPart("counterweight", hydraulic, 99)).toThrow("A counterweight is not part of the supported hydraulic lift configuration.");

    const invalidAssembly = {
      ...hydraulic,
      parts: [...hydraulic.parts, {
        id: "manual-counterweight", kind: "counterweight" as const, name: "Manual counterweight",
        x: 1500, y: 700, z: 0, width: 140, depth: 420, height: 1900,
        material: "not-selected", editable: true,
      }],
    };
    expect(validateCadAssembly(invalidAssembly).some(issue =>
      issue.severity === "error" && issue.partId === "manual-counterweight"
    )).toBe(true);
  });

  it("updates plan, elevation, isometric and DXF outputs from the same model", () => {
    const first = buildLiftCadModel(input);
    const changed = buildLiftCadModel({ ...input, shaftWidthMm: 2000, carWidthMm: 1200 });
    expect(renderCadPlan(first)).not.toBe(renderCadPlan(changed));
    expect(renderCadElevation(first)).toContain("18000 mm");
    expect(renderCadIsometric(first)).toContain("ISOMETRIC MODEL");
    expect(exportCadDxf(first)).toContain("SHAFT");
  });

  it("places the documented Hydronic MHY4 external envelope but warns that its ports remain unresolved", () => {
    const model = buildLiftCadModel({
      ...input, drive: "hydraulic", hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1, hydraulicRopingRatio: 1,
      hydraulicCylinderPlacement: "center", hydraulicPowerUnitCatalogId: "hydronic-mhy4-ev10-3-4",
      hydraulicPowerUnitXmm: 2000, hydraulicPowerUnitYmm: 100,
    });
    expect(model.parts.find(part => part.kind === "hydraulic-power-unit")).toMatchObject({
      x: 2000, y: 100, width: 600, depth: 300, height: 640,
      material: "manufacturer-published-envelope-internal-geometry-unverified",
    });
    expect(validateCadAssembly(model).some(issue => issue.severity === "warning" && issue.message.includes("محل دقیق پورت‌ها"))).toBe(true);
    expect(model.hydraulicJackGeometry?.ports[0]).toMatchObject({
      status: "unresolved-manufacturer-detail", position: null, connector: null,
    });
  });

  it("builds a hydraulic jack envelope and keeps conflicting Blain power-unit dimensions reference-only", () => {
    const hydraulic = buildLiftCadModel({
      ...input,
      drive: "hydraulic",
      hydraulicJackType: "direct-acting",
      hydraulicCylinderCount: 1,
      hydraulicCylinderBoreMm: 100,
      hydraulicRodDiameterMm: 60,
      hydraulicCylinderStrokeMm: 18000,
      hydraulicRopingRatio: 1,
      hydraulicCylinderPlacement: "side",
      hydraulicCylinderXmm: 150,
      hydraulicCylinderYmm: 950,
      hydraulicPowerUnitCatalogId: "blain-pu60",
      hydraulicPowerUnitXmm: 2000,
      hydraulicPowerUnitYmm: 100,
    });
    expect(hydraulic.parts.find(part => part.kind === "hydraulic-cylinder")).toMatchObject({
      x: 100, y: 900, z: -1400, width: 100, depth: 100, height: 18000,
      material: "preliminary-stroke-envelope-not-manufacturer-geometry",
    });
    expect(hydraulic.parts.find(part => part.kind === "hydraulic-power-unit")).toBeUndefined();
    expect(validateCadAssembly(hydraulic).some(issue => issue.severity === "warning" && issue.message.includes("ابعاد منابع"))).toBe(true);
    expect(() => createLibraryPart("hydraulic-power-unit", hydraulic, 100)).toThrow("Select a documented hydraulic power unit");

    expect(hydraulic.parts.some(part => part.kind === "counterweight")).toBe(false);
    expect(hydraulic.bounds.width).toBe(1800);
    expect(renderCadIsometric(hydraulic)).toContain("ISOMETRIC MODEL");
    expect(exportCadDxf(hydraulic)).toContain("HYDRAULIC-CYLINDER");
    expect(validateCadAssembly(hydraulic).filter(issue => issue.severity === "error")).toMatchObject([{ severity: "error", partId: "hydraulic-support" }]);
    const indirect = buildLiftCadModel({
      ...input, drive: "hydraulic", hydraulicJackType: "roped", hydraulicCylinderCount: 1,
      hydraulicCylinderBoreMm: 80, hydraulicRopingRatio: 2, hydraulicCylinderPlacement: "center",
    });
    expect(indirect.parts.find(part => part.kind === "hydraulic-cylinder")?.height).toBe(input.travelMm / 2);
    const catalogJack = buildLiftCadModel({
      ...input, drive: "hydraulic", hydraulicJackType: "direct-acting",
      hydraulicCylinderConstruction: "plunger", hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5",
      hydraulicCylinderCount: 1, hydraulicRopingRatio: 1, hydraulicCylinderPlacement: "center",
    });
    expect(catalogJack.parts.find(part => part.kind === "hydraulic-cylinder")).toMatchObject({ width: 100, depth: 100, height: input.travelMm + 235, material: "manufacturer-dimensioned-partial-not-native-brep" });
    expect(catalogJack.parts.find(part => part.kind === "hydraulic-footplate")).toMatchObject({ x: 750, y: 870, z: -1420, width: 300, depth: 160, height: 20 });
    expect(validateCadAssembly(catalogJack).some(issue => issue.severity === "warning" && issue.message.includes("کلاس پیچ/انکر"))).toBe(true);
    const outOfShaftJack = buildLiftCadModel({ ...input, drive: "hydraulic", hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger", hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1, hydraulicRopingRatio: 1, hydraulicCylinderPlacement: "side", hydraulicCylinderXmm: 100, hydraulicCylinderYmm: 80 });
    expect(validateCadAssembly(outOfShaftJack).some(issue => issue.severity === "error" && issue.partId === "hydraulic-footplate-main")).toBe(true);
  });

  it("validates twin hydraulic jack pairs on both X and Y axes with one footplate and support per jack", () => {
    const buildTwin = (axis: "x" | "y") => buildLiftCadModel({
      ...input, drive: "hydraulic", hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 2, hydraulicRopingRatio: 1,
      hydraulicCylinderPlacement: "twin-side", hydraulicCylinderPairAxis: axis, hydraulicCylinderXmm: 900, hydraulicCylinderYmm: 950, hydraulicCylinderSpacingMm: 500,
      hydraulicCylinderStrokeMm: 18000, hydraulicJackSupportWidthMm: 500, hydraulicJackSupportDepthMm: 360, hydraulicJackSupportThicknessMm: 100,
      hydraulicJackMountingDrawingRef: "manufacturer-mounting-drawing", hydraulicJackStructuralApprovalRef: "structural-approval-ref", hydraulicStructuralCalculationRef: "calc-report", hydraulicReinforcementDrawingRef: "rebar-drawing",
      hydraulicJack1DesignLoadKN: 120, hydraulicJack2DesignLoadKN: 130, hydraulicConcreteStrengthMPa: 30,
      hydraulicAnchorBoltDiameterMm: 12, hydraulicAnchorEmbedmentMm: 100, hydraulicAnchorBoltGrade: "8.8", hydraulicAnchorEdgeDistanceMm: 60, hydraulicAnchorSpacingMm: 100,
      hydraulicAnchorTensionDemandKN: 10, hydraulicAnchorShearDemandKN: 5, hydraulicAnchorTensionCapacityKN: 20, hydraulicAnchorShearCapacityKN: 10,
      hydraulicSupportBearingDemandMPa: 2, hydraulicSupportBearingCapacityMPa: 5,
    });
    for (const axis of ["x","y"] as const) {
      const model = buildTwin(axis);
      const jacks = model.parts.filter(part => part.kind === "hydraulic-cylinder");
      const plates = model.parts.filter(part => part.kind === "hydraulic-footplate");
      const supports = model.parts.filter(part => part.kind === "hydraulic-support");
      expect(jacks).toHaveLength(2);
      expect(plates).toHaveLength(2);
      expect(supports).toHaveLength(2);
      expect(supports.every(support => plates.some(plate => plate.id === support.attachmentPartId))).toBe(true);
      const centers = jacks.map(part => ({x:part.x+part.width/2,y:part.y+part.depth/2}));
      expect(axis==="x" ? Math.abs(centers[0].x-centers[1].x) : Math.abs(centers[0].y-centers[1].y)).toBeCloseTo(500,5);
      expect(axis==="x" ? Math.abs(centers[0].y-centers[1].y) : Math.abs(centers[0].x-centers[1].x)).toBeCloseTo(0,5);
      const audit = auditLiftClearances(model);
      expect(audit.maintenance.status).toBe("review-required");
      expect(audit.maintenance.measurements.filter(item=>item.id.startsWith("hydraulic-support-hydraulic-footplate-")).length).toBe(2);
      expect(validateCadAssembly(model).some(issue=>issue.severity==="error"&&issue.partId.startsWith("hydraulic-support"))).toBe(false);
      const originalSupport=supports[0];
      const shiftedSupport={...model,parts:model.parts.map(part=>part.id===originalSupport.id?{...part,x:part.x+150}:part)};
      expect(validateCadAssembly(shiftedSupport).some(issue=>issue.partId===originalSupport.id&&issue.message.includes("تمام سطح صفحه"))).toBe(true);
      const verticallyDetachedSupport={...model,parts:model.parts.map(part=>part.id===originalSupport.id?{...part,z:part.z-10}:part)};
      expect(validateCadAssembly(verticallyDetachedSupport).some(issue=>issue.partId===originalSupport.id&&issue.message.includes("هم‌تراز"))).toBe(true);
      const detachedFootplate={...model,parts:model.parts.map(part=>part.id===plates[0].id?{...part,attachmentPartId:undefined}:part)};
      expect(validateCadAssembly(detachedFootplate).some(issue=>issue.partId===plates[0].id&&issue.message.includes("دقیقاً به یک جک"))).toBe(true);
      const inadequateAnchor = { ...model, parameters: { ...model.parameters, hydraulicAnchorShearCapacityKN: 1 } };
      expect(auditLiftClearances(inadequateAnchor).maintenance.status).toBe("blocked");
      expect(auditLiftClearances(inadequateAnchor).measurements.find(item=>item.id==="hydraulic-anchor-shear-capacity-margin")?.clearanceMm).toBeLessThan(0);
    }
  });

  it("supports library instances, editable dimensions and assembly-envelope warnings", () => {
    const model = buildLiftCadModel(input);
    const added = createLibraryPart("guide-rail", model, 99);
    const withPart = { ...model, parts: [...model.parts, added] };
    expect(withPart.parts.some((part) => part.id === "guide-rail-99")).toBe(true);

    const moved = editCadPart(withPart, added.id, { x: 5000, width: 90 });
    expect(moved.parts.find((part) => part.id === added.id)?.width).toBe(90);
    expect(validateCadAssembly(moved).some((issue) => issue.partId === added.id && issue.severity === "error" && issue.category === "shaft-boundary")).toBe(true);
    expect(renderCadPlan(moved)).not.toBe(renderCadPlan(withPart));
  });
});


describe("Hydronic MINI 80x5 source-backed geometry and hydraulic port gating", () => {
  const hydraulicInput = {
    system: "passenger" as const, drive: "hydraulic" as const, floors: 6, travelMm: 18000, ratedPersons: 8,
    carWidthMm: 1100, carDepthMm: 1400, shaftWidthMm: 1800, shaftDepthMm: 1900, doorWidthMm: 800,
    pitMm: 1400, overheadMm: 4200, speedMs: 1, carMassKg: 900, balanceFactor: 0.45, efficiency: 0.8,
    hydraulicJackType: "direct-acting" as const, hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5",
    hydraulicCylinderCount: 1, hydraulicCylinderStrokeMm: 18000, hydraulicRopingRatio: 1 as const,
    hydraulicCylinderXmm: 900, hydraulicCylinderYmm: 950,
  };

  it("reconstructs only documented 80x5 dimensions and marks the lower pressure port unresolved", () => {
    const geometry = buildHydronicMini80x5Geometry(hydraulicInput);
    expect(geometry).toMatchObject({
      manufacturer: "Hydronic Lift", designation: "MINI 80x5", sourceDocument: "HL 10.01",
      sourceRevision: "Rev.08", geometryStatus: "drawing-reconstructed-partial",
      strokeMm: 18000, overallLengthMm: 18235, maxStaticPressureMPa: 5, dampingStrokeMm: 35,
    });
    expect(geometry?.features.find(feature => feature.id === "mini80x5-cylinder-shell")?.dimensions).toMatchObject({ outerDiameterMm: 100, wallThicknessMm: 5 });
    expect(geometry?.features.find(feature => feature.id === "mini80x5-ram")?.dimensions).toMatchObject({ diameterMm: 80, effectiveAreaMm2: 5027 });
    expect(geometry?.features.find(feature => feature.id === "mini80x5-foot-plate")?.dimensions).toMatchObject({ lengthMm: 300, widthMm: 160, thicknessMm: 20, holeSpacingXmm: 250, holeSpacingYmm: 110, mountingHoleDiameterMm: 22, centerHoleDiameterMm: 25 });
    expect(geometry?.features.filter(feature => feature.kind === "mounting-hole")).toHaveLength(4);
    expect(geometry?.ports[0]).toMatchObject({ position: null, connector: null, status: "unresolved-manufacturer-detail" });
  });

  it("blocks hydraulic pipe routing until real documented port IDs and hose dimensions are supplied", () => {
    const route = {
      id: "pressure-line-1", service: "pressure" as const, fromPortId: "mini80x5-pressure-inlet", toPortId: "power-unit-pressure-outlet",
      innerDiameterMm: 12, outerDiameterMm: 18, minimumBendRadiusMm: 80, workingPressureBar: 50, ratedWorkingPressureBar: 100,
      designFlowLMin: 12, ratedFlowMinLMin: 5, ratedFlowMaxLMin: 20,
      centerline: [{x:0,y:0,z:0},{x:100,y:0,z:0}], specificationEvidence: "manufacturer-datasheet" as const,
      hoseManufacturer: "Test Manufacturer", hosePartNumber: "TEST-HOSE-01",
      specificationReference: "TEST-HOSE-DATASHEET", specificationRevision: "TEST-REV-1",
      sourceConfigurationKey: hydraulicConfigurationKey(hydraulicInput),
    };
    const geometry = buildHydronicMini80x5Geometry(hydraulicInput)!;
    const jackPort = geometry.ports[0];
    const powerUnitPort: HydraulicPortReference = {
      id: "power-unit-pressure-outlet", ownerPartId: "hydraulic-power-unit-main", position: {x:100,y:0,z:0}, connector: "G1/2",
      status: "verified-manufacturer-detail", evidence: "approved-project-drawing",
      sourceDocument: "TEST-POWER-UNIT-DRAWING", sourceRevision: "TEST-REV-1",
      sourceConfigurationKey: hydraulicConfigurationKey(hydraulicInput),
    };
    const unresolvedPorts = new Map<string, HydraulicPortReference>([
      [jackPort.id, jackPort], [powerUnitPort.id, powerUnitPort],
    ]);
    expect(validateHydraulicPipeRoute(route, unresolvedPorts).some(issue =>
      issue.severity === "error" && issue.message.includes("مختصات و مشخصات اتصال تأییدشده"),
    )).toBe(true);

    const hypotheticallyVerifiedJackPort: HydraulicPortReference = {
      ...jackPort, position: {x:0,y:0,z:0}, connector: "manufacturer-confirmed-port",
      status: "verified-manufacturer-detail", evidence: "manufacturer-datasheet",
      sourceDocument: "TEST-JACK-PORT-DATASHEET", sourceRevision: "TEST-REV-1",
    };
    const verifiedPorts = new Map<string, HydraulicPortReference>([
      [hypotheticallyVerifiedJackPort.id, hypotheticallyVerifiedJackPort], [powerUnitPort.id, powerUnitPort],
    ]);
    expect(validateHydraulicPipeRoute({ ...route, designFlowLMin: undefined }, verifiedPorts).some(issue =>
      issue.severity === "error" && issue.message.includes("دبی طراحی مدار"),
    )).toBe(true);
    expect(validateHydraulicPipeRoute(route, verifiedPorts)).toEqual([]);
    expect(validateHydraulicPipeRoute({ ...route, designFlowLMin: 25 }, verifiedPorts).some(issue =>
      issue.severity === "error" && issue.message.includes("خارج از بازه دبی مجاز"),
    )).toBe(true);
  });

  it("rejects sampled hydraulic hose bends below the documented minimum radius", () => {
    const sourceConfigurationKey = hydraulicConfigurationKey(hydraulicInput);
    const geometry = buildHydronicMini80x5Geometry(hydraulicInput)!;
    const jackPort: HydraulicPortReference = {
      ...geometry.ports[0], position: { x: 0, y: 0, z: 0 }, connector: "test-verified-connector",
      status: "verified-manufacturer-detail", evidence: "manufacturer-datasheet",
      sourceDocument: "TEST-JACK-PORT-DATASHEET", sourceRevision: "TEST-REV-1", sourceConfigurationKey,
    };
    const powerUnitPort: HydraulicPortReference = {
      id: "power-unit-pressure-outlet", ownerPartId: "hydraulic-power-unit-main", position: { x: 100, y: 0, z: 0 }, connector: "test-verified-connector",
      status: "verified-manufacturer-detail", evidence: "manufacturer-datasheet",
      sourceDocument: "TEST-POWER-UNIT-DATASHEET", sourceRevision: "TEST-REV-1", sourceConfigurationKey,
    };
    const ports = new Map<string, HydraulicPortReference>([[jackPort.id, jackPort], [powerUnitPort.id, powerUnitPort]]);
    const route = {
      id: "sampled-bend-route", service: "pressure" as const,
      fromPortId: jackPort.id, toPortId: powerUnitPort.id,
      innerDiameterMm: 10, outerDiameterMm: 14, minimumBendRadiusMm: 80, workingPressureBar: 50,
      centerline: [{ x: 0, y: 0, z: 0 }, { x: 50, y: 50, z: 0 }, { x: 100, y: 0, z: 0 }],
      specificationEvidence: "manufacturer-datasheet" as const,
      hoseManufacturer: "Test Manufacturer", hosePartNumber: "TEST-HOSE-01",
      specificationReference: "TEST-HOSE-DATASHEET", specificationRevision: "TEST-REV-1",
      ratedWorkingPressureBar: 100, sourceConfigurationKey,
    };
    expect(validateHydraulicPipeRoute(route, ports).some(issue => issue.message.includes("شعاع خم نمونه‌برداری‌شده"))).toBe(true);
    expect(validateHydraulicPipeRoute({ ...route, minimumBendRadiusMm: 40 }, ports).some(issue =>
      issue.message.includes("شعاع خم نمونه‌برداری‌شده"),
    )).toBe(false);
  });

  it("detects crossing hydraulic hoses and exempts only their shared-port connection zone", () => {
    const model = buildLiftCadModel(hydraulicInput);
    const sourceConfigurationKey = hydraulicConfigurationKey(hydraulicInput);
    const port = (id: string, position: { x: number; y: number; z: number }): HydraulicPortReference => ({
      id, ownerPartId: "hydraulic-power-unit-main", position, connector: "test-verified-connector",
      status: "verified-manufacturer-detail", evidence: "manufacturer-datasheet",
      sourceDocument: "TEST-PORT-DRAWING", sourceRevision: "TEST-REV-1", sourceConfigurationKey,
    });
    const route = (id: string, fromPortId: string, toPortId: string, centerline: { x: number; y: number; z: number }[]) => ({
      id, service: "pressure" as const, fromPortId, toPortId,
      innerDiameterMm: 10, outerDiameterMm: 14, minimumBendRadiusMm: 50, workingPressureBar: 50, ratedWorkingPressureBar: 100,
      centerline, specificationEvidence: "manufacturer-datasheet" as const,
      hoseManufacturer: "Test Manufacturer", hosePartNumber: "TEST-HOSE-01",
      specificationReference: "TEST-HOSE-DATASHEET", specificationRevision: "TEST-REV-1", sourceConfigurationKey,
    });
    model.hydraulicPortReferences = [
      port("cross-a-start", { x: 5000, y: 5000, z: 50000 }),
      port("cross-a-end", { x: 5100, y: 5100, z: 50000 }),
      port("cross-b-start", { x: 5000, y: 5100, z: 50000 }),
      port("cross-b-end", { x: 5100, y: 5000, z: 50000 }),
    ];
    model.hydraulicPipeRoutes = [
      route("crossing-route-a", "cross-a-start", "cross-a-end", [
        { x: 5000, y: 5000, z: 50000 }, { x: 5100, y: 5100, z: 50000 },
      ]),
      route("crossing-route-b", "cross-b-start", "cross-b-end", [
        { x: 5000, y: 5100, z: 50000 }, { x: 5100, y: 5000, z: 50000 },
      ]),
    ];
    const crossingIssues = validateCadAssembly(model).filter(issue =>
      issue.category === "hydraulic-pipe-interference" && issue.partId === "crossing-route-a" && issue.otherPartId === "crossing-route-b",
    );
    expect(crossingIssues).toHaveLength(1);

    model.hydraulicPortReferences = [
      port("shared-pressure-port", { x: 5000, y: 5000, z: 50000 }),
      port("shared-route-a-end", { x: 5100, y: 5000, z: 50000 }),
      port("shared-route-b-end", { x: 5000, y: 5100, z: 50000 }),
    ];
    model.hydraulicPipeRoutes = [
      route("shared-route-a", "shared-pressure-port", "shared-route-a-end", [
        { x: 5000, y: 5000, z: 50000 }, { x: 5100, y: 5000, z: 50000 },
      ]),
      route("shared-route-b", "shared-pressure-port", "shared-route-b-end", [
        { x: 5000, y: 5000, z: 50000 }, { x: 5000, y: 5100, z: 50000 },
      ]),
    ];
    const sharedPortIssues = validateCadAssembly(model).filter(issue =>
      issue.category === "hydraulic-pipe-interference" &&
      ((issue.partId === "shared-route-a" && issue.otherPartId === "shared-route-b") ||
       (issue.partId === "shared-route-b" && issue.otherPartId === "shared-route-a")),
    );
    expect(sharedPortIssues).toHaveLength(0);
  });

  it("detects hydraulic hose centerline interference with CAD equipment envelopes", () => {
    const model = buildLiftCadModel(hydraulicInput);
    model.parts.push({
      id: "hydraulic-hose-obstacle", kind: "buffer", name: "test obstacle",
      x: 100, y: 100, z: 100, width: 100, depth: 100, height: 100,
      material: "test", editable: false,
    });
    const sourceConfigurationKey = hydraulicConfigurationKey(hydraulicInput);
    model.hydraulicPortReferences = [
      { id: "route-start", ownerPartId: "hydraulic-mini80x5-cylinder-shell", position: {x:0,y:150,z:150}, connector: "test", status: "verified-manufacturer-detail", evidence: "approved-project-drawing", sourceDocument: "TEST-ROUTE-PORT-DRAWING", sourceRevision: "TEST-REV-1", sourceConfigurationKey },
      { id: "route-end", ownerPartId: "hydraulic-power-unit-main", position: {x:300,y:150,z:150}, connector: "test", status: "verified-manufacturer-detail", evidence: "approved-project-drawing", sourceDocument: "TEST-ROUTE-PORT-DRAWING", sourceRevision: "TEST-REV-1", sourceConfigurationKey },
    ];
    model.hydraulicPipeRoutes = [{
      id: "test-pressure-route", service: "pressure", fromPortId: "route-start", toPortId: "route-end",
      innerDiameterMm: 10, outerDiameterMm: 20, minimumBendRadiusMm: 60, workingPressureBar: 50, ratedWorkingPressureBar: 100,
      centerline: [{x:0,y:150,z:150},{x:300,y:150,z:150}],
      specificationEvidence: "manufacturer-datasheet", hoseManufacturer: "Test Manufacturer", hosePartNumber: "TEST-HOSE-01",
      specificationReference: "TEST-HOSE-DATASHEET", specificationRevision: "TEST-REV-1", sourceConfigurationKey,
    }];
    expect(validateCadAssembly(model).some(issue =>
      issue.category === "hydraulic-pipe-interference" && issue.otherPartId === "hydraulic-hose-obstacle",
    )).toBe(true);
  });
});
