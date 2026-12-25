/* global describe, expect, it */
import { selectCadMotionFramesForExactCheck, evaluateCadJointTolerances, motionInputToSolverValue, motionSolverValueToDisplay, simulateAssemblyMotion, type CadJoint } from "../src/engineering/cadKernel";
import type { EngineeringPart } from "../src/engineering/engineeringProjectModel";

const part = (id: string, x: number): EngineeringPart => ({
  id, kind: "motion-safety-reference", name: id, x, y: 0, z: 0,
  width: 10, depth: 10, height: 10, material: "reference", editable: true,
});
const missingAnchorDriver = (): CadJoint => ({
  id: "broken-driver", kind: "revolute", parentPartId: "missing-anchor", childPartId: "moving",
  offset: { x: 0, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value: 0,
});

describe("Assembly motion failure safety", () => {
  it("rejects a structurally invalid driver joint before producing motion frames", () => {
    const source = [part("ground", 0), part("moving", 20)];
    expect(() => simulateAssemblyMotion(source, [missingAnchorDriver()], "broken-driver", 0, 1, 5))
      .toThrow("حرکت به دلیل وجود اتصال نامعتبر متوقف شد");
  });

  it("refuses to simulate a partially invalid assembly instead of silently dropping invalid joints", () => {
    const source = [part("ground", 0), part("moving", 20), part("idler", 40)];
    const validDriver: CadJoint = {
      id: "valid-driver", kind: "slider", parentPartId: "ground", childPartId: "moving",
      offset: { x: 0, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value: 0,
    };
    const invalidUnrelatedJoint: CadJoint = {
      id: "invalid-unrelated", kind: "fixed", parentPartId: "missing-part", childPartId: "idler",
      offset: { x: 0, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z",
    };
    expect(() => simulateAssemblyMotion(source, [validDriver, invalidUnrelatedJoint], "valid-driver", 0, 100, 5))
      .toThrow("حرکت به دلیل وجود اتصال نامعتبر متوقف شد");
  });

  it("rejects a non-finite frame count instead of silently returning an empty motion", () => {
    expect(() => simulateAssemblyMotion(
      [part("ground", 0), part("moving", 20)],
      [missingAnchorDriver()],
      "broken-driver",
      0,
      1,
      Number.NaN,
    )).toThrow("تعداد فریم معتبر نیست");
  });


  it("evaluates joint interface tolerances without constraining permitted joint motion", () => {
    const fixed: CadJoint = { id: "fixed", kind: "fixed", parentPartId: "base", childPartId: "moving", offset: { x: 0, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value: 0, linearToleranceMm: 0.1, angularToleranceDeg: 0.1 };
    const within = evaluateCadJointTolerances([part("base",0),part("moving",0.05)], [fixed])[0];
    expect(within.state).toBe("within-tolerance");
    expect(within.linearResidualMm).toBeCloseTo(0.05, 8);

    const exceeded = evaluateCadJointTolerances([part("base",0),part("moving",1)], [fixed])[0];
    expect(exceeded.state).toBe("exceeded");
    expect(exceeded.linearResidualMm).toBeCloseTo(1, 8);

    const angular = evaluateCadJointTolerances([part("base",0),{ ...part("moving",0), rotationZ: Math.PI / 180 }], [fixed])[0];
    expect(angular.state).toBe("exceeded");
    expect(angular.angularResidualDeg).toBeCloseTo(1, 6);

    const slider: CadJoint = { ...fixed, id: "slider", kind: "slider", axis: "x" };
    const freeSlide = evaluateCadJointTolerances([part("base",0),part("moving",2500)], [slider])[0];
    expect(freeSlide.state).toBe("within-tolerance");
    expect(freeSlide.linearResidualMm).toBeCloseTo(0, 8);
  });

  it("converts rotational driver degrees to solver radians while keeping slider values in millimetres", () => {
    expect(motionInputToSolverValue("revolute", 90)).toBeCloseTo(Math.PI / 2, 12);
    expect(motionInputToSolverValue("screw", 180)).toBeCloseTo(Math.PI, 12);
    expect(motionInputToSolverValue("slider", 2500)).toBe(2500);
    expect(motionSolverValueToDisplay("revolute", Math.PI)).toBeCloseTo(180, 12);
    expect(motionSolverValueToDisplay("slider", 2500)).toBe(2500);
  });

  it("selects a bounded, evenly spaced set of solved frames for exact B-rep refinement", () => {
    const source = [part("ground", 0), part("moving", 10)];
    const driver: CadJoint = {
      id: "valid-driver", kind: "revolute", parentPartId: "ground", childPartId: "moving",
      offset: { x: 10, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value: 0,
    };
    const frames = simulateAssemblyMotion(source, [driver], "valid-driver", 0, Math.PI / 2, 20);
    const selected = selectCadMotionFramesForExactCheck(frames, 5);

    expect(selected).toHaveLength(5);
    expect(selected[0].index).toBe(0);
    expect(selected[selected.length - 1].index).toBe(19);
    expect(selected.every(frame => frame.status.motionFrameState === "solved")).toBe(true);
    expect(selectCadMotionFramesForExactCheck(frames, 50)).toHaveLength(20);
  });

  it("reports swept interference when a valid slider assembly crosses an obstacle between solved poses", () => {
    const ground: EngineeringPart = { ...part("ground", 0), kind: "shaft", width: 10, depth: 10, height: 10 };
    const moving = part("moving", 0);
    const obstacle = part("obstacle", 50);
    const driver: CadJoint = {
      id: "crossing-slider",
      kind: "slider",
      parentPartId: ground.id,
      childPartId: moving.id,
      offset: { x: 0, y: 0, z: 0 },
      childOffset: { x: 0, y: 0, z: 0 },
      axis: "x",
      value: 0,
    };

    const frames = simulateAssemblyMotion([ground, moving, obstacle], [driver], driver.id, 0, 100, 5);
    expect(frames.every(frame => frame.status.solved)).toBe(true);
    expect(frames.some(frame => frame.status.collisionPairs?.some(pair =>
      [pair.firstId, pair.secondId].sort().join("|") === "moving|obstacle",
    ))).toBe(true);
    expect(frames.some(frame => frame.status.sweptCollisionPairs?.some(pair =>
      [pair.firstId, pair.secondId].sort().join("|") === "moving|obstacle",
    ))).toBe(true);
    expect(frames.every(frame => frame.status.sweptSamplingDiagnostics?.capped !== true)).toBe(true);
  });

  it("keeps a fully converged reference motion fully applicable", () => {
    const source = [part("ground", 0), part("moving", 10)];
    const driver: CadJoint = {
      id: "valid-driver", kind: "revolute", parentPartId: "ground", childPartId: "moving",
      offset: { x: 10, y: 0, z: 0 }, childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value: 0,
    };
    const frames = simulateAssemblyMotion(source, [driver], "valid-driver", 0, Math.PI / 4, 4);
    expect(frames).toHaveLength(4);
    expect(frames.every(frame => frame.status.solved && frame.status.motionFrameState === "solved")).toBe(true);
  });
});
