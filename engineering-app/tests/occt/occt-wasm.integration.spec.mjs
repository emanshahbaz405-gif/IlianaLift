import { test, expect } from "./node_modules/@playwright/test/index.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const closeTo = (actual, expected, tolerance) =>
  Number.isFinite(Number(actual)) && Math.abs(Number(actual) - expected) <= tolerance;

test("real OCCT WASM BREP, Boolean, Fillet, Shell, Loft, topology and contact matrix", async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  await page.goto("/");

  const records = [];
  const failures = [];
  const brepArtifacts = {};

  const runWorker = async (payload) => page.evaluate((request) => new Promise((resolve) => {
    const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(value);
    };
    const timer = setTimeout(() => finish({ type: "test-timeout", message: "OCCT worker response timed out after 90 seconds" }), 90_000);
    worker.onmessage = (event) => finish(event.data);
    worker.onerror = (event) => finish({ type: "worker-error", message: event.message || "Unknown worker error" });
    worker.onmessageerror = () => finish({ type: "worker-message-error", message: "Worker response could not be cloned" });
    worker.postMessage(request);
  }), payload);

  const summarize = (value) => {
    if (!value || typeof value !== "object") return value;
    const topology = value.topology || {};
    const identity = value.topologyIdentity || {};
    return {
      type: value.type,
      message: value.message,
      thrown: value.thrown,
      valid: value.valid,
      shapeType: value.shapeType,
      volumeMm3: value.volumeMm3,
      surfaceAreaMm2: value.surfaceAreaMm2,
      boundingBoxMm: value.boundingBoxMm,
      topology,
      faceHashCount: identity.faceHashes?.length ?? null,
      edgeHashCount: identity.edgeHashes?.length ?? null,
      vertexHashCount: identity.vertexHashes?.length ?? null,
      topologyEvolutionRecords: Array.isArray(value.topologyEvolution) ? value.topologyEvolution.length : null,
      topologyEvolution: value.topologyEvolution,
      elapsedMs: value.elapsedMs,
      checkedPairs: value.checkedPairs,
      volumeToleranceMm3: value.volumeToleranceMm3,
      distanceToleranceMm: value.distanceToleranceMm,
      results: value.results,
      pairDiagnostics: value.pairDiagnostics,
      brepLength: typeof value.brep === "string" ? value.brep.length : null,
      positionCount: value.positions?.length ?? null,
      normalCount: value.normals?.length ?? null,
      indexCount: value.indices?.length ?? null,
      first: value.first,
      second: value.second,
      staleCount: value.staleCount,
      staleAfterReplay: value.staleAfterReplay,
      error: value.error,
      stepLength: typeof value.step === "string" ? value.step.length : null,
      partCount: Array.isArray(value.parts) ? value.parts.length : null,
      partCenters: Array.isArray(value.parts) ? value.parts.map(part => part.centerOfMass) : null,
    };
  };

  const record = (name, input, expected, actual, passed, extra = {}) => {
    const entry = { name, input, expected, actual: summarize(actual), passed, ...extra };
    records.push(entry);
    if (!passed) failures.push(entry);
    return actual;
  };

  const execute = async (name, input, expected, action, validate) => {
    try {
      const actual = await action();
      return record(name, input, expected, actual, validate(actual));
    } catch (error) {
      return record(name, input, expected, { thrown: String(error) }, false);
    }
  };

  const isSolidResult = (result, expectedType) =>
    result?.type === expectedType &&
    result.valid === true &&
    Number.isFinite(Number(result.volumeMm3)) &&
    Number(result.volumeMm3) > 0 &&
    typeof result.brep === "string" &&
    result.brep.length > 100 &&
    Number(result.positions?.length) > 0 &&
    result.normals?.length === result.positions?.length &&
    Number(result.indices?.length) > 0 &&
    (result.topology?.solid ?? 0) >= 1;

  let box;
  box = await execute(
    "reference-box-generation",
    { type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 10, height: 10 } },
    { valid: true, volumeMm3: 1000, surfaceAreaMm2: 600, solids: 1, faces: 6, edges: 12, vertices: 8 },
    () => runWorker({ type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 10, height: 10 } }),
    (result) => isSolidResult(result, "occt-primitive-result") &&
      closeTo(result.volumeMm3, 1000, 0.001) &&
      closeTo(result.surfaceAreaMm2, 600, 0.001) &&
      result.topology?.solid === 1 && result.topology?.face === 6 &&
      result.topology?.edge === 12 && result.topology?.vertex === 8,
  );
  if (!isSolidResult(box, "occt-primitive-result")) {
    const report = { engine: "occt-wasm@5.27.0", browser: await page.evaluate(() => navigator.userAgent), records, failures };
    const dir = testInfo.outputPath("occt");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "report.json"), JSON.stringify(report, null, 2));
    expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
    return;
  }
  brepArtifacts["box-10mm.brep"] = box.brep;

  const c13tPin = await execute(
    "donghua-c13t-pin-maximum-envelope",
    { type: "primitive-solid", primitive: "cylinder", parameters: { radius: 14.29 / 2, height: 45, origin: { x: 0, y: 0, z: 0 } } },
    { valid: true, volumeMm3: Math.PI * (14.29 / 2) ** 2 * 45, diameterMm: 14.29, maximumLengthMm: 45 },
    () => runWorker({ type: "primitive-solid", primitive: "cylinder", parameters: { radius: 14.29 / 2, height: 45, origin: { x: 0, y: 0, z: 0 } } }),
    result => isSolidResult(result, "occt-primitive-result") &&
      closeTo(result.volumeMm3, Math.PI * (14.29 / 2) ** 2 * 45, 0.02) &&
      Number(result.topology?.solid) === 1,
  );
  if (isSolidResult(c13tPin, "occt-primitive-result")) {
    brepArtifacts["donghua-c13t-pin-d2max-lmax.brep"] = c13tPin.brep;
  }


  const sketchCases = [
    {
      name: "sketch-circle-extrusion-native-arc",
      sketch: { id: "circle-sketch", name: "Circle profile", plane: "XY", entities: [{ id: "circle-profile", kind: "circle", points: [{ x: 0, y: 0 }], radius: 5, closed: true }], constraints: [] },
      expectedVolume: Math.PI * 25 * 10,
      tolerance: 0.01,
    },
    {
      name: "sketch-arc-extrusion-native-curve",
      sketch: { id: "arc-sketch", name: "Semicircle profile", plane: "XY", entities: [{ id: "arc-profile", kind: "arc", points: [{ x: 0, y: 0 }], radius: 5, startAngleRad: 0, endAngleRad: Math.PI, closed: true }], constraints: [] },
      expectedVolume: Math.PI * 25 / 2 * 10,
      tolerance: 0.02,
    },
    {
      name: "sketch-weighted-nurbs-extrusion-native-curve",
      sketch: { id: "nurbs-sketch", name: "Rational quarter-circle profile", plane: "XY", entities: [{ id: "nurbs-profile", kind: "spline", points: [{ x: 5, y: 0 }, { x: 5, y: 5 }, { x: 0, y: 5 }], degree: 2, knots: [0, 0, 0, 1, 1, 1], weights: [1, Math.SQRT1_2, 1], closed: true }], constraints: [] },
      expectedVolume: (Math.PI * 25 / 4 - 25 / 2) * 10,
      tolerance: 0.05,
    },
  ];
  for (const item of sketchCases) {
    const result = await execute(
      item.name,
      { type: "build-sketch-solid", sketchId: item.sketch.id, operation: "extrude", depthMm: 10 },
      { valid: true, volumeMm3: item.expectedVolume, sourceCurve: "native OCCT curve, not sampled polyline" },
      () => runWorker({ type: "build-sketch-solid", sketch: item.sketch, operation: "extrude", depthMm: 10 }),
      value => isSolidResult(value, "occt-solid-result") && closeTo(value.volumeMm3, item.expectedVolume, item.tolerance),
    );
    if (result?.brep) brepArtifacts[item.name + ".brep"] = result.brep;
  }

  const revolveSketch = {
    id: "revolve-torus-sketch",
    name: "Circular revolve profile",
    plane: "XY",
    entities: [{ id: "revolve-circle", kind: "circle", points: [{ x: 5, y: 0 }], radius: 2, closed: true }],
    constraints: [],
  };
  await execute(
    "sketch-revolve-full-turn-native-brep",
    { type: "build-sketch-solid", operation: "revolve", revolveAngleDeg: 360, sourceSketch: revolveSketch.id },
    { valid: true, volumeMm3: 40 * Math.PI * Math.PI },
    () => runWorker({ type: "build-sketch-solid", sketch: revolveSketch, operation: "revolve", revolveAngleDeg: 360 }),
    result => isSolidResult(result, "occt-solid-result") && closeTo(result.volumeMm3, 40 * Math.PI * Math.PI, 0.1),
  );

  await execute(
    "sketch-revolve-half-turn-native-brep",
    { type: "build-sketch-solid", operation: "revolve", revolveAngleDeg: 180 },
    { valid: true, volumeMm3: 20 * Math.PI * Math.PI },
    () => runWorker({ type: "build-sketch-solid", sketch: revolveSketch, operation: "revolve", revolveAngleDeg: 180 }),
    result => isSolidResult(result, "occt-solid-result") && closeTo(result.volumeMm3, 20 * Math.PI * Math.PI, 0.1),
  );

  const sweepSketch = {
    id: "sweep-profile-sketch",
    name: "Sweep circular profile",
    plane: "XY",
    offsetMm: 0,
    entities: [{ id: "sweep-circle", kind: "circle", points: [{ x: 0, y: 0 }], radius: 2, closed: true }],
    constraints: [],
  };
  await execute(
    "sketch-sweep-straight-path-native-brep",
    { type: "sweep-solid", sourceSketch: sweepSketch.id, pathLengthMm: 10 },
    { valid: true, volumeMm3: Math.PI * 4 * 10 },
    () => runWorker({ type: "sweep-solid", profile: sweepSketch.entities[0], profilePlane: "XY", profileOffsetMm: 0, path: [{x:0,y:0,z:0},{x:0,y:0,z:10}] }),
    result => isSolidResult(result, "occt-sweep-result") && closeTo(result.volumeMm3, Math.PI * 4 * 10, 0.05),
  );

  const sweepReplay = await execute(
    "feature-graph-sweep-replay-uses-edited-source-profile",
    { sourceSketch: sweepSketch.id, initialRadius: 2, editedRadius: 3, pathLengthMm: 10 },
    { initialVolumeMm3: Math.PI * 4 * 10, editedVolumeMm3: Math.PI * 9 * 10, staleDependencyDetected: true, provenanceRefreshed: true },
    () => page.evaluate(async () => {
      const model = await import("/src/engineering/engineeringProjectModel.tsx");
      const graph = await import("/src/engineering/cadFeatureGraph.ts");
      const executorModule = await import("/src/engineering/occtFeatureExecutor.ts");
      const sourceSketch = {
        id: "sweep-source", name: "Sweep replay profile", plane: "XY", offsetMm: 0,
        entities: [{ id: "sweep-profile", kind: "circle", points: [{x:0,y:0}], radius: 2, closed: true }],
        constraints: [],
      };
      let project = model.updateEngineeringSketches(model.createEngineeringProject("elevator", "OCCT sweep replay fixture"), [sourceSketch]);
      const snapshot = {
        id: "sweep-replay-solid", kind: "cad-solid", name: "Sweep replay solid",
        x: 0, y: 0, z: 0, width: 4, depth: 4, height: 10,
        material: "test", editable: true,
      };
      const operationParameters = {
        profile: sourceSketch.entities[0], profilePlane: "XY", profileOffsetMm: 0,
        path: [{x:0,y:0,z:0},{x:0,y:0,z:10}], sourceSketchId: sourceSketch.id,
      };
      project = {
        ...project, additionalParts: [snapshot],
        featureHistory: [{
          id: "feature-sweep-replay", operation: "sweep-solid", label: "Sketch-driven sweep",
          outputPartId: snapshot.id, inputPartIds: [], sourceSketchIds: [sourceSketch.id],
          sourceSketchRevisions: { [sourceSketch.id]: 1 },
          parameters: { recordVersion: 1, workerType: "sweep-solid", sourceSketchId: sourceSketch.id, operationParameters, partSnapshot: snapshot },
          createdAt: "2026-12-21T00:00:00.000Z", status: "active",
        }],
      };
      const first = await graph.recomputeEngineeringFeatureGraph(project, executorModule.createOcctFeatureExecutor(project));
      const firstPart = first.parts.find(part => part.id === snapshot.id);
      const changedSketch = { ...sourceSketch, entities: [{ ...sourceSketch.entities[0], radius: 3 }] };
      const edited = model.updateEngineeringSketches(project, [changedSketch]);
      const staleCount = graph.buildEngineeringFeatureGraph(edited).staleSketches.length;
      const second = await graph.recomputeEngineeringFeatureGraph(edited, executorModule.createOcctFeatureExecutor(edited));
      const secondPart = second.parts.find(part => part.id === snapshot.id);
      const committed = model.updateEngineeringFeatureOutputs(edited, second.parts, second.completed);
      return {
        type: "feature-replay-diagnostics",
        first: { rolledBack: first.rolledBack, completed: first.completed, failed: first.failed, volumeMm3: firstPart?.occtMesh?.volumeMm3 },
        staleCount,
        second: { rolledBack: second.rolledBack, completed: second.completed, failed: second.failed, volumeMm3: secondPart?.occtMesh?.volumeMm3 },
        staleAfterReplay: graph.buildEngineeringFeatureGraph(committed).staleSketches.length,
      };
    }),
    result => !result.first?.rolledBack && result.first?.completed?.includes("feature-sweep-replay") &&
      closeTo(result.first?.volumeMm3, Math.PI * 4 * 10, 0.05) &&
      result.staleCount === 1 &&
      !result.second?.rolledBack && result.second?.completed?.includes("feature-sweep-replay") &&
      closeTo(result.second?.volumeMm3, Math.PI * 9 * 10, 0.08) &&
      result.staleAfterReplay === 0,
  );

  await execute(
    "feature-graph-extrusion-replay-uses-edited-source-sketch",
    { sourceSketch: "extrusion-replay-source", initialWidthMm: 10, editedWidthMm: 20, depthMm: 10 },
    { initialVolumeMm3: 1000, editedVolumeMm3: 2000, staleDependencyDetected: true, provenanceRefreshed: true },
    () => page.evaluate(async () => {
      const model = await import("/src/engineering/engineeringProjectModel.tsx");
      const graph = await import("/src/engineering/cadFeatureGraph.ts");
      const executorModule = await import("/src/engineering/occtFeatureExecutor.ts");
      const sourceSketch = {
        id: "extrusion-replay-source", name: "Parametric extrusion source", plane: "XY", offsetMm: 0,
        entities: [{ id: "extrusion-profile", kind: "polyline", points: [{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}], closed: true }],
        constraints: [],
      };
      let project = model.updateEngineeringSketches(model.createEngineeringProject("elevator", "OCCT extrusion replay fixture"), [sourceSketch]);
      const snapshot = {
        id: "extrusion-replay-solid", kind: "cad-solid", name: "Sketch extrusion",
        x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
        material: "test", editable: true,
      };
      project = {
        ...project, additionalParts: [snapshot],
        featureHistory: [{
          id: "feature-extrusion-replay", operation: "build-sketch-solid", label: "Sketch extrusion",
          outputPartId: snapshot.id, inputPartIds: [], sourceSketchIds: [sourceSketch.id],
          sourceSketchRevisions: { [sourceSketch.id]: 1 },
          parameters: {
            recordVersion: 1, workerType: "build-sketch-solid", sourceSketchId: sourceSketch.id,
            operationParameters: { operation: "extrude", depthMm: 10, sourceSketchId: sourceSketch.id },
            partSnapshot: snapshot,
          },
          createdAt: "2026-12-21T00:00:00.000Z", status: "active",
        }],
      };
      const first = await graph.recomputeEngineeringFeatureGraph(project, executorModule.createOcctFeatureExecutor(project));
      const firstPart = first.parts.find(part => part.id === snapshot.id);
      const changedSketch = { ...sourceSketch, entities: [{ ...sourceSketch.entities[0], points: [{x:0,y:0},{x:20,y:0},{x:20,y:10},{x:0,y:10}] }] };
      const edited = model.updateEngineeringSketches(project, [changedSketch]);
      const staleCount = graph.buildEngineeringFeatureGraph(edited).staleSketches.length;
      const second = await graph.recomputeEngineeringFeatureGraph(edited, executorModule.createOcctFeatureExecutor(edited));
      const secondPart = second.parts.find(part => part.id === snapshot.id);
      const committed = model.updateEngineeringFeatureOutputs(edited, second.parts, second.completed);
      return {
        type: "feature-replay-diagnostics",
        first: { rolledBack: first.rolledBack, completed: first.completed, failed: first.failed, volumeMm3: firstPart?.occtMesh?.volumeMm3 },
        staleCount,
        second: { rolledBack: second.rolledBack, completed: second.completed, failed: second.failed, volumeMm3: secondPart?.occtMesh?.volumeMm3 },
        staleAfterReplay: graph.buildEngineeringFeatureGraph(committed).staleSketches.length,
      };
    }),
    result => !result.first?.rolledBack && result.first?.completed?.includes("feature-extrusion-replay") &&
      closeTo(result.first?.volumeMm3, 1000, 0.05) &&
      result.staleCount === 1 &&
      !result.second?.rolledBack && result.second?.completed?.includes("feature-extrusion-replay") &&
      closeTo(result.second?.volumeMm3, 2000, 0.08) &&
      result.staleAfterReplay === 0,
  );

  await execute(
    "feature-graph-loft-replay-uses-current-section-sketches",
    { sectionSketches: 2, initialVolumeMm3: 1000, editedVolumeMm3: 1500, staleDependencyDetected: true, provenanceRefreshed: true },
    { valid: true, sourceDriven: true },
    () => page.evaluate(async () => {
      const model = await import("/src/engineering/engineeringProjectModel.tsx");
      const graph = await import("/src/engineering/cadFeatureGraph.ts");
      const executorModule = await import("/src/engineering/occtFeatureExecutor.ts");
      const section = (id, offsetMm, widthMm) => ({
        id, name: "Loft section " + id, plane: "XY", offsetMm,
        entities: [{ id: id + "-outer", kind: "polyline", points: [{x:0,y:0},{x:widthMm,y:0},{x:widthMm,y:10},{x:0,y:10}], closed: true }],
        constraints: [],
      });
      const base = section("loft-base", 0, 10);
      const top = section("loft-top", 10, 10);
      let project = model.updateEngineeringSketches(model.createEngineeringProject("elevator", "OCCT Loft replay fixture"), [base, top]);
      const snapshot = {
        id: "loft-replay-solid", kind: "cad-solid", name: "Sketch-driven Loft",
        x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
        material: "test", editable: true,
      };
      project = {
        ...project, additionalParts: [snapshot],
        featureHistory: [{
          id: "feature-loft-replay", operation: "loft-solid", label: "Sketch-driven Loft",
          outputPartId: snapshot.id, inputPartIds: [], sourceSketchIds: [base.id, top.id],
          sourceSketchRevisions: { [base.id]: 1, [top.id]: 1 },
          parameters: {
            recordVersion: 1, workerType: "loft-solid",
            operationParameters: { sectionSketchIds: [base.id, top.id], ruled: false },
            partSnapshot: snapshot,
          },
          createdAt: "2026-12-21T00:00:00.000Z", status: "active",
        }],
      };
      const first = await graph.recomputeEngineeringFeatureGraph(project, executorModule.createOcctFeatureExecutor(project));
      const firstPart = first.parts.find(part => part.id === snapshot.id);
      const editedTop = section("loft-top", 10, 20);
      const edited = model.updateEngineeringSketches(project, [base, editedTop]);
      const staleCount = graph.buildEngineeringFeatureGraph(edited).staleSketches.length;
      const second = await graph.recomputeEngineeringFeatureGraph(edited, executorModule.createOcctFeatureExecutor(edited));
      const secondPart = second.parts.find(part => part.id === snapshot.id);
      const committed = model.updateEngineeringFeatureOutputs(edited, second.parts, second.completed);
      return {
        type: "feature-replay-diagnostics",
        first: { rolledBack: first.rolledBack, completed: first.completed, failed: first.failed, volumeMm3: firstPart?.occtMesh?.volumeMm3 },
        staleCount,
        second: { rolledBack: second.rolledBack, completed: second.completed, failed: second.failed, volumeMm3: secondPart?.occtMesh?.volumeMm3 },
        staleAfterReplay: graph.buildEngineeringFeatureGraph(committed).staleSketches.length,
      };
    }),
    result => !result.first?.rolledBack && result.first?.completed?.includes("feature-loft-replay") &&
      closeTo(result.first?.volumeMm3, 1000, 0.1) &&
      result.staleCount === 1 &&
      !result.second?.rolledBack && result.second?.completed?.includes("feature-loft-replay") &&
      closeTo(result.second?.volumeMm3, 1500, 0.15) &&
      result.staleAfterReplay === 0,
  );

  const nestedHoleSketch = {
    id: "outer-with-hole",
    name: "Outer profile with one inner hole",
    plane: "XY",
    entities: [
      { id: "outer-square", kind: "polyline", points: [{x:0,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}], closed: true },
      { id: "inner-circle", kind: "circle", points: [{x:10,y:10}], radius: 2, closed: true },
    ],
    constraints: [],
  };
  const sketchWithHole = await execute(
    "sketch-extrusion-with-contained-hole",
    { type: "build-sketch-solid", profileLoops: 2, depthMm: 10 },
    { valid: true, volumeMm3: (400 - Math.PI * 4) * 10 },
    () => runWorker({ type: "build-sketch-solid", sketch: nestedHoleSketch, operation: "extrude", depthMm: 10 }),
    result => isSolidResult(result, "occt-solid-result") && closeTo(result.volumeMm3, (400 - Math.PI * 4) * 10, 0.05),
  );
  if (sketchWithHole?.brep) brepArtifacts["sketch-square-with-circular-hole.brep"] = sketchWithHole.brep;

  const disjointSketch = {
    id: "disjoint-outer-profiles",
    name: "Two disjoint outer profiles",
    plane: "XY",
    entities: [
      { id: "large-square", kind: "polyline", points: [{x:0,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}], closed: true },
      { id: "separate-square", kind: "polyline", points: [{x:30,y:0},{x:40,y:0},{x:40,y:10},{x:30,y:10}], closed: true },
    ],
    constraints: [],
  };
  await execute(
    "sketch-rejects-disjoint-outer-profiles-explicitly",
    { type: "build-sketch-solid", profileLoops: 2, expected: "explicit unsupported-profile diagnostic" },
    { error: "disjoint profiles are rejected rather than silently interpreted as a hole" },
    () => runWorker({ type: "build-sketch-solid", sketch: disjointSketch, operation: "extrude", depthMm: 10 }),
    result => result?.type === "occt-solid-error" && String(result.message||"").includes("پروفیل‌های جدا"),
  );

  const bowtieSketch = {
    id: "self-intersecting-profile",
    name: "Bow-tie self intersection",
    plane: "XY",
    entities: [{ id: "bowtie", kind: "polyline", points: [{x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}], closed: true }],
    constraints: [],
  };
  await execute(
    "sketch-rejects-self-intersecting-profile",
    { type: "build-sketch-solid", profileLoops: 1, expected: "self-intersection diagnostic" },
    { error: "self-intersecting profile is rejected before face creation" },
    () => runWorker({ type: "build-sketch-solid", sketch: bowtieSketch, operation: "extrude", depthMm: 10 }),
    result => result?.type === "occt-solid-error" && String(result.message||"").includes("خودمتقاطع"),
  );

  const tangentHoleSketch = {
    id: "tangent-hole-profile",
    name: "Hole tangent to outer boundary",
    plane: "XY",
    entities: [
      { id: "tangent-outer", kind: "polyline", points: [{x:0,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}], closed: true },
      { id: "tangent-inner", kind: "circle", points: [{x:15,y:10}], radius: 5, closed: true },
    ],
    constraints: [],
  };
  await execute(
    "sketch-rejects-tangent-hole-boundary",
    { type: "build-sketch-solid", profileLoops: 2, expected: "zero-thickness wall diagnostic" },
    { error: "tangent inner loop is rejected" },
    () => runWorker({ type: "build-sketch-solid", sketch: tangentHoleSketch, operation: "extrude", depthMm: 10 }),
    result => result?.type === "occt-solid-error" && String(result.message||"").includes("مماس"),
  );

  const nearTangentHoleSketch = {
    id: "near-tangent-hole-profile",
    name: "Hole inside boundary clearance tolerance",
    plane: "XY",
    entities: [
      { id: "near-outer", kind: "polyline", points: [{x:0,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}], closed: true },
      { id: "near-inner", kind: "circle", points: [{x:14.995,y:10}], radius: 5, closed: true },
    ],
    constraints: [],
  };
  await execute(
    "sketch-rejects-hole-below-boundary-clearance",
    { type: "build-sketch-solid", profileLoops: 2, clearanceToleranceMm: 0.01 },
    { error: "hole boundary clearance below 0.01 mm is rejected" },
    () => runWorker({ type: "build-sketch-solid", sketch: nearTangentHoleSketch, operation: "extrude", depthMm: 10 }),
    result => result?.type === "occt-solid-error" && String(result.message||"").includes("۰٫۰۱ میلی‌متر"),
  );

  const reversedLoopsSketch = {
    id: "reversed-loop-orientation",
    name: "Reversed outer and inner loop orientation",
    plane: "XY",
    entities: [
      { id: "reversed-outer", kind: "polyline", points: [{x:0,y:0},{x:0,y:20},{x:20,y:20},{x:20,y:0}], closed: true },
      { id: "reversed-inner", kind: "polyline", points: [{x:5,y:5},{x:5,y:15},{x:15,y:15},{x:15,y:5}], closed: true },
    ],
    constraints: [],
  };
  await execute(
    "sketch-normalizes-reversed-outer-and-hole-orientation",
    { type: "build-sketch-solid", profileLoops: 2, orientation: "both loops clockwise" },
    { valid: true, volumeMm3: 3000 },
    () => runWorker({ type: "build-sketch-solid", sketch: reversedLoopsSketch, operation: "extrude", depthMm: 10 }),
    result => isSolidResult(result, "occt-solid-result") && closeTo(result.volumeMm3, 3000, 0.05),
  );

  const sketchFeatureReplay = await execute(
    "feature-graph-sketch-solid-replay-after-source-edit",
    { sourceSketch: "profile-sketch", operation: "extrude", initialRadius: 5, editedRadius: 6 },
    { initialVolumeMm3: Math.PI * 25 * 10, editedVolumeMm3: Math.PI * 36 * 10, staleDependencyDetected: true, provenanceRefreshed: true },
    () => page.evaluate(async () => {
      const model = await import("/src/engineering/engineeringProjectModel.tsx");
      const graph = await import("/src/engineering/cadFeatureGraph.ts");
      const executorModule = await import("/src/engineering/occtFeatureExecutor.ts");
      const sourceSketch = {
        id: "profile-sketch", name: "Replay profile", plane: "XY",
        entities: [{ id: "profile-circle", kind: "circle", points: [{ x: 0, y: 0 }], radius: 5, closed: true }],
        constraints: [],
      };
      let project = model.updateEngineeringSketches(model.createEngineeringProject("elevator", "OCCT sketch replay fixture"), [sourceSketch]);
      const snapshot = {
        id: "sketch-replay-solid", kind: "cad-solid", name: "Sketch replay solid",
        x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
        material: "test", editable: true,
        cadGeometry: { kind: "extrude", plane: "XY", profile: [], depthMm: 10, sourceSketchId: "profile-sketch" },
      };
      project = {
        ...project,
        additionalParts: [snapshot],
        featureHistory: [{
          id: "feature-sketch-replay", operation: "build-sketch-solid", label: "Sketch-driven extrusion",
          outputPartId: snapshot.id, inputPartIds: [], sourceSketchIds: ["profile-sketch"],
          sourceSketchRevisions: { "profile-sketch": 1 },
          parameters: {
            recordVersion: 1, workerType: "build-sketch-solid", sourceSketchId: "profile-sketch",
            operationParameters: { operation: "extrude", depthMm: 10 },
            partSnapshot: snapshot,
          },
          createdAt: "2026-12-21T00:00:00.000Z", status: "active",
        }],
      };
      const first = await graph.recomputeEngineeringFeatureGraph(project, executorModule.createOcctFeatureExecutor(project));
      const firstPart = first.parts.find(part => part.id === snapshot.id);
      const changedSketch = { ...sourceSketch, entities: [{ ...sourceSketch.entities[0], radius: 6 }] };
      const edited = model.updateEngineeringSketches(project, [changedSketch]);
      const staleCount = graph.buildEngineeringFeatureGraph(edited).staleSketches.length;
      const second = await graph.recomputeEngineeringFeatureGraph(edited, executorModule.createOcctFeatureExecutor(edited));
      const secondPart = second.parts.find(part => part.id === snapshot.id);
      const committed = model.updateEngineeringFeatureOutputs(edited, second.parts, second.completed);
      return {
        type: "feature-replay-diagnostics",
        first: { rolledBack: first.rolledBack, completed: first.completed, failed: first.failed, blocked: first.blocked, volumeMm3: firstPart?.occtMesh?.volumeMm3 },
        staleCount,
        second: { rolledBack: second.rolledBack, completed: second.completed, failed: second.failed, blocked: second.blocked, volumeMm3: secondPart?.occtMesh?.volumeMm3 },
        staleAfterReplay: graph.buildEngineeringFeatureGraph(committed).staleSketches.length,
      };
    }),
    result => !result.first.rolledBack && result.first.completed.includes("feature-sketch-replay") &&
      closeTo(result.first.volumeMm3, Math.PI * 25 * 10, 0.02) &&
      result.staleCount === 1 &&
      !result.second.rolledBack && result.second.completed.includes("feature-sketch-replay") &&
      closeTo(result.second.volumeMm3, Math.PI * 36 * 10, 0.03) &&
      result.staleAfterReplay === 0,
  );

  test.setTimeout(300_000);
  const sketchDrivenOperationReplays = await page.evaluate(async () => {
    const model = await import("/src/engineering/engineeringProjectModel.tsx");
    const graph = await import("/src/engineering/cadFeatureGraph.ts");
    const executorModule = await import("/src/engineering/occtFeatureExecutor.ts");
    const circle = (id, radius, offsetMm) => ({
      id, name: id, plane: "XY", offsetMm,
      entities: [{ id: id + "-entity", kind: "circle", points: [{ x: 0, y: 0 }], radius, closed: true }],
      constraints: [],
    });
    const cases = [
      {
        name: "revolve",
        expectedInitialVolume: Math.PI * 120,
        expectedEditedVolume: Math.PI * 160,
        volumeTolerance: 0.1,
        sketches: [{
          id: "revolve-profile", name: "Revolve profile", plane: "XY",
          entities: [{ id: "revolve-rectangle", kind: "polyline", closed: true, points: [
            { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 10 }, { x: 2, y: 10 },
          ] }], constraints: [],
        }],
        operationParameters: { operation: "revolve", revolveAngleDeg: 360 },
        edit: sketches => [{ ...sketches[0], entities: [{ ...sketches[0].entities[0], points: [
          { x: 3, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 10 }, { x: 3, y: 10 },
        ] }] }],
      },
      {
        name: "extrude",
        expectedInitialVolume: 1000,
        expectedEditedVolume: 1200,
        volumeTolerance: 0.1,
        sketches: [{
          id: "extrude-profile", name: "Extrude profile", plane: "XY",
          entities: [{ id: "extrude-rectangle", kind: "polyline", closed: true, points: [
            { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 },
          ] }], constraints: [],
        }],
        operationParameters: { operation: "extrude", depthMm: 10 },
        edit: sketches => [{ ...sketches[0], entities: [{ ...sketches[0].entities[0], points: [
          { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 },
        ] }] }],
      },
      {
        name: "loft",
        expectedInitialVolume: Math.PI * 10 / 3 * (25 + 50 + 100),
        expectedEditedVolume: Math.PI * 10 / 3 * (25 + 55 + 121),
        volumeTolerance: 0.5,
        sketches: [circle("loft-section-a", 5, 0), circle("loft-section-b", 10, 10)],
        operationParameters: { sectionSketchIds: ["loft-section-a", "loft-section-b"], ruled: false },
        edit: sketches => sketches.map(sketch => sketch.id === "loft-section-b"
          ? { ...sketch, entities: [{ ...sketch.entities[0], radius: 11 }] } : sketch),
      },
      {
        name: "sweep",
        expectedInitialVolume: 800,
        expectedEditedVolume: 960,
        volumeTolerance: 0.1,
        sketches: [
          {
            id: "sweep-profile-sketch", name: "Sweep profile", plane: "YZ",
            entities: [{ id: "sweep-profile", kind: "polyline", closed: true, points: [
              { x: -2, y: -2 }, { x: 2, y: -2 }, { x: 2, y: 2 }, { x: -2, y: 2 },
            ] }], constraints: [],
          },
          {
            id: "sweep-path-sketch", name: "Sweep path", plane: "XY",
            entities: [{ id: "sweep-path", kind: "polyline", closed: false, points: [
              { x: 0, y: 0 }, { x: 50, y: 0 },
            ] }], constraints: [],
          },
        ],
        operationParameters: {
          profile: { id: "sweep-profile" }, profileEntityId: "sweep-profile",
          pathSketchId: "sweep-path-sketch", pathEntityId: "sweep-path",
        },
        edit: sketches => sketches.map(sketch => sketch.id === "sweep-path-sketch"
          ? { ...sketch, entities: [{ ...sketch.entities[0], points: [{ x: 0, y: 0 }, { x: 60, y: 0 }] }] } : sketch),
      },
    ];
    const results = [];
    for (const item of cases) {
      let project = model.updateEngineeringSketches(
        model.createEngineeringProject("elevator", "OCCT " + item.name + " Feature replay"),
        item.sketches,
      );
      const sketchIds = item.sketches.map(sketch => sketch.id);
      const outputId = "replay-output-" + item.name;
      const snapshot = {
        id: outputId, kind: "cad-solid", name: item.name + " replay output",
        x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
        material: "test fixture", editable: true,
      };
      project = {
        ...project,
        additionalParts: [snapshot],
        featureHistory: [{
          id: "replay-feature-" + item.name,
          operation: ["revolve", "extrude"].includes(item.name) ? "build-sketch-solid" : item.name + "-solid",
          label: item.name + " replay", outputPartId: outputId, inputPartIds: [],
          sourceSketchIds: sketchIds,
          sourceSketchRevisions: Object.fromEntries(sketchIds.map(id => [id, project.sketches.find(sketch => sketch.id === id).revision])),
          parameters: {
            workerType: ["revolve", "extrude"].includes(item.name) ? "build-sketch-solid" : item.name + "-solid",
            sourceSketchId: item.name === "sweep" ? "sweep-profile-sketch" : item.name === "revolve" ? "revolve-profile" : item.name === "extrude" ? "extrude-profile" : undefined,
            operationParameters: item.operationParameters,
            partSnapshot: snapshot,
          },
          createdAt: "2026-12-30T00:00:00.000Z", status: "active",
        }],
      };
      const first = await graph.recomputeEngineeringFeatureGraph(project, executorModule.createOcctFeatureExecutor(project));
      const firstPart = first.parts.find(part => part.id === outputId);
      const edited = model.updateEngineeringSketches(project, item.edit(project.sketches));
      const staleCount = graph.buildEngineeringFeatureGraph(edited).staleSketches.length;
      const second = await graph.recomputeEngineeringFeatureGraph(edited, executorModule.createOcctFeatureExecutor(edited));
      const secondPart = second.parts.find(part => part.id === outputId);
      const committed = model.updateEngineeringFeatureOutputs(edited, second.parts, second.completed);
      results.push({
        name: item.name,
        expectedInitialVolume: item.expectedInitialVolume,
        expectedEditedVolume: item.expectedEditedVolume,
        volumeTolerance: item.volumeTolerance,
        first: { rolledBack: first.rolledBack, completed: first.completed, failed: first.failed, volume: firstPart?.occtMesh?.volumeMm3 },
        staleCount,
        second: { rolledBack: second.rolledBack, completed: second.completed, failed: second.failed, volume: secondPart?.occtMesh?.volumeMm3 },
        staleAfterReplay: graph.buildEngineeringFeatureGraph(committed).staleSketches.length,
      });
    }
    return results;
  });
  for (const item of sketchDrivenOperationReplays) {
    expect(item.first.rolledBack, item.name + " initial replay: " + JSON.stringify(item.first.failed)).toBe(false);
    expect(item.first.completed).toContain("replay-feature-" + item.name);
    expect(closeTo(item.first.volume, item.expectedInitialVolume, item.volumeTolerance),
      item.name + " initial volume mismatch: " + item.first.volume).toBe(true);
    expect(item.staleCount, item.name + " source edit must invalidate sketch revision").toBeGreaterThan(0);
    expect(item.second.rolledBack, item.name + " edited replay: " + JSON.stringify(item.second.failed)).toBe(false);
    expect(item.second.completed).toContain("replay-feature-" + item.name);
    expect(closeTo(item.second.volume, item.expectedEditedVolume, item.volumeTolerance),
      item.name + " edited volume mismatch: " + item.second.volume).toBe(true);
    expect(Math.abs(Number(item.second.volume) - Number(item.first.volume))).toBeGreaterThan(1);
    expect(item.staleAfterReplay).toBe(0);
  }

  const roundTrip = await execute(
    "brep-serialize-import-roundtrip",
    { type: "import-brep", text: "BREP generated by pinned OCCT 5.27.0 box fixture" },
    { valid: true, volumeMm3: 1000, topology: { solid: 1, face: 6, edge: 12, vertex: 8 } },
    () => runWorker({ type: "import-brep", text: box.brep }),
    (result) => isSolidResult(result, "occt-import-result") &&
      closeTo(result.volumeMm3, 1000, 0.001) &&
      result.topology?.face === 6 && result.topology?.edge === 12,
  );
  if (typeof roundTrip?.brep === "string") brepArtifacts["box-10mm-roundtrip.brep"] = roundTrip.brep;

  const assemblyStep = await execute(
    "assembly-step-export-includes-current-part-placement",
    { type: "export-assembly-step", parts: ["reference box at x=0", "reference box at x=25"] },
    { type: "occt-assembly-step-result", step: "valid AP242 assembly with both component placements" },
    () => runWorker({
      type: "export-assembly-step",
      name: "Placement regression assembly",
      parts: [
        { id: "assembly-box-a", name: "Box A", brep: box.brep, x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10 },
        { id: "assembly-box-b", name: "Box B", brep: box.brep, x: 25, y: 0, z: 0, width: 10, depth: 10, height: 10 },
      ],
    }),
    result => result?.type === "occt-assembly-step-result" && typeof result.step === "string" && result.step.length > 1000,
  );
  await execute(
    "assembly-step-roundtrip-retains-component-placement",
    { type: "import-xcaf-step", expectedComponentCentersX: [5, 30] },
    { valid: true, componentCount: 2, componentCentersX: [5, 30] },
    () => runWorker({ type: "import-xcaf-step", text: assemblyStep.step }),
    result => {
      const centers = (result?.parts || []).map(part => Number(part.centerOfMass?.x)).sort((a, b) => a - b);
      return result?.type === "occt-xcaf-import-result" && centers.length === 2 &&
        closeTo(centers[0], 5, 0.01) && closeTo(centers[1], 30, 0.01);
    },
  );

  const inspect = await execute(
    "brep-inspection",
    { type: "inspect-brep", brep: "box-10mm.brep" },
    { valid: true, volumeMm3: 1000, faces: 6, edges: 12 },
    () => runWorker({ type: "inspect-brep", brep: box.brep }),
    (result) => result?.type === "occt-inspect-result" && result.valid === true &&
      closeTo(result.volumeMm3, 1000, 0.001) &&
      result.topology?.face === 6 && result.topology?.edge === 12,
  );

  const translate = async (x, y = 0, z = 0) => runWorker({
    type: "transform-solid", operation: "translate", brep: box.brep,
    parameters: { x, y, z },
  });
  const shifted = await execute(
    "translated-reference-solid",
    { type: "transform-solid", operation: "translate", parameters: { x: 5, y: 0, z: 0 } },
    { valid: true, volumeMm3: 1000, topologyHistory: "present" },
    () => translate(5),
    (result) => isSolidResult(result, "occt-transform-result") &&
      closeTo(result.volumeMm3, 1000, 0.001) &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  );
  if (typeof shifted?.brep === "string") brepArtifacts["box-10mm-translated-x5.brep"] = shifted.brep;

  const boolean = await execute(
    "boolean-fuse-overlapping-boxes",
    { type: "boolean-op", operation: "fuse", firstBrep: "box at x=0", secondBrep: "same box translated x=5" },
    { valid: true, volumeMm3: 1500, topologyHistory: "present" },
    () => runWorker({ type: "boolean-op", operation: "fuse", firstBrep: box.brep, secondBrep: shifted.brep }),
    (result) => isSolidResult(result, "occt-boolean-result") &&
      closeTo(result.volumeMm3, 1500, 0.01) &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  );
  if (typeof boolean?.brep === "string") brepArtifacts["boolean-fuse-overlap.brep"] = boolean.brep;

  const fillet = await execute(
    "fillet-one-edge-radius-1mm",
    { type: "edge-modifier", operation: "fillet", edgeIndices: [0], value: 1 },
    { valid: true, volumeMm3: 997.853981633974, absoluteToleranceMm3: 0.001, topologyHistory: "present" },
    () => runWorker({ type: "edge-modifier", operation: "fillet", brep: box.brep, edgeIndices: [0], value: 1 }),
    (result) => isSolidResult(result, "occt-modifier-result") &&
      closeTo(result.volumeMm3, 997.853981633974, 0.001) &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  );
  if (typeof fillet?.brep === "string") brepArtifacts["box-fillet-edge-0-r1.brep"] = fillet.brep;

  const shell = await execute(
    "shell-open-face-0-thickness-1mm",
    { type: "shell-solid", faceIndex: 0, thickness: 1 },
    { valid: true, volumeMm3: 424, absoluteToleranceMm3: 0.01, faces: 11, edges: 24, vertices: 16, topologyHistory: "present" },
    () => runWorker({ type: "shell-solid", brep: box.brep, faceIndex: 0, thickness: 1 }),
    (result) => isSolidResult(result, "occt-modifier-result") &&
      closeTo(result.volumeMm3, 424, 0.01) && result.topology?.face === 11 && result.topology?.edge === 24 && result.topology?.vertex === 16 &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  );
  if (typeof shell?.brep === "string") brepArtifacts["box-shell-face-0-t1.brep"] = shell.brep;

  const circleSection = (radius, offsetMm) => ({
    id: "section-" + offsetMm,
    name: "Circular loft section",
    plane: "XY",
    offsetMm,
    entities: [{ id: "circle-" + offsetMm, kind: "circle", points: [{ x: 0, y: 0 }], radius, closed: true }],
  });
  const loft = await execute(
    "loft-circular-sections-r5-to-r10-height-10",
    { type: "loft-solid", sections: [{ radius: 5, offsetMm: 0 }, { radius: 10, offsetMm: 10 }], ruled: false },
    { valid: true, volumeMm3: 1832.595714594, relativeTolerance: 0.01, topologyHistory: "present" },
    () => runWorker({
      type: "loft-solid",
      sections: [circleSection(5, 0), circleSection(10, 10)],
      ruled: false,
    }),
    (result) => isSolidResult(result, "occt-loft-result") &&
      closeTo(result.volumeMm3, Math.PI * 10 / 3 * (25 + 50 + 100), 18.33) &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  );
  if (typeof loft?.brep === "string") brepArtifacts["loft-frustum-r5-r10-h10.brep"] = loft.brep;

  const invalidLoftCases = [
    {
      name: "loft-rejects-self-intersecting-section",
      sections: [circleSection(5, 0), {
        id: "invalid-loft-section", name: "Bow tie", plane: "XY", offsetMm: 10,
        entities: [{ id: "bowtie-loft", kind: "polyline", points: [{x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}], closed: true }],
      }],
      expectedMessage: "خودمتقاطع",
    },
    {
      name: "loft-rejects-duplicate-section-offset",
      sections: [circleSection(5, 0), circleSection(8, 0)],
      expectedMessage: "آفست مقاطع Loft",
    },
    {
      name: "loft-rejects-mixed-section-planes",
      sections: [circleSection(5, 0), { ...circleSection(8, 10), plane: "XZ" }],
      expectedMessage: "صفحه‌های موازی",
    },
    {
      name: "loft-rejects-ambiguous-loop-correspondence",
      sections: [circleSection(5, 0), {
        id: "loft-polyline-section", name: "Square section", plane: "XY", offsetMm: 10,
        entities: [{ id: "square-section", kind: "polyline", points: [{x:-8,y:-8},{x:8,y:-8},{x:8,y:8},{x:-8,y:8}], closed: true }],
      }],
      expectedMessage: "تطبیق حلقه‌ها مبهم",
    },
  ];
  for (const item of invalidLoftCases) {
    await execute(
      item.name,
      { type: "loft-solid", sections: item.sections.map(section => ({ id: section.id, plane: section.plane, offsetMm: section.offsetMm })) },
      { error: item.expectedMessage },
      () => runWorker({ type: "loft-solid", sections: item.sections, ruled: false }),
      result => result?.type === "occt-solid-error" && String(result.message || "").includes(item.expectedMessage),
    );
  }

  const multiHoleSection = (offsetMm, firstRadius, secondRadius, withIds = true) => ({
    id: "multi-hole-" + offsetMm, name: "Outer profile with two holes", plane: "XY", offsetMm,
    entities: [
      { id: "multi-outer-" + offsetMm, kind: "polyline", loftCorrespondenceId: withIds ? "outer" : undefined, points: [{x:-20,y:-20},{x:20,y:-20},{x:20,y:20},{x:-20,y:20}], closed: true },
      { id: "multi-hole-a-" + offsetMm, kind: "circle", loftCorrespondenceId: withIds ? "hole-a" : undefined, points: [{x:-8,y:0}], radius: firstRadius, closed: true },
      { id: "multi-hole-b-" + offsetMm, kind: "circle", loftCorrespondenceId: withIds ? "hole-b" : undefined, points: [{x:8,y:0}], radius: secondRadius, closed: true },
    ],
  });
  await execute(
    "loft-rejects-multiple-holes-without-stable-correspondence",
    { type: "loft-solid", sections: [{ offsetMm: 0, closedLoops: 3 }, { offsetMm: 10, closedLoops: 3 }] },
    { error: "multi-hole loft requires stable loftCorrespondenceId values" },
    () => runWorker({ type: "loft-solid", sections: [multiHoleSection(0, 2, 3, false), multiHoleSection(10, 4, 1, false)], ruled: false }),
    result => result?.type === "occt-solid-error" && String(result.message || "").includes("loftCorrespondenceId"),
  );
  const multiHoleLoft = await execute(
    "loft-matches-multiple-holes-by-stable-correspondence",
    { type: "loft-solid", sections: [{ offsetMm: 0, holeRadii: [2, 3] }, { offsetMm: 10, holeRadii: [4, 1] }] },
    { valid: true, positiveVolume: true, holeIdentityStableDespiteAreaRankChange: true },
    () => runWorker({ type: "loft-solid", sections: [multiHoleSection(0, 2, 3), multiHoleSection(10, 4, 1)], ruled: false }),
    result => isSolidResult(result, "occt-loft-result") && result.volumeMm3 > 0 && Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  );
  if (multiHoleLoft?.brep) brepArtifacts["loft-two-holes-stable-correspondence.brep"] = multiHoleLoft.brep;

  const loftThenFillet = loft?.brep ? await execute(
    "loft-then-fillet-chained-rebuild",
    { type: "edge-modifier", operation: "fillet", source: "loft-frustum", edgeIndices: [0], value: 0.5 },
    { valid: true, positiveVolume: true, topologyHistory: "present after Loft → Fillet" },
    () => runWorker({ type: "edge-modifier", operation: "fillet", brep: loft.brep, edgeIndices: [0], value: 0.5 }),
    result => isSolidResult(result, "occt-modifier-result") &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  ) : undefined;
  if (loftThenFillet?.brep) brepArtifacts["loft-then-fillet-r0-5.brep"] = loftThenFillet.brep;

  const rebuiltLoft = await execute(
    "loft-parameter-change-rebuild-r6-r11-h12",
    { type: "loft-solid", sections: [{ radius: 6, offsetMm: 0 }, { radius: 11, offsetMm: 12 }], ruled: false },
    { valid: true, volumeMm3: Math.PI * 12 / 3 * (36 + 66 + 121), topologyHistory: "fresh parameter-driven rebuild" },
    () => runWorker({
      type: "loft-solid",
      sections: [circleSection(6, 0), circleSection(11, 12)],
      ruled: false,
    }),
    result => isSolidResult(result, "occt-loft-result") &&
      closeTo(result.volumeMm3, Math.PI * 12 / 3 * (36 + 66 + 121), 28.03) &&
      Array.isArray(result.topologyIdentity?.faceHashes) && result.topologyIdentity.faceHashes.length > 0,
  );
  if (rebuiltLoft?.brep) brepArtifacts["loft-frustum-r6-r11-h12-rebuilt.brep"] = rebuiltLoft.brep;

  const topologyCases = [];
  const reconcile = async (label, output, sources, evolutionOverride = output?.topologyEvolution) => {
    if (!output?.topologyIdentity || !Array.isArray(evolutionOverride) || !evolutionOverride.length) {
      topologyCases.push({ label, passed: false, reason: "OCCT did not return usable topology evolution history" });
      return;
    }
    const result = await page.evaluate(async ({ label, outputIdentity, evolution, sources }) => {
      const module = await import("/src/engineering/persistentTopology.ts");
      const primary = sources[0]?.identity;
      const reconciled = module.reconcilePersistentTopologyNames(
        label, primary, outputIdentity, evolution, label, sources,
      );
      const registry = reconciled?.persistentNames;
      const kinds = ["faces", "edges", "vertices"];
      const unique = Object.fromEntries(kinds.map(kind => {
        const ids = (registry?.[kind] || []).map(item => item.id);
        return [kind, { count: ids.length, uniqueCount: new Set(ids).size }];
      }));
      const lineage = registry?.lineage || [];
      const sourceTargetCounts = new Map();
      for (const item of lineage) {
        const key = item.kind + "|" + item.inputPartId + "|" + item.sourceId;
        const targets = new Set(sourceTargetCounts.get(key) || []);
        item.targetIds.forEach(id => targets.add(id));
        sourceTargetCounts.set(key, [...targets]);
      }
      const preservation = lineage.filter(item => item.targetIds.length > 0).map(item => {
        const plural = item.kind === "face" ? "faces" : item.kind === "edge" ? "edges" : "vertices";
        const targetId = item.targetIds[0];
        const target = (registry?.[plural] || []).find(name => name.id === targetId);
        const sourceTargetCount = sourceTargetCounts.get(item.kind + "|" + item.inputPartId + "|" + item.sourceId)?.length || 0;
        const sourceKind = item.sourceId.split(":")[1];
        const shouldInherit = sourceKind === item.kind && (item.relation === "unchanged" || item.relation === "modified") && sourceTargetCount === 1;
        const passed = shouldInherit
          ? targetId === item.sourceId
          : targetId !== item.sourceId && Boolean(target?.parentIds?.includes(item.sourceId));
        return {
          kind: item.kind, relation: item.relation, sourceId: item.sourceId, targetId,
          sourceTargetCount, parentIds: target?.parentIds || [], passed,
        };
      });
      return {
        unique,
        lineageCount: lineage.length,
        historyMappings: lineage.filter(item => item.mapping === "occt-history" || item.mapping === "unchanged-subshape").length,
        preservation,
      };
    }, {
      label,
      outputIdentity: output.topologyIdentity,
      evolution: evolutionOverride,
      sources,
    });
    const passed = ["faces", "edges", "vertices"].every(kind => result.unique[kind].count === result.unique[kind].uniqueCount) &&
      result.preservation.every(item => item.passed) && result.historyMappings > 0;
    topologyCases.push({ label, ...result, passed });
    if (!passed) failures.push({ name: "persistent-topology-" + label, expected: "unique IDs and preserved one-to-one unchanged subshape identities", actual: result, passed: false });
  };

  const seedIdentity = async (partId, identity) => page.evaluate(async ({ partId, identity }) => {
    const module = await import("/src/engineering/persistentTopology.ts");
    return module.reconcilePersistentTopologyNames(partId, undefined, identity, [], "reference-seed");
  }, { partId, identity });

  const baseIdentity = await seedIdentity("box-origin", box.topologyIdentity);
  const shiftedIdentity = shifted?.topologyIdentity
    ? await seedIdentity("box-shifted", shifted.topologyIdentity)
    : undefined;
  const loftIdentity = loft?.topologyIdentity
    ? await seedIdentity("loft-frustum", loft.topologyIdentity)
    : undefined;
  const rebuiltLoftIdentity = rebuiltLoft?.topologyIdentity
    ? await seedIdentity("loft-frustum-rebuilt", rebuiltLoft.topologyIdentity)
    : undefined;

  const filletThenBoolean = fillet?.brep && shifted?.brep ? await execute(
    "fillet-then-boolean-fuse-chained-rebuild",
    { type: "boolean-op", operation: "fuse", first: "fillet-edge-0-r1", second: "translated-reference-box" },
    { valid: true, positiveVolume: true, topologyHistory: "present after Fillet → Boolean fuse" },
    () => runWorker({ type: "boolean-op", operation: "fuse", firstBrep: fillet.brep, secondBrep: shifted.brep }),
    result => isSolidResult(result, "occt-boolean-result") &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  ) : undefined;
  if (filletThenBoolean?.brep) brepArtifacts["fillet-then-boolean-fuse.brep"] = filletThenBoolean.brep;

  const loftFilletBoolean = loftThenFillet?.brep && shifted?.brep ? await execute(
    "loft-fillet-boolean-three-feature-chain",
    { type: "boolean-op", operation: "fuse", first: "loft-then-fillet", second: "translated-reference-box" },
    { valid: true, positiveVolume: true, topologyHistory: "composed through Loft → Fillet → Boolean fuse" },
    () => runWorker({ type: "boolean-op", operation: "fuse", firstBrep: loftThenFillet.brep, secondBrep: shifted.brep }),
    result => isSolidResult(result, "occt-boolean-result") &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  ) : undefined;
  if (loftFilletBoolean?.brep) brepArtifacts["loft-fillet-boolean-three-feature-chain.brep"] = loftFilletBoolean.brep;

  const parameterBox = await execute(
    "primitive-parameter-change-rebuild-width-12",
    { type: "primitive-solid", primitive: "box", parameters: { width: 12, depth: 10, height: 10 } },
    { valid: true, volumeMm3: 1200, topology: { solid: 1, face: 6, edge: 12, vertex: 8 } },
    () => runWorker({ type: "primitive-solid", primitive: "box", parameters: { width: 12, depth: 10, height: 10 } }),
    result => isSolidResult(result, "occt-primitive-result") &&
      closeTo(result.volumeMm3, 1200, 0.001) &&
      result.topology?.face === 6 && result.topology?.edge === 12 && result.topology?.vertex === 8,
  );
  if (parameterBox?.brep) brepArtifacts["box-width-12-rebuilt.brep"] = parameterBox.brep;
  const parameterBoxIdentity = parameterBox?.topologyIdentity
    ? await seedIdentity("box-width-12-rebuilt", parameterBox.topologyIdentity)
    : undefined;
  const parameterBoxFillet = parameterBox?.brep ? await execute(
    "parameter-rebuild-then-fillet",
    { type: "edge-modifier", operation: "fillet", source: "box-width-12", edgeIndices: [0], value: 1 },
    { valid: true, positiveVolume: true, topologyHistory: "present after parameter rebuild → Fillet" },
    () => runWorker({ type: "edge-modifier", operation: "fillet", brep: parameterBox.brep, edgeIndices: [0], value: 1 }),
    result => isSolidResult(result, "occt-modifier-result") &&
      Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
  ) : undefined;
  if (parameterBoxFillet?.brep) brepArtifacts["box-width-12-then-fillet-r1.brep"] = parameterBoxFillet.brep;

  if (boolean?.brep && Array.isArray(boolean.topologyEvolution) && shiftedIdentity) {
    const chainedShell = await execute(
      "boolean-then-shell-chained-rebuild",
      { type: "shell-solid", source: "boolean-fuse-overlap", faceIndex: 0, thickness: 1 },
      { valid: true, positiveVolume: true, topologyHistory: "present after both operations" },
      () => runWorker({ type: "shell-solid", brep: boolean.brep, faceIndex: 0, thickness: 1 }),
      result => isSolidResult(result, "occt-modifier-result") &&
        Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
    );
    if (chainedShell?.brep) {
      brepArtifacts["boolean-fuse-then-shell.brep"] = chainedShell.brep;
      await reconcile(
        "boolean-then-shell-chain",
        chainedShell,
        [
          { partId: "box-origin", identity: baseIdentity },
          { partId: "box-shifted", identity: shiftedIdentity },
        ],
        [...boolean.topologyEvolution, ...chainedShell.topologyEvolution],
      );
    }
  }

  if (fillet) await reconcile("fillet", fillet, [{ partId: "box-origin", identity: baseIdentity }]);
  if (loftFilletBoolean?.brep && loftThenFillet?.brep && loftIdentity && shiftedIdentity) await reconcile(
    "loft-fillet-boolean-three-feature-chain",
    loftFilletBoolean,
    [
      { partId: "loft-frustum", identity: loftIdentity },
      { partId: "box-shifted", identity: shiftedIdentity },
    ],
    [...loftThenFillet.topologyEvolution, ...loftFilletBoolean.topologyEvolution],
  );
  if (filletThenBoolean?.brep && fillet) await reconcile(
    "fillet-then-boolean-fuse-chain",
    filletThenBoolean,
    [{ partId: "box-origin", identity: baseIdentity }],
    [...fillet.topologyEvolution, ...filletThenBoolean.topologyEvolution],
  );
  if (shell) await reconcile("shell", shell, [{ partId: "box-origin", identity: baseIdentity }]);
  if (loftThenFillet?.brep && loftIdentity) await reconcile(
    "loft-then-fillet-chain",
    loftThenFillet,
    [{ partId: "loft-frustum", identity: loftIdentity }],
    loftThenFillet.topologyEvolution,
  );
  if (rebuiltLoft?.brep && rebuiltLoftIdentity) {
    const rebuiltLoftFillet = await execute(
      "parameter-rebuilt-loft-then-fillet",
      { type: "edge-modifier", operation: "fillet", source: "loft-r6-r11-h12", edgeIndices: [0], value: 0.5 },
      { valid: true, positiveVolume: true, topologyHistory: "present after parameter rebuild → Fillet" },
      () => runWorker({ type: "edge-modifier", operation: "fillet", brep: rebuiltLoft.brep, edgeIndices: [0], value: 0.5 }),
      result => isSolidResult(result, "occt-modifier-result") &&
        Array.isArray(result.topologyEvolution) && result.topologyEvolution.length > 0,
    );
    if (rebuiltLoftFillet?.brep) {
      brepArtifacts["loft-r6-r11-h12-then-fillet-r0-5.brep"] = rebuiltLoftFillet.brep;
      await reconcile(
        "parameter-rebuilt-loft-then-fillet-chain",
        rebuiltLoftFillet,
        [{ partId: "loft-frustum-rebuilt", identity: rebuiltLoftIdentity }],
        rebuiltLoftFillet.topologyEvolution,
      );
    }
  }
  if (parameterBoxFillet?.brep && parameterBoxIdentity) await reconcile(
    "parameter-rebuilt-box-then-fillet-chain",
    parameterBoxFillet,
    [{ partId: "box-width-12-rebuilt", identity: parameterBoxIdentity }],
    parameterBoxFillet.topologyEvolution,
  );
  if (boolean && shiftedIdentity) await reconcile("boolean-fuse", boolean, [
    { partId: "box-origin", identity: baseIdentity },
    { partId: "box-shifted", identity: shiftedIdentity },
  ]);
  if (loft?.topologyIdentity) {
    const loftNames = await page.evaluate(async ({ identity }) => {
      const module = await import("/src/engineering/persistentTopology.ts");
      return module.reconcilePersistentTopologyNames("loft-frustum", undefined, identity, [], "loft-seed")?.persistentNames;
    }, { identity: loft.topologyIdentity });
    const ids = ["faces", "edges", "vertices"].flatMap(kind => (loftNames?.[kind] || []).map(item => item.id));
    const passed = ids.length > 0 && new Set(ids).size === ids.length;
    topologyCases.push({ label: "loft", totalNames: ids.length, uniqueNames: new Set(ids).size, passed });
    if (!passed) failures.push({ name: "persistent-topology-loft", expected: "non-empty unique face/edge/vertex identities", actual: loftNames, passed: false });
  }

  // Volumetric Boolean interference is covered here. Exact boundary-contact
  // and clearance classification has its own focused PR/workflow so this
  // suite can run independently against main without depending on that fix.
  const interferenceCases = [
    { name: "positive-volume-overlap", offset: [9, 0, 0], tolerance: 0.1, expected: "volume-interference", expectedVolume: 100 },
  ];

  for (const scenario of interferenceCases) {
    const [x, y, z] = scenario.offset;
    const moved = await translate(x, y, z);
    const input = {
      type: "interference-check",
      firstPart: "box-origin",
      secondPart: scenario.name,
      translationMm: { x, y, z },
      volumeToleranceMm3: scenario.tolerance,
      distanceToleranceMm: scenario.distanceTolerance,
    };
    const actual = moved?.brep
      ? await runWorker({
        type: "interference-check",
        parts: [{ id: "box-origin", brep: box.brep }, { id: scenario.name, brep: moved.brep }],
        volumeToleranceMm3: scenario.tolerance,
        distanceToleranceMm: scenario.distanceTolerance,
      })
      : { type: "fixture-transform-error", message: moved?.message || moved?.type };
    const pair = actual?.results?.[0];
    let passed = actual?.type === "occt-interference-result" && actual.checkedPairs === 1;
    if (scenario.expected === "no-contact") passed = passed && actual.results.length === 0 && actual.pairDiagnostics?.[0]?.kind === "separated" && Math.abs(actual.pairDiagnostics[0].minimumDistanceMm - scenario.expectedDistance) <= 1e-6;
    else if (scenario.expected === "volume-interference") passed = passed && pair?.kind === scenario.expected && closeTo(pair.overlapVolumeMm3, scenario.expectedVolume, 0.01);
    else {
      passed = passed && pair?.kind === scenario.expected && pair?.valid === true && pair?.minimumDistanceMm <= scenario.distanceTolerance;
      if (scenario.expectedVolume !== undefined) passed = passed && closeTo(pair?.overlapVolumeMm3, scenario.expectedVolume, 0.01);
    }
    record("interference-" + scenario.name, input, scenario.expected, actual, passed);
  }

  const report = {
    schemaVersion: 1,
    engine: "occt-wasm@5.27.0",
    wasmUrl: "https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/dist/occt-wasm.wasm",
    worker: "/workers/occt-cad-worker.js",
    browser: await page.evaluate(() => navigator.userAgent),
    generatedAt: new Date().toISOString(),
    referenceFixture: "iliana-occt-box-10mm-v1",
    records,
    topologyCases,
    failures,
    summary: { total: records.length + topologyCases.length, failed: failures.length },
  };
  const outputDir = testInfo.outputPath("occt");
  await mkdir(outputDir, { recursive: true });
  await writeFile(join(outputDir, "report.json"), JSON.stringify(report, null, 2));
  for (const [name, content] of Object.entries(brepArtifacts)) {
    await writeFile(join(outputDir, name), content, "utf8");
  }
  await writeFile(join(outputDir, "topology-report.json"), JSON.stringify(topologyCases, null, 2));

  expect(failures, "OCCT reference cases failed. See test-results/occt/report.json for input, expected, actual and elapsed time.").toEqual([]);
});

test("Feature Graph replays a dependent chain through the real OCCT worker executor", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const run = (payload) => new Promise((resolve, reject) => {
      const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); reject(new Error("OCCT seed worker timeout")); }, 90_000);
      worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
      worker.onerror = event => { clearTimeout(timer); worker.terminate(); reject(new Error(event.message)); };
      worker.postMessage(payload);
    });
    const seed = await run({ type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 10, height: 10 } });
    if (seed?.type !== "occt-primitive-result" || seed.valid !== true || !seed.brep) {
      throw new Error("Could not create a valid OCCT seed solid for Feature Graph integration.");
    }
    const { createEngineeringProject } = await import("/src/engineering/engineeringProjectModel.tsx");
    const { buildEngineeringFeatureGraph, recomputeEngineeringFeatureGraph } = await import("/src/engineering/cadFeatureGraph.ts");
    const { createOcctFeatureExecutor } = await import("/src/engineering/occtFeatureExecutor.ts");
    const snapshot = {
      id: "feature-graph-seed", kind: "occt-test-solid", name: "OCCT seed",
      x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
      material: "test fixture", editable: true,
      occtMesh: {
        positions: Array.from(seed.positions), normals: Array.from(seed.normals || []),
        indices: Array.from(seed.indices), brep: seed.brep, volumeMm3: Number(seed.volumeMm3),
        faceGroups: seed.faceGroups ? Array.from(seed.faceGroups) : undefined,
        faceGroupsIndexed: seed.faceGroupsIndexed ? Array.from(seed.faceGroupsIndexed) : undefined,
        topologyIdentity: seed.topologyIdentity, topologyEvolution: seed.topologyEvolution
      }
    };
    const project = createEngineeringProject("elevator", "Real OCCT Feature Graph regression");
    project.additionalParts = [snapshot];
    const record = (id, operation, inputPartId, outputPartId, operationParameters) => ({
      id, operation, label: id, inputPartIds: [inputPartId], outputPartId,
      parameters: {
        workerType: operation,
        operationParameters,
        partSnapshot: { ...snapshot, id: outputPartId, name: outputPartId }
      },
      createdAt: "2026-12-12T00:00:00.000Z", status: "active"
    });
    project.featureHistory = [
      record("occt-transform-1", "transform-solid", "feature-graph-seed", "feature-graph-translated",
        { operation: "translate", x: 5, y: 0, z: 0 }),
      record("occt-fillet-2", "edge-modifier", "feature-graph-translated", "feature-graph-filleted",
        { operation: "fillet", edgeIndices: [0], value: 0.5 })
    ];
    const graph = buildEngineeringFeatureGraph(project);
    if (graph.cycles.length || graph.missingInputs.length || graph.missingDependencies.length || graph.duplicateOutputs.length) throw new Error("Feature Graph preflight: " + JSON.stringify({ ordered: graph.ordered.map(item => item.id), cycles: graph.cycles, missingInputs: graph.missingInputs, missingDependencies: graph.missingDependencies, duplicateOutputs: graph.duplicateOutputs, dependencies: graph.dependencies }));
    const rebuilt = await recomputeEngineeringFeatureGraph(project, createOcctFeatureExecutor(project));
    const finalPart = rebuilt.parts.find(part => part.id === "feature-graph-filleted");
    return {
      completed: rebuilt.completed, failed: rebuilt.failed, rolledBack: rebuilt.rolledBack,
      finalHasBrep: Boolean(finalPart?.occtMesh?.brep),
      finalVolumeMm3: finalPart?.occtMesh?.volumeMm3,
      topologyEvolutionCount: finalPart?.occtMesh?.topologyEvolution?.length || 0,
      topologyIdentityFaces: finalPart?.occtMesh?.topologyIdentity?.faceHashes?.length || 0
    };
  });
  expect(result.rolledBack).toBe(false);
  expect(result.failed).toEqual([]);
  expect(result.completed).toEqual(["occt-transform-1", "occt-fillet-2"]);
  expect(result.finalHasBrep).toBe(true);
  expect(Number(result.finalVolumeMm3)).toBeGreaterThan(0);
  expect(result.topologyEvolutionCount).toBeGreaterThan(0);
  expect(result.topologyIdentityFaces).toBeGreaterThan(0);
});



test("Feature Graph replays Boolean, Fillet, Shell and Pattern through real OCCT and rolls back a failed chain", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const runWorker = payload => new Promise((resolve, reject) => {
      const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); reject(new Error("OCCT seed worker timeout")); }, 90_000);
      worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
      worker.onerror = event => { clearTimeout(timer); worker.terminate(); reject(new Error(event.message || "OCCT seed worker error")); };
      worker.postMessage(payload);
    });
    const model = await import("/src/engineering/engineeringProjectModel.tsx");
    const graph = await import("/src/engineering/cadFeatureGraph.ts");
    const executorModule = await import("/src/engineering/occtFeatureExecutor.ts");
    const toPart = (id, name, solid) => ({
      id, kind: "occt-test-solid", name,
      x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
      material: "test fixture", editable: true,
      occtMesh: {
        positions: Array.from(solid.positions), normals: Array.from(solid.normals),
        indices: Array.from(solid.indices), brep: solid.brep, volumeMm3: Number(solid.volumeMm3),
        topologyIdentity: solid.topologyIdentity, topologyEvolution: solid.topologyEvolution,
      },
    });
    const snapshot = (id, name) => ({
      id, kind: "cad-solid", name,
      x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
      material: "test fixture", editable: true,
    });
    const record = (id, workerType, inputPartIds, outputPartId, operationParameters, order) => ({
      id, operation: workerType, label: id, inputPartIds, outputPartId,
      parameters: { workerType, operationParameters, partSnapshot: snapshot(outputPartId, outputPartId) },
      createdAt: "2026-12-30T00:00:0" + order + ".000Z", status: "active",
    });
    const firstSeed = await runWorker({ type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 10, height: 10 } });
    const rawSecondSeed = await runWorker({ type: "primitive-solid", primitive: "box", parameters: { width: 6, depth: 6, height: 6 } });
    const secondSeed = rawSecondSeed?.brep ? await runWorker({
      type: "transform-solid", operation: "translate",
      parameters: { x: 6, y: 2, z: 2 }, brep: rawSecondSeed.brep,
    }) : null;
    if (firstSeed?.type !== "occt-primitive-result" || firstSeed.valid !== true || !firstSeed.brep ||
        secondSeed?.type !== "occt-transform-result" || secondSeed.valid !== true || !secondSeed.brep) {
      throw new Error("Could not create valid, intersecting OCCT Boolean seed solids.");
    }
    let project = model.createEngineeringProject("elevator", "OCCT Boolean-Fillet-Shell-Pattern replay");
    project = {
      ...project,
      additionalParts: [toPart("seed-large", "Large seed", firstSeed), toPart("seed-small", "Small seed", secondSeed)],
      featureHistory: [
        record("chain-boolean", "boolean-op", ["seed-large", "seed-small"], "chain-boolean-output", { operation: "common" }, 1),
        record("chain-fillet", "edge-modifier", ["chain-boolean-output"], "chain-fillet-output", { operation: "fillet", edgeIndices: [0], value: 0.25 }, 2),
        record("chain-shell", "shell-solid", ["chain-fillet-output"], "chain-shell-output", { faceIndex: 1, thickness: 0.05 }, 3),
        record("chain-pattern", "pattern-solid", ["chain-shell-output"], "chain-pattern-output", { operation: "linear", axis: "x", count: 2, spacing: 20 }, 4),
      ],
    };
    const preflight = graph.buildEngineeringFeatureGraph(project);
    const rebuilt = await graph.recomputeEngineeringFeatureGraph(project, executorModule.createOcctFeatureExecutor(project));
    const find = id => rebuilt.parts.find(part => part.id === id);
    const shell = find("chain-shell-output"), pattern = find("chain-pattern-output");
    const success = {
      preflight: {
        cycles: preflight.cycles, missingInputs: preflight.missingInputs,
        missingDependencies: preflight.missingDependencies, duplicateOutputs: preflight.duplicateOutputs,
      },
      completed: rebuilt.completed, failed: rebuilt.failed, rolledBack: rebuilt.rolledBack,
      shellVolume: shell?.occtMesh?.volumeMm3,
      shellTopologyEvolutionCount: shell?.occtMesh?.topologyEvolution?.length || 0,
      shellPersistentFaceCount: shell?.occtMesh?.topologyIdentity?.persistentNames?.faces?.length || 0,
      shellLineageCount: shell?.occtMesh?.topologyIdentity?.persistentNames?.lineage?.length || 0,
      shellLineageMappings: [...new Set((shell?.occtMesh?.topologyIdentity?.persistentNames?.lineage || []).map(link => link.mapping))],
      shellFaceIdsUnique: (() => {
        const ids = (shell?.occtMesh?.topologyIdentity?.persistentNames?.faces || []).map(face => face.id);
        return ids.length === new Set(ids).size;
      })(),
      patternVolume: pattern?.occtMesh?.volumeMm3,
      patternHasBrep: Boolean(pattern?.occtMesh?.brep),
      patternFaceCount: pattern?.occtMesh?.topologyIdentity?.faceHashes?.length || 0,
    };

    const rollbackSeed = await runWorker({ type: "primitive-solid", primitive: "box", parameters: { width: 10, depth: 10, height: 10 } });
    const rollbackProject = {
      ...model.createEngineeringProject("elevator", "OCCT rollback fixture"),
      additionalParts: [toPart("rollback-seed", "Rollback seed", rollbackSeed)],
      featureHistory: [
        record("rollback-transform", "transform-solid", ["rollback-seed"], "rollback-transform-output", { operation: "translate", x: 5, y: 0, z: 0 }, 1),
        record("rollback-invalid-fillet", "edge-modifier", ["rollback-transform-output"], "rollback-failed-output", { operation: "fillet", edgeIndices: [999999], value: 0.5 }, 2),
      ],
    };
    const rollback = await graph.recomputeEngineeringFeatureGraph(rollbackProject, executorModule.createOcctFeatureExecutor(rollbackProject));
    return {
      success,
      rollback: {
        rolledBack: rollback.rolledBack, completed: rollback.completed, failed: rollback.failed,
        partIds: rollback.parts.map(part => part.id),
      },
    };
  });

  expect(result.success.preflight).toEqual({ cycles: [], missingInputs: [], missingDependencies: [], duplicateOutputs: [] });
  expect(result.success.rolledBack, JSON.stringify(result.success.failed)).toBe(false);
  expect(result.success.failed).toEqual([]);
  expect(result.success.completed).toEqual(["chain-boolean", "chain-fillet", "chain-shell", "chain-pattern"]);
  expect(Number(result.success.shellVolume)).toBeGreaterThan(0);
  expect(result.success.shellTopologyEvolutionCount).toBeGreaterThan(0);
  expect(result.success.shellPersistentFaceCount).toBeGreaterThan(0);
  expect(result.success.shellLineageCount).toBeGreaterThan(0);
  expect(result.success.shellLineageMappings).toContain("occt-history");
  expect(result.success.shellFaceIdsUnique).toBe(true);
  expect(closeTo(result.success.patternVolume, Number(result.success.shellVolume) * 2, 0.1)).toBe(true);
  expect(result.success.patternHasBrep).toBe(true);
  expect(result.success.patternFaceCount).toBeGreaterThan(0);

  expect(result.rollback.rolledBack).toBe(true);
  expect(result.rollback.completed).toEqual([]);
  expect(result.rollback.failed[0]?.featureId).toBe("rollback-invalid-fillet");
  expect(result.rollback.partIds).toContain("rollback-seed");
  expect(result.rollback.partIds).not.toContain("rollback-transform-output");
  expect(result.rollback.partIds).not.toContain("rollback-failed-output");
});

test("escalator guide rails rebuild as two continuous closed OCCT T-section sweep solids", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const model = await import("/src/engineering/engineeringProjectModel.tsx");
    const kinematics = await import("/src/engineering/mechanismKinematics.ts");
    const graph = await import("/src/engineering/cadFeatureGraph.ts");
    const executor = await import("/src/engineering/occtFeatureExecutor.ts");
    // C-13T pitch is manufacturer-sourced. This test fixture uses a 12-tooth
    // sprocket pair and a 24-pitch loop; center distance is solved for closure,
    // not claimed as a Donghua machine-layout dimension.
    const chainPitchMm = 68.4;
    const toothCount = 12;
    const chainLinkCount = 24;
    const centerDistance = (chainLinkCount - toothCount) * chainPitchMm / 2;
    const baseDefinition = {
      kind: "escalator-chain",
      closedPath: [],
      generateFromSprocketCenters: true,
      chainPitchMm: 100,
      sprocketToothCount: toothCount,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: centerDistance, y: 0, z: 0 },
      chainSpacingMm: 800,
      rollerAxleOffsetMm: 200,
      rollerDiameterMm: 50,
      rollerWidthMm: 20,
      sprocketToothPocketWidthMm: 58,
      rollerRailClearanceMm: 0.5,
      guideRailProfileMm: { baseWidthMm: 40, baseThicknessMm: 8, webWidthMm: 12, webHeightMm: 30 },
    };
    const definition = kinematics.applyEscalatorChainManufacturerProfile(baseDefinition, "donghua-c-13t-14-29");
    const source = model.updateEngineeringMechanism(
      model.createEngineeringProject("escalator", "OCCT continuous guide rail acceptance"),
      definition,
      0,
    );
    const built = await graph.recomputeEngineeringFeatureGraph(source, executor.createOcctFeatureExecutor(source));
    if (built.rolledBack || built.failed.length || built.completed.length !== 6) {
      throw new Error("Continuous rail BREP rebuild failed: " + JSON.stringify({ completed: built.completed, failed: built.failed, rolledBack: built.rolledBack }));
    }
    const committed = model.updateEngineeringFeatureOutputs(source, built.parts, built.completed);
    const derived = model.deriveEngineeringProject(committed);
    const rails = committed.additionalParts.filter(part => part.id === "step-guide-rail-left-continuous" || part.id === "step-guide-rail-right-continuous");
    const verifyBrep = async (brep) => new Promise(resolve => {
      const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); resolve({ type: "timeout" }); }, 90_000);
      worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
      worker.onerror = event => { clearTimeout(timer); worker.terminate(); resolve({ type: "worker-error", message: event.message }); };
      worker.postMessage({ type: "import-brep", text: brep });
    });
    const verified = await Promise.all(rails.map(part => verifyBrep(part.occtMesh.brep)));
    return {
      completed: built.completed,
      railCount: rails.length,
      railStatus: rails.map(part => part.geometryStatus),
      railVolumes: rails.map(part => part.occtMesh?.volumeMm3),
      brepLengths: rails.map(part => part.occtMesh?.brep?.length || 0),
      verifiedSolidCounts: verified.map(result => result.topology?.solid || 0),
      verifiedVolumes: verified.map(result => result.volumeMm3),
      hasProvenance: rails.every(part => part.geometryProvenance?.featureId && part.geometryProvenance.committedProjectRevision === committed.revision),
      trackRailPartCount: derived.parts.filter(part => part.kind === "track-rail").length,
      previewSegmentCount: derived.parts.filter(part => part.id.includes("-segment-")).length,
      internalRawRailCount: derived.parts.filter(part => part.id.endsWith("-main-raw") || part.id.endsWith("-bridge-raw")).length,
      featureGraphStaleSketchCount: graph.buildEngineeringFeatureGraph(committed).staleSketches.length,
    };
  });
  expect(result.completed.sort()).toEqual([
    "escalator-guide-rail-main-sweep-left", "escalator-guide-rail-main-sweep-right",
    "escalator-guide-rail-bridge-sweep-left", "escalator-guide-rail-bridge-sweep-right",
    "escalator-guide-rail-fuse-left", "escalator-guide-rail-fuse-right",
  ].sort());
  expect(result.railCount).toBe(2);
  expect(result.railStatus).toEqual(["current", "current"]);
  expect(result.railVolumes.every(value => Number(value) > 0)).toBe(true);
  expect(result.brepLengths.every(value => Number(value) > 100)).toBe(true);
  expect(result.verifiedSolidCounts).toEqual([1, 1]);
  expect(result.verifiedVolumes.every(value => Number(value) > 0)).toBe(true);
  expect(result.hasProvenance).toBe(true);
  expect(result.trackRailPartCount).toBe(2);
  expect(result.previewSegmentCount).toBe(0);
  expect(result.internalRawRailCount).toBe(0);
  expect(result.featureGraphStaleSketchCount).toBe(0);
});


test("OCCT sweep-solid produces a closed positive-volume solid along an open path", async ({ page }) => {
  await page.goto("/");
  const result = await page.evaluate(() => new Promise(resolve => {
    const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
    const timer = setTimeout(() => { worker.terminate(); resolve({ type: "timeout" }); }, 90_000);
    worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
    worker.onerror = event => { clearTimeout(timer); worker.terminate(); resolve({ type: "worker-error", message: event.message }); };
    worker.postMessage({
      type: "sweep-solid",
      profilePlane: "YZ",
      profileOffsetMm: 0,
      profile: {
        id: "test-t-section",
        kind: "polyline",
        closed: true,
        points: [
          { x: -20, y: -30 }, { x: 20, y: -30 },
          { x: 20, y: -22 }, { x: 6, y: -22 },
          { x: 6, y: 0 }, { x: -6, y: 0 },
          { x: -6, y: -22 }, { x: -20, y: -22 }
        ]
      },
      path: [{ x: 0, y: 0, z: -15 }, { x: 100, y: 0, z: -15 }]
    });
  }));
  expect(result.type).toBe("occt-sweep-result");
  expect(result.valid).toBe(true);
  expect(Number(result.volumeMm3)).toBeGreaterThan(0);
  expect(result.topology?.solid).toBe(1);
});


test("Sketch-to-solid profile validation covers winding, self-intersection, duplicate edges and near-touching holes", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const cases = [
    {
      name: "reversed outer loop with contained circular hole",
      sketch: { plane: "XY", entities: [
        { id: "outer-reversed", kind: "polyline", closed: true, points: [
          { x: -50, y: -50 }, { x: -50, y: 50 }, { x: 50, y: 50 }, { x: 50, y: -50 }
        ] },
        { id: "inner-hole", kind: "circle", closed: true, points: [{ x: 0, y: 0 }], radius: 10 }
      ] },
      valid: true
    },
    {
      name: "self-intersecting bow-tie",
      sketch: { plane: "XY", entities: [
        { id: "bow-tie", kind: "polyline", closed: true, points: [
          { x: 0, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }, { x: 20, y: 0 }
        ] }
      ] },
      valid: false
    },
    {
      name: "zero-length duplicate consecutive edge",
      sketch: { plane: "XY", entities: [
        { id: "zero-edge", kind: "polyline", closed: true, points: [
          { x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }
        ] }
      ] },
      valid: false
    },
    {
      name: "hole tangent to outer boundary",
      sketch: { plane: "XY", entities: [
        { id: "outer", kind: "polyline", closed: true, points: [
          { x: -50, y: -50 }, { x: 50, y: -50 }, { x: 50, y: 50 }, { x: -50, y: 50 }
        ] },
        { id: "tangent-hole", kind: "circle", closed: true, points: [{ x: 49, y: 0 }], radius: 1 }
      ] },
      valid: false
    },
    {
      name: "duplicate closed profile identifiers",
      sketch: { plane: "XY", entities: [
        { id: "duplicate", kind: "polyline", closed: true, points: [
          { x: -50, y: -50 }, { x: 50, y: -50 }, { x: 50, y: 50 }, { x: -50, y: 50 }
        ] },
        { id: "duplicate", kind: "circle", closed: true, points: [{ x: 0, y: 0 }], radius: 5 }
      ] },
      valid: false
    }
  ];
  const results = await page.evaluate(async (inputs) => {
    const run = (payload) => new Promise((resolve) => {
      const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
      const timer = setTimeout(() => { worker.terminate(); resolve({ type: "timeout" }); }, 90_000);
      worker.onmessage = event => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
      worker.onerror = event => { clearTimeout(timer); worker.terminate(); resolve({ type: "worker-error", message: event.message }); };
      worker.postMessage(payload);
    });
    const output = [];
    for (const item of inputs) {
      const result = await run({ type: "build-sketch-solid", sketch: item.sketch, operation: "extrude", depthMm: 10 });
      output.push({ name: item.name, expectedValid: item.valid, type: result.type, valid: result.valid, message: result.message, volumeMm3: result.volumeMm3 });
    }
    return output;
  }, cases);
  expect(results.find(item => item.name === cases[0].name)?.type).toBe("occt-solid-result");
  expect(results.find(item => item.name === cases[0].name)?.valid).toBe(true);
  for (const item of results.filter(result => !result.expectedValid)) {
    expect(item.type, item.name + ": " + item.message).toBe("occt-solid-error");
  }
});


test("real OCCT sweep supports vertical and non-planar 3D hose centerlines", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const sectionProfile2D = Array.from({ length: 32 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 32;
    return { x: 6 * Math.cos(angle), y: 6 * Math.sin(angle) };
  });
  const path = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 80 },
    { x: 35, y: 0, z: 130 },
    { x: 60, y: 40, z: 180 },
    { x: 60, y: 90, z: 240 },
  ];
  const result = await page.evaluate(async ({ sectionProfile2D, path }) => new Promise(resolve => {
    const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(value);
    };
    const timer = setTimeout(() => finish({ type: "test-timeout" }), 90_000);
    worker.onmessage = event => finish(event.data);
    worker.onerror = event => finish({ type: "worker-error", message: event.message || "unknown worker error" });
    worker.postMessage({
      type: "sweep-solid",
      profile: { id: "hydraulic-hose-section" },
      path,
      sectionProfile2D,
      ruled: false,
    });
  }), { sectionProfile2D, path });

  expect(result.type, result.message || result.error || "3D hose sweep did not return a solid").toBe("occt-sweep-result");
  expect(result.valid).toBe(true);
  expect(Number(result.topology?.solid)).toBeGreaterThan(0);
  expect(Number(result.volumeMm3)).toBeGreaterThan(0);
  expect(typeof result.brep).toBe("string");
  expect(result.brep.length).toBeGreaterThan(100);
});


test("Feature Graph rebuild replays a changed source sketch through real OCCT BREP", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const [{ recomputeEngineeringFeatureGraph }, { createOcctFeatureExecutor }, { createEngineeringProject }] = await Promise.all([
      import("/src/engineering/cadFeatureGraph.ts"),
      import("/src/engineering/occtFeatureExecutor.ts"),
      import("/src/engineering/engineeringProjectModel.tsx"),
    ]);
    const project = createEngineeringProject("elevator", "OCCT Feature Graph reference fixture");
    const circle = (radius, revision) => ({
      id: "feature-graph-circle",
      name: "Feature Graph circle",
      plane: "XY",
      revision,
      entities: [{ id: "circle-profile", kind: "circle", points: [{ x: 0, y: 0 }], radius, closed: true }],
      constraints: [],
    });
    project.sketches = [circle(5, 1)];
    const feature = {
      id: "occt-feature-graph-extrusion",
      operation: "build-sketch-solid",
      label: "OCCT Feature Graph circle extrusion",
      inputPartIds: [],
      outputPartId: "occt-feature-graph-output",
      parameters: {
        workerType: "build-sketch-solid",
        sourceSketchId: "feature-graph-circle",
        operationParameters: { operation: "extrude", depthMm: 10 },
      },
      sourceSketchIds: ["feature-graph-circle"],
      sourceSketchRevisions: { "feature-graph-circle": 1 },
      createdAt: "2027-01-02T00:00:00.000Z",
      status: "active",
    };
    project.featureHistory = [feature];
    const first = await recomputeEngineeringFeatureGraph(project, createOcctFeatureExecutor(project));
    const firstPart = first.parts.find(part => part.id === feature.outputPartId);
    project.additionalParts = first.parts;
    project.sketches = [circle(6, 2)];
    feature.sourceSketchRevisions = { "feature-graph-circle": 2 };
    const second = await recomputeEngineeringFeatureGraph(project, createOcctFeatureExecutor(project));
    const secondPart = second.parts.find(part => part.id === feature.outputPartId);
    return {
      first: {
        completed: first.completed,
        rolledBack: first.rolledBack,
        valid: firstPart?.geometryStatus === "current" && firstPart?.occtMesh?.brep?.length > 100,
        volumeMm3: firstPart?.occtMesh?.volumeMm3,
      },
      second: {
        completed: second.completed,
        rolledBack: second.rolledBack,
        valid: secondPart?.geometryStatus === "current" && secondPart?.occtMesh?.brep?.length > 100,
        volumeMm3: secondPart?.occtMesh?.volumeMm3,
      },
    };
  });
  expect(result.first.completed).toEqual(["occt-feature-graph-extrusion"]);
  expect(result.first.rolledBack).toBe(false);
  expect(result.first.valid).toBe(true);
  expect(Math.abs(result.first.volumeMm3 - Math.PI * 25 * 10)).toBeLessThan(0.01);
  expect(result.second.completed).toEqual(["occt-feature-graph-extrusion"]);
  expect(result.second.rolledBack).toBe(false);
  expect(result.second.valid).toBe(true);
  expect(Math.abs(result.second.volumeMm3 - Math.PI * 36 * 10)).toBeLessThan(0.01);
});


test("C-13T chain kinematic travel drives exact OCCT BREP collision checks", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const { applyEscalatorChainManufacturerProfile, solveEscalatorChainPose } = await import("/src/engineering/mechanismKinematics.ts");
    const runWorker = payload => new Promise(resolve => {
      const worker = new Worker("/workers/occt-cad-worker.js", { type: "module" });
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        resolve(value);
      };
      const timer = setTimeout(() => finish({ type: "test-timeout" }), 60_000);
      worker.onmessage = event => finish(event.data);
      worker.onerror = event => finish({ type: "worker-error", message: event.message });
      worker.postMessage(payload);
    });
    const chainPitchMm = 68.4;
    const toothCount = 12;
    const linkCount = 24;
    const centerDistance = (linkCount - toothCount) * chainPitchMm / 2;
    const definition = applyEscalatorChainManufacturerProfile({
      kind: "escalator-chain",
      closedPath: [],
      generateFromSprocketCenters: true,
      chainPitchMm: 100,
      sprocketToothCount: toothCount,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: centerDistance, y: 0, z: 0 },
      chainSpacingMm: 800,
      rollerAxleOffsetMm: 200,
    }, "donghua-c-13t-14-29");
    const startPose = solveEscalatorChainPose(definition, 0);
    const movedPose = solveEscalatorChainPose(definition, chainPitchMm / 2);
    const startPin = startPose.leftChainLinkPositions[0];
    const movedPin = movedPose.leftChainLinkPositions[0];
    const pinRadius = 14.29 / 2;
    const pinLength = 45;
    const pin = await runWorker({
      type: "primitive-solid",
      primitive: "cylinder",
      parameters: { radius: pinRadius, height: pinLength, origin: { x: 0, y: 0, z: 0 } },
    });
    const obstacle = await runWorker({
      type: "primitive-solid",
      primitive: "box",
      parameters: { width: 5, depth: 5, height: 5, origin: { x: 0, y: 0, z: 0 } },
    });
    if (pin.type !== "occt-primitive-result" || !pin.valid || obstacle.type !== "occt-primitive-result" || !obstacle.valid) {
      return { type: "fixture-generation-error", pin: pin.type, obstacle: obstacle.type };
    }
    const pinAt = point => ({
      id: "moving-c13t-pin",
      name: "Donghua C-13T pin maximum-dimension envelope",
      brep: pin.brep,
      x: point.x - pinRadius,
      y: point.y - pinRadius,
      z: point.z - pinLength / 2,
    });
    const obstacleAtMovedPose = {
      id: "test-obstacle",
      name: "Synthetic collision fixture (not a guide-rail drawing)",
      brep: obstacle.brep,
      x: movedPin.x - 2.5,
      y: movedPin.y - 2.5,
      z: movedPin.z - 2.5,
      width: 5,
      depth: 5,
      height: 5,
    };
    const inspect = async point => runWorker({
      type: "interference-check",
      parts: [pinAt(point), obstacleAtMovedPose],
      volumeToleranceMm3: 0.1,
      distanceToleranceMm: 0.001,
    });
    const before = await inspect(startPin);
    const after = await inspect(movedPin);
    return {
      pathLengthMm: startPose.pathLengthMm,
      linkCount: startPose.linkCount,
      movementMm: Math.hypot(movedPin.x - startPin.x, movedPin.y - startPin.y, movedPin.z - startPin.z),
      before: { type: before.type, checkedPairs: before.checkedPairs, kind: before.pairDiagnostics?.[0]?.kind, message: before.pairDiagnostics?.[0]?.message, distanceMm: before.pairDiagnostics?.[0]?.minimumDistanceMm, collisions: before.results?.length },
      after: { type: after.type, checkedPairs: after.checkedPairs, kind: after.pairDiagnostics?.[0]?.kind, message: after.pairDiagnostics?.[0]?.message, overlapVolumeMm3: after.pairDiagnostics?.[0]?.overlapVolumeMm3, collisions: after.results?.length },
    };
  });
  expect(result.type).not.toBe("fixture-generation-error");
  expect(result.linkCount).toBe(24);
  expect(result.pathLengthMm).toBeCloseTo(24 * 68.4, 3);
  expect(result.movementMm).toBeCloseTo(34.2, 2);
  expect(result.before.type).toBe("occt-interference-result");
  expect(result.before.checkedPairs).toBe(1);
  expect(result.before.kind).toBe("separated");
  expect(result.before.collisions).toBe(0);
  expect(result.after.type).toBe("occt-interference-result");
  expect(result.after.checkedPairs).toBe(1);
  expect(result.after.kind).toBe("volume-interference");
  expect(result.after.overlapVolumeMm3).toBeGreaterThan(0);
  expect(result.after.collisions).toBe(1);
});
