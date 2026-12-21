/* global describe, expect, it */
import { applyCadJoints, solveAssemblyKinematics, type CadJoint } from "../src/engineering/cadKernel";
import type { EngineeringPart } from "../src/engineering/engineeringProjectModel";

const makePart = (id: string, x: number, rotationZ = 0): EngineeringPart => ({
  id, kind: "assembly-reference", name: id, x, y: 0, z: 0,
  width: 10, depth: 10, height: 10, material: "reference", editable: true, rotationZ,
});
const makeJoint = (kind: CadJoint["kind"], patch: Partial<CadJoint> = {}): CadJoint => ({
  id: "reference-joint", kind, parentPartId: "ground", childPartId: "link",
  offset: { x: 10, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 },
  axis: "z", value: 0, ratio: 1, ...patch,
});

describe("Spatial single-joint mobility reference cases", () => {
  const fixtures: Array<{ kind: CadJoint["kind"]; expectedDof: number; joint: CadJoint }> = [
    { kind: "fixed", expectedDof: 0, joint: makeJoint("fixed") },
    { kind: "revolute", expectedDof: 1, joint: makeJoint("revolute") },
    { kind: "slider", expectedDof: 1, joint: makeJoint("slider", { axis: "x" }) },
    { kind: "distance", expectedDof: 5, joint: makeJoint("distance", { offset: { x: 0, y: 0, z: 0 }, value: 10 }) },
    { kind: "cylindrical", expectedDof: 2, joint: makeJoint("cylindrical", { axis: "x" }) },
    { kind: "screw", expectedDof: 1, joint: makeJoint("screw", { axis: "x", pitchMm: 20 }) },
    { kind: "planar", expectedDof: 3, joint: makeJoint("planar") },
    { kind: "ball", expectedDof: 3, joint: makeJoint("ball") },
  ];

  for (const fixture of fixtures) {
    it("matches the reference mobility for a " + fixture.kind + " joint", () => {
      const result = solveAssemblyKinematics(
        [makePart("ground", 0), makePart("link", 10)],
        [fixture.joint],
        "ground",
        { mode: "spatial" },
      );
      expect(result.status.solved).toBe(true);
      expect(result.status.referenceMobility).toMatchObject({
        jointKind: fixture.kind,
        expected: fixture.expectedDof,
        observed: fixture.expectedDof,
        matches: true,
      });
      expect(result.status.residual).toBeLessThanOrEqual(0.05);
    });
  }
});

describe("Gear and belt angular coupling references", () => {
  const cases: Array<{ kind: "gear" | "belt"; ratio: number; parentAngle: number; phase: number; label: string }> = [
    { kind: "gear", ratio: 2, parentAngle: 0.4, phase: 0.1, label: "external gear counter-rotation" },
    { kind: "gear", ratio: -1.5, parentAngle: -0.35, phase: -0.2, label: "signed gear ratio and phase" },
    { kind: "belt", ratio: 1.5, parentAngle: 0.3, phase: -0.15, label: "open-belt same-direction coupling" },
    { kind: "belt", ratio: -1.5, parentAngle: 0.3, phase: 0.05, label: "crossed-belt opposite-direction coupling" },
  ];

  for (const fixture of cases) {
    it("preserves " + fixture.label + " in both apply and solve paths", () => {
      const childAngle = -fixture.ratio * fixture.parentAngle + fixture.phase;
      const parts = [makePart("ground", 0, fixture.parentAngle), makePart("link", 10, childAngle)];
      const joint = makeJoint(fixture.kind, {
        ratio: fixture.ratio,
        value: fixture.phase,
        offset: { x: 10, y: 0, z: 0 },
      });

      const applied = applyCadJoints(parts, [joint]);
      expect(applied.find(item => item.id === "link")?.rotationZ).toBeCloseTo(childAngle, 6);

      const solved = solveAssemblyKinematics(parts, [joint], "ground", { mode: "spatial" });
      expect(solved.status.solved).toBe(true);
      expect(solved.status.residual).toBeLessThanOrEqual(0.05);
      expect(solved.parts.find(item => item.id === "link")?.rotationZ).toBeCloseTo(childAngle, 5);
    });
  }

  it("rejects zero and non-finite transmission ratios before solving", () => {
    const parts = [makePart("ground", 0), makePart("link", 10)];
    for (const ratio of [0, Number.NaN, Number.POSITIVE_INFINITY]) {
      const issues = solveAssemblyKinematics(parts, [makeJoint("gear", { ratio })], "ground").status.issues;
      expect(issues.length).toBeGreaterThan(0);
    }
  });
});
