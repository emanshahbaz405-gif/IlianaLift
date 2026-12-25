/* global describe, expect, it */
import {
  solveElevatorTractionPose,
  solveEscalatorChainPose,
  type ElevatorTractionDefinition,
  type EscalatorTrackDefinition,
} from "../src/engineering/mechanismKinematics";
import { createEngineeringProject, deriveEngineeringProject, updateEngineeringMechanism, updateElevatorParametersAndLegacyDesign } from "../src/engineering/engineeringProjectModel";

const elevator = (reeving: "1:1" | "2:1"): ElevatorTractionDefinition => ({
  kind: "elevator-traction",
  reeving,
  sheavePitchRadiusMm: 250,
  ropeCount: 4,
  carSuspensionPoints: [
    { x: -300, y: -250, z: 0 }, { x: 300, y: -250, z: 0 },
    { x: -300, y: 250, z: 0 }, { x: 300, y: 250, z: 0 },
  ],
  counterweightSuspensionPoints: [
    { x: -100, y: -200, z: 0 }, { x: 100, y: -200, z: 0 },
    { x: -100, y: 200, z: 0 }, { x: 100, y: 200, z: 0 },
  ],
  initialCarZMm: 8100,
  initialCounterweightZMm: 8100,
  carTravelMinZMm: 500,
  carTravelMaxZMm: 18000,
  counterweightTravelMinZMm: 500,
  counterweightTravelMaxZMm: 18000,
  shaftPitFloorZMm: 0,
  shaftOverheadCeilingZMm: 22000,
  carHeightMm: 2200,
  requiredPitClearanceMm: 500,
  requiredOverheadClearanceMm: 1800,
});

const escalator: EscalatorTrackDefinition = {
  kind: "escalator-chain",
  closedPath: [
    { x: 0, y: 0, z: 0 }, { x: 400, y: 0, z: 0 },
    { x: 400, y: 0, z: 200 }, { x: 0, y: 0, z: 200 },
    { x: 0, y: 0, z: 0 },
  ],
  chainPitchMm: 100,
  sprocketToothCount: 12,
  driveSprocketCenter: { x: 200, y: 0, z: 0 },
  idlerSprocketCenter: { x: 200, y: 0, z: 200 },
  chainSpacingMm: 800,
  rollerAxleOffsetMm: 200,
};

describe("Central elevator and escalator mechanism kinematics", () => {
  it("couples car, counterweight and traction sheave for 1:1 reeving", () => {
    const pose = solveElevatorTractionPose(elevator("1:1"), Math.PI / 2);
    expect(pose.ropeLinearTravelMm).toBeCloseTo(250 * Math.PI / 2, 8);
    expect(pose.carDisplacementMm).toBeCloseTo(-pose.ropeLinearTravelMm, 8);
    expect(pose.counterweightDisplacementMm).toBeCloseTo(pose.ropeLinearTravelMm, 8);
    expect(pose.ropeCount).toBe(4);
    expect(pose.carSuspensionPoints[0].z).toBeCloseTo(-pose.ropeLinearTravelMm, 8);
    expect(pose.counterweightSuspensionPoints[0].z).toBeCloseTo(pose.ropeLinearTravelMm, 8);
    expect(pose.carZMm + pose.counterweightZMm).toBeCloseTo(16200, 8);
  });

  it("applies half car and counterweight travel for 2:1 reeving", () => {
    const pose = solveElevatorTractionPose(elevator("2:1"), Math.PI / 2);
    expect(pose.carDisplacementMm).toBeCloseTo(-pose.ropeLinearTravelMm / 2, 8);
    expect(pose.counterweightDisplacementMm).toBeCloseTo(pose.ropeLinearTravelMm / 2, 8);
  });

  it("rejects a sheave command that would cross the car hard travel stop", () => {
    expect(() => solveElevatorTractionPose(elevator("1:1"), Math.PI * 40)).toThrow(/hard travel limits/);
  });

  it("rejects car travel limits that violate pit or overhead clearance", () => {
    const invalid = { ...elevator("1:1"), carTravelMaxZMm: 18100 };
    expect(() => solveElevatorTractionPose(invalid, 0)).toThrow(/pit or overhead clearance envelope/);
  });

  it("closes the escalator step chain and distributes links at chain pitch", () => {
    const pose = solveEscalatorChainPose(escalator, 150);
    expect(pose.pathLengthMm).toBe(1200);
    expect(pose.linkCount).toBe(12);
    expect(pose.linkPositions).toHaveLength(12);
    expect(pose.leftChainLinkPositions).toHaveLength(12);
    expect(pose.rightChainLinkPositions).toHaveLength(12);
    expect(pose.stepRollerPairs).toHaveLength(12);
    expect(pose.rightChainLinkPositions[0].y - pose.leftChainLinkPositions[0].y).toBeCloseTo(800, 8);
    expect(pose.driveSprocketRadiusMm).toBeCloseTo(100 / (2 * Math.sin(Math.PI / 12)), 8);
    expect(pose.driveSprocketAngleRad).toBeCloseTo(150 / pose.driveSprocketRadiusMm, 8);
  });

  it("wraps every chain link around the closed path after one complete loop", () => {
    const initial = solveEscalatorChainPose(escalator, 0);
    const looped = solveEscalatorChainPose(escalator, initial.pathLengthMm);
    expect(looped.linkPositions).toEqual(initial.linkPositions);
    expect(looped.leftChainLinkPositions).toEqual(initial.leftChainLinkPositions);
    expect(looped.rightChainLinkPositions).toEqual(initial.rightChainLinkPositions);
  });

  it("rejects an open escalator chain path", () => {
    expect(() => solveEscalatorChainPose({ ...escalator, closedPath: escalator.closedPath.slice(0, -1) }, 0)).toThrow(/explicitly closed/);
  });
  it("stores and derives elevator mechanism pose through the central project model", () => {
    const project = createEngineeringProject("elevator", "Central elevator mechanism");
    const updated = updateEngineeringMechanism(project, elevator("2:1"), Math.PI / 2);
    const derived = deriveEngineeringProject(updated);
    expect(derived.mechanismPose && "reeving" in derived.mechanismPose ? derived.mechanismPose.reeving : undefined).toBe("2:1");
    expect(derived.mechanismPose && "carDisplacementMm" in derived.mechanismPose ? derived.mechanismPose.carDisplacementMm : undefined).toBeCloseTo(-250 * Math.PI / 4, 8);
    expect(derived.parts.find(part => part.id === "car-main")?.z).toBeCloseTo(8100 - 250 * Math.PI / 4, 8);
    expect(derived.parts.find(part => part.id === "door-main")?.z).toBeCloseTo(8100 - 250 * Math.PI / 4, 8);
    expect(derived.parts.find(part => part.id === "counterweight-main")?.z).toBeCloseTo(8100 + 250 * Math.PI / 4, 8);
  });

  it("moves traction rope paths and 2:1 moving pulleys with the central elevator pose", () => {
    const base = updateElevatorParametersAndLegacyDesign(
      createEngineeringProject("elevator", "Rope path motion"),
      { tractionRopeCount: 4, tractionRopeDiameterMm: 10, tractionSheaveDiameterMm: 500, tractionSuspensionRatio: 2 },
    );
    const initialModel = deriveEngineeringProject(base).elevatorCadModel;
    const initialRope = initialModel?.paths?.[0];
    expect(initialRope).toBeDefined();
    const updated = updateEngineeringMechanism(base, elevator("2:1"), Math.PI / 2);
    const derived = deriveEngineeringProject(updated);
    const movedRope = derived.elevatorCadModel?.paths?.[0];
    expect(movedRope).toBeDefined();
    expect(movedRope?.points[2].z).toBeCloseTo((initialRope?.points[2].z || 0) - 250 * Math.PI / 4, 8);
    expect(derived.parts.find(part => part.id === "traction-sheave-car")?.z).toBeCloseTo(
      (initialModel?.parts.find(part => part.id === "traction-sheave-car")?.z || 0) - 250 * Math.PI / 4, 8,
    );
    expect(derived.parts.find(part => part.id === "traction-sheave-counterweight")?.z).toBeCloseTo(
      (initialModel?.parts.find(part => part.id === "traction-sheave-counterweight")?.z || 0) + 250 * Math.PI / 4, 8,
    );
  });

  it("stores and derives escalator chain pose through the central project model", () => {
    const project = createEngineeringProject("escalator", "Central escalator mechanism");
    const updated = updateEngineeringMechanism(project, escalator, 150);
    const derived = deriveEngineeringProject(updated);
    expect(derived.mechanismPose && "linkCount" in derived.mechanismPose ? derived.mechanismPose.linkCount : undefined).toBe(12);
    expect(derived.mechanismPose && "linkPositions" in derived.mechanismPose ? derived.mechanismPose.linkPositions : []).toHaveLength(12);
  });

});
