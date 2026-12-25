/* global describe, expect, it */
import {
  createEngineeringProject,
  deriveEngineeringProject,
  updateEngineeringMechanism,
  updateElevatorParametersAndLegacyDesign,
} from "../src/engineering/engineeringProjectModel";
import {
  simulateAssemblyMotion,
  type CadJoint,
} from "../src/engineering/cadKernel";
import type { EngineeringPart } from "../src/engineering/engineeringProjectModel";

const getPart = (parts: EngineeringPart[], id: string): EngineeringPart => {
  const found = parts.find(part => part.id === id);
  if (!found) throw new Error(`Generated reference part not found: ${id}`);
  return found;
};

const sliderJoint = (id: string, parent: EngineeringPart, child: EngineeringPart, axis: "x" | "y" | "z"): CadJoint => ({
  id,
  kind: "slider",
  parentPartId: parent.id,
  childPartId: child.id,
  offset: { x: child.x - parent.x, y: child.y - parent.y, z: child.z - parent.z },
  childOffset: { x: 0, y: 0, z: 0 },
  axis,
  value: 0,
});

describe("Generated elevator and escalator motion reference integrations", () => {
  it("rebuilds the traction rope path and validates the full elevator travel sweep from the central project model", () => {
    const initial = updateElevatorParametersAndLegacyDesign(
      createEngineeringProject("elevator", "Full travel rope sweep"),
      { tractionRopeCount: 4, tractionRopeDiameterMm: 10, tractionSuspensionRatio: 1,
        tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 4 },
    );
    const definition = {
      kind: "elevator-traction" as const,
      reeving: "1:1" as const,
      sheavePitchRadiusMm: 200,
      ropeCount: 4,
      carSuspensionPoints: [
        { x: 250, y: 250, z: 0 }, { x: 750, y: 250, z: 0 },
        { x: 250, y: 750, z: 0 }, { x: 750, y: 750, z: 0 },
      ],
      counterweightSuspensionPoints: [
        { x: 1500, y: 250, z: 0 }, { x: 1600, y: 250, z: 0 },
        { x: 1500, y: 750, z: 0 }, { x: 1600, y: 750, z: 0 },
      ],
      initialCarZMm: 9000,
      initialCounterweightZMm: 9000,
      carTravelMinZMm: 500,
      carTravelMaxZMm: 17500,
      counterweightTravelMinZMm: 500,
      counterweightTravelMaxZMm: 17500,
      shaftPitFloorZMm: -1400,
      shaftOverheadCeilingZMm: 22200,
      carHeightMm: 2200,
      requiredPitClearanceMm: 500,
      requiredOverheadClearanceMm: 1800,
    };
    const project = updateEngineeringMechanism(initial, definition, 0);
    const derived = deriveEngineeringProject(project);
    expect(derived.mechanismMotionValidation?.status).not.toBe("not-configured");
    expect(derived.mechanismMotionValidation?.sampleCount).toBe(341);
    expect(derived.mechanismMotionValidation?.maximumStepMm).toBe(50);
    expect(derived.mechanismMotionValidation?.travelCoverage).toMatchObject({
      requestedMinCarZMm: 500, requestedMaxCarZMm: 17500,
      sampledMinCarZMm: 500, sampledMaxCarZMm: 17500, endpointsCovered: true,
    });
    expect(derived.mechanismMotionValidation?.travelCoverage.maximumObservedStepMm).toBeLessThanOrEqual(50);
    expect(derived.mechanismMotionValidation?.minimumClearances.some(item => item.id === "car-buffer-terminal-approach" && item.status === "input-required")).toBe(true);
    expect(derived.mechanismMotionValidation?.note).toMatch(/نمونه‌برداری‌شده/);
    expect(derived.elevatorCadModel?.paths?.length).toBe(4);
    expect(derived.mechanismMotionValidation?.minimumClearances.some(item => item.id === "car-left-rail")).toBe(true);
    expect(derived.clearanceAudit?.maintenance.status).toBe("blocked");
    expect(derived.clearanceAudit?.maintenance.findings.some(item => item.includes("داده انتهای کورس/بافر ناقص است"))).toBe(true);
  });

  it("drives the generated elevator car and counterweight along their guide axes", () => {
    const model = deriveEngineeringProject(createEngineeringProject("elevator", "Elevator motion integration"));
    const shaft = getPart(model.parts, "shaft-main");
    const car = getPart(model.parts, "car-main");
    const counterweight = getPart(model.parts, "counterweight-main");

    const carFrames = simulateAssemblyMotion(
      [shaft, car],
      [sliderJoint("elevator-car-guide", shaft, car, "z")],
      "elevator-car-guide",
      0,
      1000,
      6,
    );
    expect(carFrames.every(frame => frame.status.solved && frame.status.motionFrameState === "solved")).toBe(true);
    expect(carFrames[5].parts.find(part => part.id === car.id)!.z - car.z).toBeCloseTo(1000, 1);

    const counterweightFrames = simulateAssemblyMotion(
      [shaft, counterweight],
      [sliderJoint("elevator-counterweight-guide", shaft, counterweight, "z")],
      "elevator-counterweight-guide",
      0,
      -1000,
      6,
    );
    expect(counterweightFrames.every(frame => frame.status.solved && frame.status.motionFrameState === "solved")).toBe(true);
    expect(counterweightFrames[5].parts.find(part => part.id === counterweight.id)!.z - counterweight.z).toBeCloseTo(-1000, 1);
  });

  it("drives the generated escalator step-run envelope along the reference travel axis", () => {
    const model = deriveEngineeringProject(createEngineeringProject("escalator", "Escalator motion integration"));
    const stepRun = getPart(model.parts, "step-run");
    const referenceFrame: EngineeringPart = {
      id: "escalator-motion-reference-frame",
      kind: "shaft",
      name: "Fixed escalator motion reference",
      x: -100000,
      y: stepRun.y,
      z: stepRun.z,
      width: 10,
      depth: 10,
      height: 10,
      material: "test-reference-only",
      editable: false,
    };

    const frames = simulateAssemblyMotion(
      [referenceFrame, stepRun],
      [sliderJoint("escalator-step-run-driver", referenceFrame, stepRun, "x")],
      "escalator-step-run-driver",
      0,
      800,
      6,
    );

    expect(frames.every(frame => frame.status.solved && frame.status.motionFrameState === "solved")).toBe(true);
    expect(frames[5].parts.find(part => part.id === stepRun.id)!.x - stepRun.x).toBeCloseTo(800, 1);
  });
});
