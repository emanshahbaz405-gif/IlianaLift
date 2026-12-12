/* global describe, expect, it */
import { detectMeshInterferences, solveSketchNumerically, type CadKernelSketch } from "../src/engineering/cadKernel";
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
});
