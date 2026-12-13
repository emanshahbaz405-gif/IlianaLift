/* global describe, expect, it */
import { solveSketchNumerically, type CadKernelSketch } from "../src/engineering/cadKernel";

type ReferenceCase = {
  id: string;
  points: Array<{ x: number; y: number }>;
  constraints: CadKernelSketch["constraints"];
  expected: {
    jacobianRank: number;
    degreesOfFreedom: number;
    equationCount: number;
    redundantEquations: number;
    singularity: "regular" | "near-singular" | "singular" | "not-applicable";
  };
};

const referenceCases: ReferenceCase[] = [
  {
    id: "regular-independent-distance-and-x-distance",
    points: [{ x: 0, y: 0 }, { x: 10, y: 0.1 }],
    constraints: [
      { id: "length", kind: "point-distance", entityIds: ["line"], pointIndex: 0, secondPointIndex: 1, value: Math.hypot(10, 0.1) },
      { id: "horizontal-span", kind: "x-distance", entityIds: ["line"], pointIndex: 0, secondPointIndex: 1, value: 10 },
    ],
    expected: { jacobianRank: 2, degreesOfFreedom: 2, equationCount: 2, redundantEquations: 0, singularity: "regular" },
  },
  {
    id: "near-singular-nearly-parallel-distance-gradients",
    points: [{ x: 0, y: 0 }, { x: 10, y: 0.0001 }],
    constraints: [
      { id: "length", kind: "point-distance", entityIds: ["line"], pointIndex: 0, secondPointIndex: 1, value: Math.hypot(10, 0.0001) },
      { id: "horizontal-span", kind: "x-distance", entityIds: ["line"], pointIndex: 0, secondPointIndex: 1, value: 10 },
    ],
    expected: { jacobianRank: 2, degreesOfFreedom: 2, equationCount: 2, redundantEquations: 0, singularity: "near-singular" },
  },
  {
    id: "singular-zero-length-distance-derivative",
    points: [{ x: 0, y: 0 }, { x: 0, y: 0 }],
    constraints: [
      { id: "zero-length", kind: "point-distance", entityIds: ["line"], pointIndex: 0, secondPointIndex: 1, value: 0 },
    ],
    expected: { jacobianRank: 0, degreesOfFreedom: 4, equationCount: 1, redundantEquations: 1, singularity: "singular" },
  },
  {
    id: "redundant-but-nondegenerate-duplicate-horizontal",
    points: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
    constraints: [
      { id: "horizontal-primary", kind: "horizontal", entityIds: ["line"] },
      { id: "horizontal-duplicate", kind: "horizontal", entityIds: ["line"] },
    ],
    expected: { jacobianRank: 1, degreesOfFreedom: 3, equationCount: 2, redundantEquations: 1, singularity: "not-applicable" },
  },
];

const buildSketch = (fixture: ReferenceCase): CadKernelSketch => ({
  id: fixture.id,
  name: fixture.id,
  plane: "XY",
  entities: [{ id: "line", kind: "polyline", points: fixture.points }],
  constraints: fixture.constraints,
});

describe("Sketch singularity and Jacobian reference fixtures", () => {
  referenceCases.forEach(fixture => {
    it(`${fixture.id} reports the independently expected rank and DOF`, () => {
      const result = solveSketchNumerically(buildSketch(fixture), 0);
      expect(result.solverStatus).toMatchObject(fixture.expected);
      expect(result.solverStatus?.linearSolver).toBe("householder-qr-pivoted");
      expect(result.solverStatus?.rankMethod).toBe("one-sided-jacobi-svd");
      expect(result.solverStatus?.converged).toBe(true);
      expect(Number.isFinite(result.solverStatus?.conditionRatio)).toBe(true);
      if (fixture.expected.singularity === "near-singular") {
        expect(result.solverStatus?.conditionRatio).toBeGreaterThan(0);
        expect(result.solverStatus?.conditionRatio).toBeLessThan(1e-5);
      }
      if (fixture.expected.singularity === "singular") {
        expect(result.solverStatus?.conditionRatio).toBeLessThan(1e-8);
      }
    });
  });


  it("uses the QR least-squares path to reduce a near-singular sketch residual", () => {
    const sketch: CadKernelSketch = {
      id: "near-singular-recovery",
      name: "Near-singular recovery",
      plane: "XY",
      entities: [{ id: "line", kind: "polyline", points: [{ x: 0, y: 0 }, { x: 10, y: 0.0001 }] }],
      constraints: [
        { id: "target-length", kind: "point-distance", entityIds: ["line"], pointIndex: 0, secondPointIndex: 1, value: 10.001 },
        { id: "fixed-x-span", kind: "x-distance", entityIds: ["line"], pointIndex: 0, secondPointIndex: 1, value: 10 },
      ],
    };
    const result = solveSketchNumerically(sketch, 160, 1e-6);
    expect(result.solverStatus?.linearSolver).toBe("householder-qr-pivoted");
    expect(result.solverStatus?.rankMethod).toBe("one-sided-jacobi-svd");
    expect(result.solverStatus?.converged).toBe(true);
    expect(result.solverStatus?.residual).toBeLessThan(1e-6);
    expect(Math.abs(result.entities[0].points[1].y-result.entities[0].points[0].y)).toBeGreaterThan(0.1);
  });

  it("keeps the reported rank and DOF deterministic across repeated evaluations", () => {
    const fixture = referenceCases.find(item => item.id === "near-singular-nearly-parallel-distance-gradients")!;
    const source = buildSketch(fixture);
    const first = solveSketchNumerically(source, 0).solverStatus;
    const second = solveSketchNumerically(source, 0).solverStatus;
    expect(second).toEqual(first);
    expect(source.entities[0].points).toEqual(fixture.points);
  });
});
