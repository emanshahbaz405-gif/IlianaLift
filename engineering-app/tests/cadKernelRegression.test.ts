/* global describe, expect, it */
import { detectMeshInterferences, detectSweptMeshInterferences, getSweptMeshSamplingDiagnostics, sampleSketchEntity, solveAssemblyKinematics, solveSketchNumerically, validateCadJoints, type CadJoint, type CadKernelSketch } from "../src/engineering/cadKernel";
import * as THREE from "three";
import { createRationalBSplineEvaluator, measureAdaptiveCurveLength } from "../src/engineering/sketchCurves";
import { buildGroupTransformPatches, getGroupTransformAnchorPartId, getRigidAssemblyPartIds, getUniformGroupScaleFactor, translateEngineeringParts, validateCadAssemblies } from "../src/engineering/cadAdvanced";
import type { EngineeringPart } from "../src/engineering/engineeringProjectModel";

const lineSketch = (constraints: CadKernelSketch["constraints"]): CadKernelSketch => ({
  id: "sketch-line",
  name: "Regression line",
  plane: "XY",
  entities: [{
    id: "line-1",
    kind: "polyline",
    points: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
  }],
  constraints,
});

const part = (id: string, x: number, width: number, y = 0, z = 0, depth = 10, height = 10): EngineeringPart => ({
  id,
  kind: "test-solid",
  name: id,
  x,
  y,
  z,
  width,
  depth,
  height,
  material: "test",
  editable: true,
});

describe("Assembly graph validation", () => {
  const parts = [part("assembly-part-a", 0, 10), part("assembly-part-b", 20, 10)];
  it("accepts a valid nested assembly tree with unique existing part references", () => {
    const assemblies = [
      { id: "root-assembly", name: "Root", partIds: ["assembly-part-a"] },
      { id: "child-assembly", name: "Child", partIds: ["assembly-part-b"], parentAssemblyId: "root-assembly" },
    ];
    expect(validateCadAssemblies(parts, assemblies)).toEqual([]);
  });

  it("reports missing parent, missing part and duplicate membership", () => {
    const assemblies = [
      { id: "invalid-assembly", name: "Invalid", partIds: ["missing-part", "assembly-part-a", "assembly-part-a"], parentAssemblyId: "missing-parent" },
    ];
    const codes = validateCadAssemblies(parts, assemblies).map(issue => issue.code);
    expect(codes).toContain("missing-parent");
    expect(codes).toContain("missing-part");
    expect(codes).toContain("duplicate-part");
  });

  it("detects self-parenting and cycles in nested assembly references", () => {
    const assemblies = [
      { id: "cycle-a", name: "A", partIds: ["assembly-part-a"], parentAssemblyId: "cycle-b" },
      { id: "cycle-b", name: "B", partIds: ["assembly-part-b"], parentAssemblyId: "cycle-a" },
      { id: "self-parent", name: "Self", partIds: [], parentAssemblyId: "self-parent" },
    ];
    const codes = validateCadAssemblies(parts, assemblies).map(issue => issue.code);
    expect(codes).toContain("cycle");
    expect(codes).toContain("self-parent");
  });
});

describe("Assembly joint input validation", () => {
  const parts = [part("joint-parent", 0, 10), part("joint-child", 20, 10)];
  const makeTestJoint = (patch: Partial<CadJoint> = {}): CadJoint => ({
    id: "joint-valid",
    kind: "revolute",
    parentPartId: "joint-parent",
    childPartId: "joint-child",
    offset: { x: 0, y: 0, z: 0 },
    childOffset: { x: 0, y: 0, z: 0 },
    axis: "z",
    value: 0,
    rotationOffset: { x: 0, y: 0, z: 0 },
    ...patch,
  });

  it("accepts a complete finite revolute joint without changing its input", () => {
    const source = makeTestJoint();
    expect(validateCadJoints(parts, [source])).toEqual([]);
    expect(source.value).toBe(0);
  });

  it("reports invalid axis, missing references, self-links and non-finite offsets with distinct codes", () => {
    const invalid = makeTestJoint({
      axis: "q" as CadJoint["axis"],
      parentPartId: "missing",
      childOffset: { x: Number.NaN, y: 0, z: 0 },
      offset: { x: 0, y: Number.POSITIVE_INFINITY, z: 0 },
    });
    const codes = validateCadJoints(parts, [invalid]).map(issue => issue.code);
    expect(codes).toContain("missing-part");
    expect(codes).toContain("invalid-axis");
    expect(codes).toContain("non-finite-offset");
    expect(codes).toContain("non-finite-child-offset");
    expect(validateCadJoints([parts[0]], [makeTestJoint({ childPartId: "joint-parent" })]).map(issue => issue.code)).toContain("self-link");
  });

  it("validates all optional motion values, gear ratios, screw pitch and rotation offsets", () => {
    const invalid = makeTestJoint({
      kind: "gear",
      value: Number.NaN,
      secondaryValue: Number.NaN,
      tertiaryValue: Number.NaN,
      ratio: 0,
      rotationOffset: { x: 0, y: Number.NaN, z: 0 },
    });
    const codes = validateCadJoints(parts, [invalid]).map(issue => issue.code);
    expect(codes).toContain("non-finite-value");
    expect(codes).toContain("non-finite-secondary-value");
    expect(codes).toContain("non-finite-tertiary-value");
    expect(codes).toContain("zero-ratio");
    expect(codes).toContain("non-finite-rotation-offset");
    expect(validateCadJoints(parts, [makeTestJoint({ kind: "screw", pitchMm: 0 })]).map(issue => issue.code)).toContain("invalid-pitch");
  });

  it("rejects every duplicate joint ID before the kinematic solver receives the joints", () => {
    const duplicateA = makeTestJoint();
    const duplicateB = makeTestJoint({ parentPartId: "joint-child", childPartId: "joint-parent" });
    const issues = validateCadJoints(parts, [duplicateA, duplicateB]);
    expect(issues.some(issue => issue.code === "duplicate-id")).toBe(true);
    const solved = solveAssemblyKinematics(parts, [duplicateA, duplicateB], "joint-parent");
    expect(solved.status.issues.some(issue => issue.code === "duplicate-id")).toBe(true);
    expect(solved.status.jointCount).toBe(0);
  });
});

describe("CAD kernel deterministic regression cases", () => {
  it("reports the exact degrees of freedom for an unconstrained two-point line", () => {
    const source = lineSketch([]);
    const first = solveSketchNumerically(source);
    const second = solveSketchNumerically(source);

    expect(first.solverStatus).toMatchObject({
      state: "under-constrained",
      converged: true,
      degreesOfFreedom: 4,
      equationCount: 0,
      residual: 0,
    });
    expect(second.solverStatus).toEqual(first.solverStatus);
    expect(source.entities[0].points).toEqual([{ x: 0, y: 0 }, { x: 10, y: 0 }]);
  });

  it("reports redundant constraints separately from a converged solution", () => {
    const source = lineSketch([
      { id: "horizontal-a", kind: "horizontal", entityIds: ["line-1"] },
      { id: "horizontal-b", kind: "horizontal", entityIds: ["line-1"] },
    ]);
    const result = solveSketchNumerically(source);

    expect(result.solverStatus?.converged).toBe(true);
    expect(result.solverStatus?.state).toBe("over-constrained");
    expect(result.solverStatus?.equationCount).toBe(2);
    expect(result.solverStatus?.jacobianRank).toBe(1);
    expect(result.solverStatus?.redundantEquations).toBe(1);
    expect(Math.abs(result.entities[0].points[1].y - result.entities[0].points[0].y)).toBeLessThanOrEqual(1e-5);
  });

  it("reports redundant constraints by their own stable IDs", () => {
    const source = lineSketch([
      { id: "horizontal-primary", kind: "horizontal", entityIds: ["line-1"] },
      { id: "horizontal-duplicate", kind: "horizontal", entityIds: ["line-1"] },
    ]);
    const result = solveSketchNumerically(source);
    const diagnostics = result.solverStatus?.constraintDiagnostics || [];
    expect(diagnostics).toHaveLength(2);
    expect(diagnostics.find(item => item.constraintId === "horizontal-primary")?.state).toBe("satisfied");
    expect(diagnostics.find(item => item.constraintId === "horizontal-duplicate")?.state).toBe("redundant");
  });

  it("reports each contradictory constraint independently instead of only a sketch-wide failure", () => {
    const source = lineSketch([
      { id: "horizontal-conflict", kind: "horizontal", entityIds: ["line-1"] },
      { id: "vertical-conflict", kind: "vertical-distance", entityIds: ["line-1"], value: 10 },
    ]);
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.state).toBe("inconsistent");
    expect(result.solverStatus?.constraintDiagnostics?.map(item => item.constraintId)).toEqual(["horizontal-conflict", "vertical-conflict"]);
    expect(result.solverStatus?.constraintDiagnostics?.every(item => item.state === "violated")).toBe(true);
  });

  it("reports invalid constraint references explicitly", () => {
    const source = lineSketch([{ id: "missing-entity", kind: "horizontal", entityIds: ["missing-line"] }]);
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.constraintDiagnostics?.[0]).toMatchObject({ constraintId: "missing-entity", state: "invalid" });
  });

  it("uses analytic line-to-arc tangency and reports a violated contact independently", () => {
    const source: CadKernelSketch = {
      id: "line-arc-tangent", name: "Line arc tangent", plane: "XY",
      entities: [
        { id: "line", kind: "polyline", points: [{ x: -10, y: 6 }, { x: 10, y: 6 }] },
        { id: "arc", kind: "arc", points: [{ x: 0, y: 0 }], radius: 5, startAngleRad: 0, endAngleRad: Math.PI },
      ],
      constraints: [
        { id: "fix-line", kind: "fixed", entityIds: ["line"], reference: { points: [{ x: -10, y: 6 }, { x: 10, y: 6 }] } },
        { id: "fix-arc", kind: "fixed", entityIds: ["arc"], reference: { points: [{ x: 0, y: 0 }], radius: 5, startAngleRad: 0, endAngleRad: Math.PI } },
        { id: "line-arc-tangent", kind: "tangent", entityIds: ["line", "arc"] },
      ],
    };
    const result = solveSketchNumerically(source, 0);
    const diagnostic = result.solverStatus?.constraintDiagnostics?.find(item => item.constraintId === "line-arc-tangent");
    expect(diagnostic?.state).toBe("violated");
    expect(diagnostic?.residual).toBeCloseTo(1, 3);
  });

  it("recognizes an exact line-to-arc tangency on the supported arc span", () => {
    const source: CadKernelSketch = {
      id: "exact-line-arc-tangent", name: "Exact line arc tangent", plane: "XY",
      entities: [
        { id: "line", kind: "polyline", points: [{ x: -10, y: 5 }, { x: 10, y: 5 }] },
        { id: "arc", kind: "arc", points: [{ x: 0, y: 0 }], radius: 5, startAngleRad: 0, endAngleRad: Math.PI },
      ],
      constraints: [
        { id: "fix-line", kind: "fixed", entityIds: ["line"], reference: { points: [{ x: -10, y: 5 }, { x: 10, y: 5 }] } },
        { id: "fix-arc", kind: "fixed", entityIds: ["arc"], reference: { points: [{ x: 0, y: 0 }], radius: 5, startAngleRad: 0, endAngleRad: Math.PI } },
        { id: "line-arc-tangent", kind: "tangent", entityIds: ["line", "arc"] },
      ],
    };
    const result = solveSketchNumerically(source, 0);
    expect(result.solverStatus?.constraintDiagnostics?.find(item => item.constraintId === "line-arc-tangent")?.residual).toBeLessThanOrEqual(1e-5);
  });

  it("checks spline-to-line tangency with refined curve sampling without altering spline controls", () => {
    const spline = {
      id: "spline", kind: "spline" as const,
      points: [{ x: -5, y: 0 }, { x: 0, y: 5 }, { x: 5, y: 0 }],
      degree: 2, weights: [1, 1, 1], knots: [0, 0, 0, 1, 1, 1],
    };
    const line = { id: "line", kind: "polyline" as const, points: [{ x: -6, y: 2.5 }, { x: 6, y: 2.5 }] };
    const source: CadKernelSketch = {
      id: "spline-line-tangent", name: "Spline line tangent", plane: "XY",
      entities: [spline, line],
      constraints: [
        { id: "fix-spline", kind: "fixed", entityIds: ["spline"], reference: { points: spline.points.map(point => ({ ...point })) } },
        { id: "fix-line", kind: "fixed", entityIds: ["line"], reference: { points: line.points.map(point => ({ ...point })) } },
        { id: "spline-line-tangent", kind: "tangent", entityIds: ["spline", "line"] },
      ],
    };
    const result = solveSketchNumerically(source, 0);
    const diagnostic = result.solverStatus?.constraintDiagnostics?.find(item => item.constraintId === "spline-line-tangent");
    expect(diagnostic?.residual).toBeLessThan(0.02);
    expect(result.entities.find(entity => entity.id === "spline")!.points).toEqual(spline.points);
  });

  it("rejects mutually contradictory horizontal and vertical-distance constraints", () => {
    const source = lineSketch([
      { id: "horizontal", kind: "horizontal", entityIds: ["line-1"] },
      { id: "vertical-distance", kind: "vertical-distance", entityIds: ["line-1"], value: 10 },
    ]);
    const first = solveSketchNumerically(source);
    const second = solveSketchNumerically(source);

    expect(first.solverStatus?.state).toBe("inconsistent");
    expect(first.solverStatus?.converged).toBe(false);
    expect(first.solverStatus?.residual).toBeGreaterThan(1e-5);
    expect(second.solverStatus).toEqual(first.solverStatus);
  });


  it("solves an angular driving dimension between two selected sketch segments", () => {
    const source: CadKernelSketch = {
      id: "angular-driving-dimension", name: "Angular dimension", plane: "XY",
      entities: [
        { id: "horizontal", kind: "polyline", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] },
        { id: "vertical", kind: "polyline", points: [{ x: 0, y: 0 }, { x: 0, y: 10 }] },
      ],
      constraints: [],
      dimensions: [{ id: "angle-90", entityId: "horizontal", secondEntityId: "vertical", kind: "angle", value: 90, driving: true, segmentIndex: 0, secondSegmentIndex: 0 }],
    };
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.dimensionDiagnostics?.[0]).toMatchObject({ dimensionId: "angle-90", state: "satisfied", residual: 0 });
  });

  it("solves a point-to-point driving distance dimension", () => {
    const source = lineSketch([]);
    source.dimensions = [{ id: "point-distance-10", entityId: "line-1", kind: "distance", value: 10, driving: true, pointIndex: 0, secondPointIndex: 1 }];
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.dimensionDiagnostics?.[0]).toMatchObject({ dimensionId: "point-distance-10", state: "satisfied", residual: 0 });
  });

  it("solves horizontal and vertical point-to-point driving dimensions", () => {
    const source = lineSketch([]);
    source.dimensions = [
      { id: "x-distance-10", entityId: "line-1", kind: "horizontal-distance", value: 10, driving: true, pointIndex: 0, secondPointIndex: 1 },
      { id: "y-distance-0", entityId: "line-1", kind: "vertical-distance", value: 0, driving: true, pointIndex: 0, secondPointIndex: 1 },
    ];
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.dimensionDiagnostics?.every(item => item.state === "satisfied")).toBe(true);
  });

  it("solves a concentric relation between two circular entities", () => {
    const source: CadKernelSketch = {
      id: "concentric-circles", name: "Concentric circles", plane: "XY",
      entities: [
        { id: "outer", kind: "circle", points: [{ x: 0, y: 0 }], radius: 20 },
        { id: "inner", kind: "circle", points: [{ x: 4, y: 3 }], radius: 10 },
      ],
      constraints: [{ id: "concentric-centers", kind: "concentric", entityIds: ["outer", "inner"] }],
    };
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.constraintDiagnostics?.[0]?.state).toBe("satisfied");
    expect(result.entities[0].points[0].x).toBeCloseTo(result.entities[1].points[0].x, 4);
    expect(result.entities[0].points[0].y).toBeCloseTo(result.entities[1].points[0].y, 4);
  });

  it("solves a selected point-to-point coincidence relation", () => {
    const source: CadKernelSketch = {
      id: "coincident-selected-points", name: "Coincident points", plane: "XY",
      entities: [
        { id: "first-line", kind: "polyline", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }] },
        { id: "second-line", kind: "polyline", points: [{ x: 12, y: 5 }, { x: 20, y: 5 }] },
      ],
      constraints: [{ id: "selected-coincidence", kind: "coincident", entityIds: ["first-line", "second-line"], pointIndex: 1, secondPointIndex: 0 }],
    };
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.constraintDiagnostics?.[0]?.state).toBe("satisfied");
    expect(result.entities[0].points[1].x).toBeCloseTo(result.entities[1].points[0].x, 4);
    expect(result.entities[0].points[1].y).toBeCloseTo(result.entities[1].points[0].y, 4);
  });

  it("reports when swept collision sampling reaches its configured safety cap", () => {
    const start = [part("fast-moving", 0, 10)];
    const end = [part("fast-moving", 100, 10)];
    const diagnostics = getSweptMeshSamplingDiagnostics(start, end, { maxStepMm: 0.1, maxSamples: 2 });
    expect(diagnostics.requestedSteps).toBeGreaterThan(2);
    expect(diagnostics.usedSteps).toBe(2);
    expect(diagnostics.maxSamples).toBe(2);
    expect(diagnostics.capped).toBe(true);
  });

  it("detects a mesh collision that occurs between clear motion endpoints", () => {
    const start = [part("moving", 0, 10), part("obstacle", 50, 10)];
    const end = [part("moving", 100, 10), part("obstacle", 50, 10)];
    expect(detectMeshInterferences(start)).toEqual([]);
    expect(detectMeshInterferences(end)).toEqual([]);
    const swept = detectSweptMeshInterferences(start, end, { maxStepMm: 2 });
    expect(swept).toHaveLength(1);
    expect([swept[0].firstId, swept[0].secondId].sort()).toEqual(["moving", "obstacle"]);
    expect(swept[0].sampleAlpha).toBeGreaterThan(0);
    expect(swept[0].sampleAlpha).toBeLessThan(1);
  });

  it("expands a rigid group and keeps its external revolute and internal fixed joints satisfied after a group edit", () => {
    const parts = [part("frame", 0, 20), part("arm", 0, 10), part("bracket", 10, 5)];
    const joints: CadJoint[] = [
      { id: "frame-arm-hinge", kind: "revolute", parentPartId: "frame", childPartId: "arm", offset: { x: 0, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value: 0 },
      { id: "arm-bracket-fixed", kind: "fixed", parentPartId: "arm", childPartId: "bracket", offset: { x: 10, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", rotationOffset: { x: 0, y: 0, z: 0 } },
    ];
    const groupIds = getRigidAssemblyPartIds(parts, [], joints, ["arm"]);
    expect(groupIds).toEqual(["arm", "bracket"]);
    const edited = translateEngineeringParts(parts, groupIds, { x: 15, y: 7, z: 0 });
    const anchorId = getGroupTransformAnchorPartId(parts, joints, groupIds, groupIds[0]);
    expect(anchorId).toBe("frame");
    const solved = solveAssemblyKinematics(edited, joints, anchorId, { mode: "planar" });
    expect(solved.status.solved).toBe(true);
    expect(solved.status.jointDiagnostics?.every(item => item.state === "satisfied")).toBe(true);
    expect(solved.parts.find(item => item.id === "frame")?.x).toBeCloseTo(0, 3);
    expect(solved.parts.find(item => item.id === "arm")?.x).toBeCloseTo(0, 1);
    expect(solved.parts.find(item => item.id === "bracket")?.x).toBeCloseTo(10, 1);
    expect(joints[0].offset).toEqual({ x: 0, y: 0, z: 0 });
    expect(joints[1].offset).toEqual({ x: 10, y: 0, z: 0 });
  });


  it("rejects invalid assembly links before a transform can be committed", () => {
    const parts = [part("frame", 0, 10), part("arm", 10, 10)];
    const issues = validateCadJoints(parts, [
      { id: "missing-parent", kind: "fixed", parentPartId: "absent", childPartId: "arm", offset: { x: 0, y: 0, z: 0 }, axis: "z" },
      { id: "self-link", kind: "fixed", parentPartId: "arm", childPartId: "arm", offset: { x: 0, y: 0, z: 0 }, axis: "z" },
    ]);
    expect(issues.map(issue => issue.code)).toEqual(["missing-part", "self-link"]);
  });

  it("does not accept contradictory fixed-joint constraints after an assembly edit", () => {
    const parts = [part("frame", 0, 10), part("arm", 10, 10)];
    const joints: CadJoint[] = [
      { id: "fixed-reference", kind: "fixed", parentPartId: "frame", childPartId: "arm", offset: { x: 10, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z" },
      { id: "fixed-contradiction", kind: "fixed", parentPartId: "frame", childPartId: "arm", offset: { x: 25, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z" },
    ];
    const solved = solveAssemblyKinematics(parts, joints, "frame");
    expect(solved.status.solved).toBe(false);
    expect(solved.status.jointDiagnostics?.some(item => item.state === "violated")).toBe(true);
  });

  it("detects intersecting closed box meshes and reports the same pair on repeat runs", () => {
    const input = [part("left", 0, 10), part("overlap", 5, 10)];
    const first = detectMeshInterferences(input);
    const second = detectMeshInterferences(input);

    expect(first.map((item) => [item.first.id, item.second.id, item.method])).toEqual([
      ["left", "overlap", "mesh-bvh"],
    ]);
    expect(second.map((item) => [item.first.id, item.second.id, item.method])).toEqual(
      first.map((item) => [item.first.id, item.second.id, item.method]),
    );
  });

  it("does not report separated box meshes as interference", () => {
    const result = detectMeshInterferences([part("left", 0, 10), part("right", 11, 10)]);
    expect(result).toEqual([]);
  });

  it("detects a fully contained closed mesh even when the surfaces do not intersect", () => {
    const result = detectMeshInterferences([part("outer", 0, 20, 0, 0, 20, 20), part("inner", 5, 2, 5, 5, 2, 2)]);
    expect(result.map((item) => [item.first.id, item.second.id, item.method])).toEqual([
      ["outer", "inner", "mesh-containment"],
    ]);
  });

  it("rotates a selected rigid group without changing the relative distance between part centers", () => {
    const parts = [part("first", 0, 10), part("second", 20, 10)];
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const patches = buildGroupTransformPatches(parts, ["first", "second"], {
      pivot: { x: 10, y: 5, z: 5 },
      position: { x: 10, y: 5, z: 5 },
      quaternion: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
      scale: { x: 1, y: 1, z: 1 },
      unit: 1,
    });
    const updated = parts.map(source => ({ ...source, ...patches.find(item => item.id === source.id)?.patch }));
    const center = (item: EngineeringPart) => new THREE.Vector3(item.x + item.width / 2, item.z + item.height / 2, item.y + item.depth / 2);
    expect(center(updated[0]).distanceTo(center(updated[1]))).toBeCloseTo(20, 6);
    expect(updated[0].rotationZ).toBeCloseTo(-Math.PI / 2, 6);
    expect(updated[1].rotationZ).toBeCloseTo(-Math.PI / 2, 6);
  });

  it("applies one uniform scale factor to every group dimension and center offset", () => {
    const source = part("scaled", 10, 10, 20, 30, 20, 30);
    expect(getUniformGroupScaleFactor({ x: 1.5, y: 1, z: 1 })).toBe(1.5);
    const patches = buildGroupTransformPatches([source], ["scaled"], {
      pivot: { x: 0, y: 0, z: 0 },
      position: { x: 0, y: 0, z: 0 },
      quaternion: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 2, y: 1, z: 1 },
      unit: 1,
    });
    expect(patches[0].patch).toMatchObject({
      x: 20, y: 40, z: 60, width: 20, depth: 40, height: 60,
    });
  });

  it("keeps an externally hinged rigid group and its internal fixed link solvable after rotation", () => {
    const parts = [part("frame", 0, 10), part("arm", 0, 10), part("bracket", 10, 10)];
    const joints: CadJoint[] = [
      { id: "frame-arm-hinge", kind: "revolute", parentPartId: "frame", childPartId: "arm", offset: { x: 0, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value: 0 },
      { id: "arm-bracket-fixed", kind: "fixed", parentPartId: "arm", childPartId: "bracket", offset: { x: 10, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", rotationOffset: { x: 0, y: 0, z: 0 } },
    ];
    const groupIds = getRigidAssemblyPartIds(parts, [], joints, ["arm"]);
    expect(groupIds).toEqual(["arm", "bracket"]);
    expect(getGroupTransformAnchorPartId(parts, joints, groupIds, "arm")).toBe("frame");
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const patches = buildGroupTransformPatches(parts, groupIds, {
      pivot: { x: 10, y: 5, z: 5 },
      position: { x: 10, y: 5, z: 5 },
      quaternion: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
      scale: { x: 1, y: 1, z: 1 },
      unit: 1,
    });
    const transformed = parts.map(source => ({ ...source, ...patches.find(item => item.id === source.id)?.patch }));
    const solved = solveAssemblyKinematics(transformed, joints, "frame", { mode: "planar" });
    expect(solved.status.solved).toBe(true);
    expect(solved.status.jointDiagnostics?.every(item => item.state === "satisfied")).toBe(true);
    expect(joints[0].offset).toEqual({ x: 0, y: 0, z: 0 });
    expect(joints[1].offset).toEqual({ x: 10, y: 0, z: 0 });
  });


  it("constrains a point to the analytic endpoint of a fixed circular arc", () => {
    const arc = {
      id: "arc-1", kind: "arc" as const, points: [{ x: 0, y: 0 }],
      radius: 10, startAngleRad: 0, endAngleRad: Math.PI / 2,
    };
    const source: CadKernelSketch = {
      id: "arc-point", name: "Arc point relation", plane: "XY",
      entities: [arc, { id: "point-1", kind: "polyline", points: [{ x: 0, y: 14 }] }],
      constraints: [
        { id: "fix-arc", kind: "fixed", entityIds: ["arc-1"], reference: {
          points: [{ x: 0, y: 0 }], radius: 10, startAngleRad: 0, endAngleRad: Math.PI / 2,
        } },
        { id: "point-on-arc", kind: "point-on-curve", entityIds: ["arc-1", "point-1"], secondPointIndex: 0 },
      ],
    };
    const result = solveSketchNumerically(source);
    const point = result.entities.find(entity => entity.id === "point-1")!.points[0];
    expect(result.solverStatus?.converged).toBe(true);
    expect(point.x).toBeCloseTo(0, 3);
    expect(point.y).toBeCloseTo(10, 3);
  });

  it("constrains a point to a fixed rational spline without replacing the spline control points", () => {
    const spline = {
      id: "spline-1", kind: "spline" as const,
      points: [{ x: 0, y: 0 }, { x: 5, y: 10 }, { x: 10, y: 0 }],
      degree: 2, weights: [1, 1, 1], knots: [0, 0, 0, 1, 1, 1],
    };
    const source: CadKernelSketch = {
      id: "spline-point", name: "Spline point relation", plane: "XY",
      entities: [spline, { id: "point-2", kind: "polyline", points: [{ x: 5, y: 14 }] }],
      constraints: [
        { id: "fix-spline", kind: "fixed", entityIds: ["spline-1"], reference: {
          points: spline.points.map(point => ({ ...point })),
        } },
        { id: "point-on-spline", kind: "point-on-curve", entityIds: ["spline-1", "point-2"], secondPointIndex: 0 },
      ],
    };
    const result = solveSketchNumerically(source);
    const point = result.entities.find(entity => entity.id === "point-2")!.points[0];
    expect(result.solverStatus?.converged).toBe(true);
    expect(Math.abs(point.y)).toBeLessThan(11);
    const solvedControlPoints = result.entities.find(entity => entity.id === "spline-1")!.points;
    solvedControlPoints.forEach((controlPoint, index) => {
      expect(controlPoint.x).toBeCloseTo(spline.points[index].x, 5);
      expect(controlPoint.y).toBeCloseTo(spline.points[index].y, 5);
    });
  });

  it("flags duplicate driving dimensions as redundant without losing convergence", () => {
    const source = lineSketch([]);
    source.dimensions = [
      { id: "length-primary", entityId: "line-1", kind: "length", value: 10, driving: true },
      { id: "length-duplicate", entityId: "line-1", kind: "length", value: 10, driving: true },
    ];
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.converged).toBe(true);
    expect(result.solverStatus?.state).toBe("over-constrained");
    expect(result.solverStatus?.dimensionDiagnostics?.find(item => item.dimensionId === "length-duplicate")?.state).toBe("redundant");
  });

  it("reports incompatible driving dimensions on the same segment as inconsistent", () => {
    const source = lineSketch([]);
    source.dimensions = [
      { id: "length-10", entityId: "line-1", kind: "length", value: 10, driving: true },
      { id: "length-20", entityId: "line-1", kind: "length", value: 20, driving: true },
    ];
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.state).toBe("inconsistent");
    expect(result.solverStatus?.converged).toBe(false);
    expect(result.solverStatus?.dimensionDiagnostics?.every(item => item.state === "violated")).toBe(true);
  });

  it("keeps near-parallel angular dimensions numerically finite and deterministic", () => {
    const source: CadKernelSketch = {
      id: "near-parallel-angle", name: "Near parallel angle", plane: "XY",
      entities: [
        { id: "base", kind: "polyline", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }] },
        { id: "sloped", kind: "polyline", points: [{ x: 0, y: 0 }, { x: 100, y: 0.01 }] },
      ],
      constraints: [],
      dimensions: [{ id: "small-angle", entityId: "base", secondEntityId: "sloped", kind: "angle", value: 0.00572957795, driving: true, segmentIndex: 0, secondSegmentIndex: 0 }],
    };
    const first = solveSketchNumerically(source);
    const second = solveSketchNumerically(source);
    expect(Number.isFinite(first.solverStatus?.residual)).toBe(true);
    expect(first.solverStatus).toEqual(second.solverStatus);
    expect(first.solverStatus?.dimensionDiagnostics?.[0]?.state).toBe("satisfied");
  });

  it("reports a driving dimension with a missing second entity as invalid", () => {
    const source = lineSketch([]);
    source.dimensions = [{
      id: "missing-second-entity", entityId: "line-1", secondEntityId: "missing-line",
      kind: "distance", value: 10, driving: true, pointIndex: 0, secondPointIndex: 0,
    }];
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.state).toBe("inconsistent");
    expect(result.solverStatus?.dimensionDiagnostics?.[0]).toMatchObject({
      dimensionId: "missing-second-entity", state: "invalid",
    });
  });

  it("uses analytic arc length and closed-curve perimeter for driving dimensions", () => {
    const source: CadKernelSketch = {
      id: "curve-dimensions", name: "Curve dimensions", plane: "XY",
      entities: [
        { id: "arc-length", kind: "arc", points: [{ x: 0, y: 0 }], radius: 10, startAngleRad: 0, endAngleRad: Math.PI / 2 },
        { id: "circle-length", kind: "circle", points: [{ x: 30, y: 0 }], radius: 5 },
      ],
      constraints: [],
      dimensions: [
        { id: "arc-dimension", entityId: "arc-length", kind: "length", value: 5 * Math.PI, driving: true },
        { id: "circle-dimension", entityId: "circle-length", kind: "length", value: 10 * Math.PI, driving: true },
      ],
    };
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.converged).toBe(true);
    expect(result.solverStatus?.residual).toBeLessThanOrEqual(1e-5);
  });


  it("solves independent major and minor ellipse radii and ratio constraints together", () => {
    const source: CadKernelSketch = {
      id: "ellipse-radii", name: "Ellipse radii", plane: "XY",
      entities: [{ id: "ellipse", kind: "ellipse", points: [{ x: 0, y: 0 }], radius: 10, minorRadius: 4 }],
      constraints: [
        { id: "ellipse-major", kind: "radius", entityIds: ["ellipse"], value: 12 },
        { id: "ellipse-minor", kind: "minor-radius", entityIds: ["ellipse"], value: 6 },
        { id: "ellipse-ratio", kind: "ellipse-ratio", entityIds: ["ellipse"], value: 0.5 },
      ],
    };
    const result = solveSketchNumerically(source);
    const ellipse = result.entities[0];
    expect(result.solverStatus?.converged).toBe(true);
    expect(ellipse.radius).toBeCloseTo(12, 4);
    expect(ellipse.minorRadius).toBeCloseTo(6, 4);
    expect(result.solverStatus?.constraintDiagnostics?.map(item => item.state)).toEqual(["satisfied", "satisfied", "redundant"]);
  });

  it("moves a selected point onto an ellipse while preserving the ellipse geometry", () => {
    const ellipse = { id: "ellipse", kind: "ellipse" as const, points: [{ x: 0, y: 0 }], radius: 10, minorRadius: 5 };
    const point = { id: "point", kind: "polyline" as const, points: [{ x: 0, y: 8 }] };
    const source: CadKernelSketch = {
      id: "point-on-ellipse", name: "Point on ellipse", plane: "XY",
      entities: [ellipse, point],
      constraints: [
        { id: "fix-ellipse", kind: "fixed", entityIds: ["ellipse"], reference: {
          points: [{ x: 0, y: 0 }], radius: 10, minorRadius: 5,
        } },
        { id: "point-on-ellipse", kind: "point-on-ellipse", entityIds: ["ellipse", "point"], secondPointIndex: 0 },
      ],
    };
    const result = solveSketchNumerically(source);
    const solvedPoint = result.entities.find(entity => entity.id === "point")!.points[0];
    expect(result.solverStatus?.converged).toBe(true);
    expect(solvedPoint.x).toBeCloseTo(0, 4);
    expect(Math.abs(solvedPoint.y)).toBeCloseTo(5, 3);
    expect(result.entities.find(entity => entity.id === "ellipse")?.minorRadius).toBeCloseTo(5, 5);
  });

  it("solves multiple driving dimensions on separate segments of one multi-segment profile", () => {
    const source: CadKernelSketch = {
      id: "multi-segment-driving", name: "Multi segment dimensions", plane: "XY",
      entities: [{
        id: "profile", kind: "polyline",
        points: [{ x: 0, y: 0 }, { x: 8, y: 1 }, { x: 9, y: 9 }],
      }],
      constraints: [],
      dimensions: [
        { id: "first-segment-length", entityId: "profile", kind: "length", value: 12, driving: true, segmentIndex: 0 },
        { id: "second-segment-length", entityId: "profile", kind: "length", value: 15, driving: true, segmentIndex: 1 },
      ],
    };
    const result = solveSketchNumerically(source);
    const points = result.entities[0].points;
    const firstLength = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
    const secondLength = Math.hypot(points[2].x - points[1].x, points[2].y - points[1].y);
    expect(result.solverStatus?.converged).toBe(true);
    expect(firstLength).toBeCloseTo(12, 3);
    expect(secondLength).toBeCloseTo(15, 3);
    expect(result.solverStatus?.dimensionDiagnostics?.every(item => item.state === "satisfied")).toBe(true);
  });

  it("preserves endpoint coincidence and tangent continuity across a three-arc chain", () => {
    const source: CadKernelSketch = {
      id: "three-arc-chain", name: "Three arc continuity", plane: "XY",
      entities: [
        { id: "arc-1", kind: "arc", points: [{ x: 0, y: 0 }], radius: 10, startAngleRad: 0, endAngleRad: Math.PI / 2 },
        { id: "arc-2", kind: "arc", points: [{ x: 0, y: 20 }], radius: 10, startAngleRad: -Math.PI / 2, endAngleRad: 0 },
        { id: "arc-3", kind: "arc", points: [{ x: 20, y: 20 }], radius: 10, startAngleRad: Math.PI, endAngleRad: Math.PI * 1.5 },
      ],
      constraints: [
        { id: "join-1", kind: "coincident", entityIds: ["arc-1", "arc-2"], pointIndex: 1, secondPointIndex: 0 },
        { id: "tangent-1", kind: "tangent", entityIds: ["arc-1", "arc-2"] },
        { id: "join-2", kind: "coincident", entityIds: ["arc-2", "arc-3"], pointIndex: 1, secondPointIndex: 0 },
        { id: "tangent-2", kind: "tangent", entityIds: ["arc-2", "arc-3"] },
      ],
    };
    const result = solveSketchNumerically(source);
    const diagnostics = result.solverStatus?.constraintDiagnostics || [];
    expect(result.solverStatus?.converged).toBe(true);
    expect(diagnostics).toHaveLength(4);
    expect(diagnostics.every(item => item.state === "satisfied" || item.state === "redundant")).toBe(true);
    expect(diagnostics.every(item => item.residual <= 1e-5)).toBe(true);
  });

  it("drives the total rational spline length rather than a sampled chord", () => {
    const spline = {
      id: "dimensioned-rational-spline", kind: "spline" as const,
      points: [{ x: 0, y: 0 }, { x: 5, y: 10 }, { x: 10, y: 0 }],
      degree: 2, weights: [1, 1, 1], knots: [0, 0, 0, 1, 1, 1],
    };
    const initial = sampleSketchEntity(spline, 2048);
    const initialLength = initial.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point.x - initial[index].x, point.y - initial[index].y), 0);
    const targetLength = initialLength * 1.08;
    const source: CadKernelSketch = {
      id: "spline-total-length", name: "Spline total length", plane: "XY",
      entities: [spline], constraints: [],
      dimensions: [{ id: "spline-total-length-dimension", entityId: spline.id, kind: "length", value: targetLength, driving: true }],
    };
    const result = solveSketchNumerically(source);
    const solved = sampleSketchEntity(result.entities[0], 2048);
    const solvedLength = solved.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point.x - solved[index].x, point.y - solved[index].y), 0);
    expect(result.solverStatus?.converged).toBe(true);
    expect(result.solverStatus?.dimensionDiagnostics?.[0]?.state).toBe("satisfied");
    expect(solvedLength).toBeCloseTo(targetLength, 2);
  });

  it("solves a combined arc endpoint, tangency, radius, and line-length constraint set", () => {
    const source: CadKernelSketch = {
      id: "combined-arc-line-constraints", name: "Combined arc and line", plane: "XY",
      entities: [
        { id: "arc", kind: "arc", points: [{ x: 0, y: 0 }], radius: 4, startAngleRad: -Math.PI / 2, endAngleRad: Math.PI / 2 },
        { id: "line", kind: "polyline", points: [{ x: 0, y: 4 }, { x: 10, y: 4 }] },
      ],
      constraints: [
        { id: "arc-line-join", kind: "coincident", entityIds: ["arc", "line"], pointIndex: 1, secondPointIndex: 0 },
        { id: "arc-line-tangent", kind: "tangent", entityIds: ["line", "arc"], segmentIndex: 0 },
      ],
      dimensions: [
        { id: "arc-radius-4", entityId: "arc", kind: "radius", value: 4, driving: true },
        { id: "line-length-10", entityId: "line", kind: "length", segmentIndex: 0, value: 10, driving: true },
      ],
    };
    const result = solveSketchNumerically(source);
    expect(result.solverStatus?.converged).toBe(true);
    expect(result.solverStatus?.constraintDiagnostics?.every(item => item.state === "satisfied" || item.state === "redundant")).toBe(true);
    expect(result.solverStatus?.dimensionDiagnostics?.every(item => item.state === "satisfied" || item.state === "redundant")).toBe(true);
    expect(result.solverStatus?.residual).toBeLessThanOrEqual(1e-5);
  });

  it("keeps a four-arc tangent chain stable across reversed and major sweeps", () => {
    const arcs = [
      { id: "arc-a", kind: "arc" as const, points: [{ x: 0, y: 0 }], radius: 10, startAngleRad: -Math.PI / 2, endAngleRad: 0 },
      { id: "arc-b", kind: "arc" as const, points: [{ x: 20, y: 0 }], radius: 10, startAngleRad: Math.PI, endAngleRad: Math.PI / 2 },
      { id: "arc-c", kind: "arc" as const, points: [{ x: 20, y: 20 }], radius: 10, startAngleRad: -Math.PI / 2, endAngleRad: Math.PI },
      { id: "arc-d", kind: "arc" as const, points: [{ x: 0, y: 20 }], radius: 10, startAngleRad: 0, endAngleRad: -Math.PI / 2 },
    ];
    const source: CadKernelSketch = {
      id: "four-arc-major-sweep-chain", name: "Four arc tangent chain", plane: "XY",
      entities: arcs,
      constraints: [
        ...arcs.map(arc => ({
          id: `fix-${arc.id}`, kind: "fixed", entityIds: [arc.id],
          reference: { points: arc.points.map(point => ({ ...point })), radius: arc.radius, startAngleRad: arc.startAngleRad, endAngleRad: arc.endAngleRad },
        })),
        { id: "join-a-b", kind: "coincident", entityIds: ["arc-a", "arc-b"], pointIndex: 1, secondPointIndex: 0 },
        { id: "tangent-a-b", kind: "tangent", entityIds: ["arc-a", "arc-b"] },
        { id: "join-b-c", kind: "coincident", entityIds: ["arc-b", "arc-c"], pointIndex: 1, secondPointIndex: 0 },
        { id: "tangent-b-c", kind: "tangent", entityIds: ["arc-b", "arc-c"] },
        { id: "join-c-d", kind: "coincident", entityIds: ["arc-c", "arc-d"], pointIndex: 1, secondPointIndex: 0 },
        { id: "tangent-c-d", kind: "tangent", entityIds: ["arc-c", "arc-d"] },
      ],
    };
    const result = solveSketchNumerically(source, 0);
    const diagnostics = result.solverStatus?.constraintDiagnostics || [];
    expect(result.solverStatus?.converged).toBe(true);
    expect(diagnostics).toHaveLength(10);
    expect(diagnostics.every(item => item.residual <= 1e-5)).toBe(true);
    expect(diagnostics.filter(item => item.constraintId.startsWith("tangent-")).every(item => item.state === "redundant")).toBe(true);
    expect(result.entities.map(entity => [entity.startAngleRad, entity.endAngleRad])).toEqual(
      arcs.map(arc => [arc.startAngleRad, arc.endAngleRad]),
    );
  });

  it("measures rational splines with circular and strongly weighted curvature within solver tolerance", () => {
    const splines = [
      {
        id: "rational-quarter-circle", kind: "spline" as const,
        points: [{ x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }],
        degree: 2, weights: [1, Math.SQRT1_2, 1], knots: [0, 0, 0, 1, 1, 1],
      },
      {
        id: "weighted-cubic", kind: "spline" as const,
        points: [{ x: 0, y: 0 }, { x: 0.5, y: 3 }, { x: 1, y: -3 }, { x: 1.5, y: 0 }],
        degree: 3, weights: [1, 0.15, 0.15, 1], knots: [0, 0, 0, 0, 1, 1, 1, 1],
      },
    ];
    for (const spline of splines) {
      const reference = sampleSketchEntity(spline, 8192);
      const referenceLength = reference.slice(1).reduce((sum, point, index) =>
        sum + Math.hypot(point.x - reference[index].x, point.y - reference[index].y), 0);
      const source: CadKernelSketch = {
        id: `length-${spline.id}`, name: "Rational spline length", plane: "XY",
        entities: [spline], constraints: [],
        dimensions: [{ id: `dimension-${spline.id}`, entityId: spline.id, kind: "length", value: referenceLength, driving: true }],
      };
      const result = solveSketchNumerically(source);
      expect(result.solverStatus?.converged).toBe(true);
      expect(result.solverStatus?.dimensionDiagnostics?.[0]?.state).toBe("satisfied");
      expect(result.solverStatus?.dimensionDiagnostics?.[0]?.residual).toBeLessThanOrEqual(1e-5);
    }
  });

  it("measures a non-uniform weighted NURBS adaptively within its explicit error tolerance", () => {
    const spline = {
      kind: "spline" as const,
      points: [{ x: 0, y: 0 }, { x: 2, y: 20 }, { x: 4, y: -10 }, { x: 8, y: 15 }, { x: 10, y: 0 }],
      degree: 3,
      knots: [0, 0, 0, 0, 0.1, 1, 1, 1, 1],
      weights: [1, 0.3, 2, 0.5, 1],
    };
    const evaluator = createRationalBSplineEvaluator(spline)!;
    const measured = measureAdaptiveCurveLength(evaluator.evaluate, evaluator.breakpoints, {
      absoluteTolerance: 1e-9, relativeTolerance: 1e-9,
    });
    const fixed = sampleSketchEntity(spline, 512);
    const fixedLength = fixed.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point.x - fixed[index].x, point.y - fixed[index].y), 0);
    expect(evaluator.breakpoints).toEqual([0.1]);
    expect(measured.converged).toBe(true);
    expect(measured.estimatedError).toBeLessThanOrEqual(1e-7);
    expect(measured.length).toBeCloseTo(31.5517336, 4);
    expect(Math.abs(measured.length - 31.5517336)).toBeLessThan(Math.abs(fixedLength - 31.5517336));
    expect(fixedLength).toBeLessThan(measured.length - 0.001);
  });

  it("uses adaptive NURBS length when evaluating a driving sketch dimension", () => {
    const spline = {
      id: "adaptive-length-driving-spline", kind: "spline" as const,
      points: [{ x: 0, y: 0 }, { x: 2, y: 20 }, { x: 4, y: -10 }, { x: 8, y: 15 }, { x: 10, y: 0 }],
      degree: 3, weights: [1, 0.3, 2, 0.5, 1], knots: [0, 0, 0, 0, 0.1, 1, 1, 1, 1],
    };
    const result = solveSketchNumerically({
      id: "adaptive-length-dimension", name: "Adaptive spline dimension", plane: "XY",
      entities: [spline], constraints: [],
      dimensions: [{
        id: "adaptive-spline-length", entityId: spline.id, kind: "length",
        value: 31.5517337799, driving: true,
      }],
    });
    expect(result.solverStatus?.converged).toBe(true);
    expect(result.solverStatus?.dimensionDiagnostics?.[0]?.state).toBe("satisfied");
    expect(result.solverStatus?.dimensionDiagnostics?.[0]?.residual).toBeLessThanOrEqual(1e-5);
  });

  it("converges to the analytic length of a rational quarter-circle with uniform knots", () => {
    const spline = {
      kind: "spline" as const,
      points: [{ x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }],
      degree: 2, weights: [1, Math.SQRT1_2, 1], knots: [0, 0, 0, 1, 1, 1],
    };
    const evaluator = createRationalBSplineEvaluator(spline)!;
    const measured = measureAdaptiveCurveLength(evaluator.evaluate, evaluator.breakpoints, {
      absoluteTolerance: 1e-10, relativeTolerance: 1e-10,
    });
    expect(measured.converged).toBe(true);
    expect(measured.length).toBeCloseTo(5 * Math.PI, 7);
    expect(measured.estimatedError).toBeLessThan(1e-8);
  });

  it("keeps adaptive NURBS length deterministic across repeated evaluations", () => {
    const spline = {
      kind: "spline" as const,
      points: [{ x: 0, y: 0 }, { x: 2, y: 20 }, { x: 4, y: -10 }, { x: 8, y: 15 }, { x: 10, y: 0 }],
      degree: 3, weights: [1, 0.3, 2, 0.5, 1], knots: [0, 0, 0, 0, 0.1, 1, 1, 1, 1],
    };
    const evaluator = createRationalBSplineEvaluator(spline)!;
    const first = measureAdaptiveCurveLength(evaluator.evaluate, evaluator.breakpoints);
    const second = measureAdaptiveCurveLength(evaluator.evaluate, evaluator.breakpoints);
    expect(first).toEqual(second);
    expect(first.converged).toBe(true);
  });

  it("reports near-singular but independent length and horizontal dimensions deterministically", () => {
    const source: CadKernelSketch = {
      id: "near-singular-length-horizontal", name: "Near singular dimensions", plane: "XY",
      entities: [{ id: "almost-horizontal", kind: "polyline", points: [{ x: 0, y: 0 }, { x: 100, y: 0.001 }] }],
      constraints: [],
      dimensions: [
        { id: "almost-horizontal-length", entityId: "almost-horizontal", kind: "length", value: Math.hypot(100, 0.001), driving: true },
        { id: "horizontal-projection", entityId: "almost-horizontal", kind: "horizontal-distance", value: 100, driving: true, pointIndex: 0, secondPointIndex: 1 },
      ],
    };
    const first = solveSketchNumerically(source);
    const second = solveSketchNumerically(source);
    expect(first.solverStatus).toEqual(second.solverStatus);
    expect(first.solverStatus?.converged).toBe(true);
    expect(first.solverStatus?.redundantEquations).toBe(0);
    expect(first.solverStatus?.singularity).toBe("near-singular");
    expect(first.solverStatus?.conditionRatio).toBeGreaterThan(1e-8);
    expect(first.solverStatus?.conditionRatio).toBeLessThan(1e-5);
  });

});
