/* global describe, expect, it */
import {
  solveElevatorTractionPose,
  sampleElevatorTractionSweep,
  solveEscalatorChainPose,
  buildEscalatorSprocketTrackGeometry,
  applyEscalatorChainManufacturerProfile,
  ESCALATOR_CHAIN_MANUFACTURER_PROFILES,
  type ElevatorTractionDefinition,
  type EscalatorTrackDefinition,
} from "../src/engineering/mechanismKinematics";
import { createEngineeringProject, deriveEngineeringProject, updateEngineeringMechanism, updateElevatorParametersAndLegacyDesign } from "../src/engineering/engineeringProjectModel";
import { buildEngineeringFeatureGraph } from "../src/engineering/cadFeatureGraph";
import { buildPulleyRopePath, solvePulleyCommonTangent } from "../src/engineering/pulleyRopeGeometry";
import { detectMeshInterferences } from "../src/engineering/cadKernel";
import { renderEscalatorChainLoopDrawing, renderEscalatorChainReferenceDrawing } from "../src/engineering/escalatorChainReferenceDrawing";
import { buildEscalatorChainAssembly } from "../src/engineering/mechanismAssemblyIntegration";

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
  rollerDiameterMm: 50,
  rollerWidthMm: 20,
  rollerRailClearanceMm: 0.5,
  guideRailProfileMm: {baseWidthMm:40,baseThicknessMm:8,webWidthMm:12,webHeightMm:30},
};

describe("Pulley rope geometry", () => {
  it("constructs an open rope path with tangent contacts and an explicit upper wrap", () => {
    const start = { x: -200, y: 0, z: 0 };
    const end = { x: 200, y: 0, z: 0 };
    const center = { x: 0, y: 0, z: 0 };
    const radius = 50;
    const path = buildPulleyRopePath(start, end, [{ center, radiusMm: radius }], {
      startBranch: -1,
      endBranch: 1,
      tangentModes: [],
      tangentBranches: [],
      wrapDirections: [-1],
      arcSegments: 24,
    });
    expect(path[0]).toEqual(start);
    expect(path[path.length - 1]).toEqual(end);
    expect(path.length).toBe(27);
    const entry = path[1];
    const exit = path[path.length - 2];
    const entryRadial = { x: entry.x - center.x, z: entry.z - center.z };
    const entryLine = { x: entry.x - start.x, z: entry.z - start.z };
    const exitRadial = { x: exit.x - center.x, z: exit.z - center.z };
    const exitLine = { x: end.x - exit.x, z: end.z - exit.z };
    expect(Math.hypot(entryRadial.x, entryRadial.z)).toBeCloseTo(radius, 8);
    expect(Math.hypot(exitRadial.x, exitRadial.z)).toBeCloseTo(radius, 8);
    expect(entryRadial.x * entryLine.x + entryRadial.z * entryLine.z).toBeCloseTo(0, 7);
    expect(exitRadial.x * exitLine.x + exitRadial.z * exitLine.z).toBeCloseTo(0, 7);
    expect(path.some(point => point.z > radius * 0.9)).toBe(true);
  });

  it("solves external and internal common tangents with perpendicular rope contact", () => {
    const first = { center: { x: 0, y: 0, z: 0 }, radiusMm: 10 };
    const second = { center: { x: 100, y: 0, z: 0 }, radiusMm: 20 };
    for (const mode of ["external", "internal"] as const) {
      const tangent = solvePulleyCommonTangent(first, second, mode, 1);
      const direction = tangent.tangentDirection;
      const firstRadial = { x: tangent.firstPoint.x - first.center.x, z: tangent.firstPoint.z - first.center.z };
      const secondRadial = { x: tangent.secondPoint.x - second.center.x, z: tangent.secondPoint.z - second.center.z };
      expect(firstRadial.x * direction.x + firstRadial.z * direction.z).toBeCloseTo(0, 7);
      expect(secondRadial.x * direction.x + secondRadial.z * direction.z).toBeCloseTo(0, 7);
    }
  });

  it("builds a tangent 2:1 reeving route through car, drive and counterweight pulleys", () => {
    const radius=50, y=0;
    const pulleys=[
      {center:{x:0,y,z:50},radiusMm:radius},
      {center:{x:300,y,z:300},radiusMm:radius},
      {center:{x:600,y,z:50},radiusMm:radius},
    ];
    const path=buildPulleyRopePath(
      {x:-50,y,z:500},{x:650,y,z:500},pulleys,
      {startBranch:1,endBranch:-1,tangentModes:["internal","internal"],tangentBranches:[-1,1],wrapDirections:[-1,-1,1],arcSegments:24},
    );
    expect(path).toHaveLength(77);
    const dot=(a:{x:number;z:number},b:{x:number;z:number})=>a.x*b.x+a.z*b.z;
    const assertTangent=(contact:{x:number;z:number},other:{x:number;z:number},center:{x:number;y:number;z:number})=>{
      const radial={x:contact.x-center.x,z:contact.z-center.z};
      const line={x:other.x-contact.x,z:other.z-contact.z};
      expect(Math.abs(dot(radial,line))).toBeLessThan(1e-5);
      expect(Math.hypot(radial.x,radial.z)).toBeCloseTo(radius,7);
    };
    assertTangent(path[1],path[0],pulleys[0].center);
    assertTangent(path[25],path[26],pulleys[0].center);
    assertTangent(path[26],path[25],pulleys[1].center);
    assertTangent(path[50],path[51],pulleys[1].center);
    assertTangent(path[51],path[50],pulleys[2].center);
    assertTangent(path[75],path[76],pulleys[2].center);
    expect(path[0]).toEqual({x:-50,y,z:500});
    expect(path[path.length-1]).toEqual({x:650,y,z:500});
  });

  it("rejects an internal tangent when the pulley pitch circles overlap", () => {
    expect(() => solvePulleyCommonTangent(
      { center: { x: 0, y: 0, z: 0 }, radiusMm: 60 },
      { center: { x: 100, y: 0, z: 0 }, radiusMm: 50 },
      "internal",
      1,
    )).toThrow(/too close/);
  });
});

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

  it("samples both hard travel endpoints and preserves reeving coupling over the complete car stroke", () => {
    const definition = {
      ...elevator("1:1"),
      counterweightTravelMinZMm: -2000,
      counterweightTravelMaxZMm: 20000,
    };
    const poses = sampleElevatorTractionSweep(definition, 50, 500);
    expect(poses[0].carZMm).toBeCloseTo(definition.carTravelMinZMm, 8);
    expect(poses[poses.length - 1].carZMm).toBeCloseTo(definition.carTravelMaxZMm, 8);
    expect(poses).toHaveLength(Math.ceil((definition.carTravelMaxZMm - definition.carTravelMinZMm) / 50) + 1);
    for (const pose of poses) {
      expect(pose.carDisplacementMm + pose.counterweightDisplacementMm).toBeCloseTo(0, 7);
    }
    expect(() => sampleElevatorTractionSweep(definition, 1, 10)).toThrow(/sample budget/);
  });

  it("rejects a sheave command that would cross the car hard travel stop", () => {
    expect(() => solveElevatorTractionPose(elevator("1:1"), Math.PI * 40)).toThrow(/hard travel limits/);
  });

  it("rejects car travel limits that violate pit or overhead clearance", () => {
    const invalid = { ...elevator("1:1"), carTravelMaxZMm: 18100 };
    expect(() => solveElevatorTractionPose(invalid, 0)).toThrow(/pit or overhead clearance envelope/);
  });

  it("generates tangent sprocket arcs with distinct forward and return runs", () => {
    const arcSegments = 96;
    const centerDistance = (2400 - escalator.sprocketToothCount * escalator.chainPitchMm) / 2;
    const generatedDefinition: EscalatorTrackDefinition = {
      ...escalator,
      closedPath: [],
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: centerDistance, y: 0, z: 0 },
    };
    const geometry = buildEscalatorSprocketTrackGeometry(generatedDefinition, arcSegments);
    expect(geometry.closedPath[0]).toEqual(geometry.closedPath[geometry.closedPath.length - 1]);
    expect(geometry.driveSprocketArc).toHaveLength(arcSegments + 1);
    expect(geometry.idlerSprocketArc).toHaveLength(arcSegments + 1);
    expect(geometry.driveSprocketToothPitchPoints).toHaveLength(escalator.sprocketToothCount);
    expect(geometry.idlerSprocketToothPitchPoints).toHaveLength(escalator.sprocketToothCount);
    for(const points of [geometry.driveSprocketToothPitchPoints,geometry.idlerSprocketToothPitchPoints]){
      for(let index=0;index<points.length;index++){
        const a=points[index],b=points[(index+1)%points.length];
        expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeCloseTo(escalator.chainPitchMm,7);
      }
    }
    expect(geometry.guideRailCenterlines.left).toHaveLength(2*arcSegments+3);
    expect(geometry.guideRailCenterlines.left.length).toBeGreaterThan(geometry.closedPath.length);
    expect(geometry.guideRailCenterlines.right[0].y-geometry.guideRailCenterlines.left[0].y).toBeCloseTo(800,8);
    expect(geometry.forwardRunCenterline[0].z).toBeGreaterThan(0);
    expect(geometry.returnRunCenterline[0].z).toBeLessThan(0);
    const pose = solveEscalatorChainPose(generatedDefinition, 0);
    expect(pose.pathLengthMm).toBeCloseTo(2400, 3);
    expect(pose.linkCount).toBe(24);
    expect(pose.sprocketTrackGeometry).toBeDefined();
    expect(pose.rollerEnvelopeCenters).toHaveLength(pose.linkCount*4);
    expect(pose.rollerDiameterMm).toBe(50);
  });

  it("tracks tooth phase and roller-pocket clearance throughout a full chain pitch", () => {
    const centerDistance = (2400 - escalator.sprocketToothCount * escalator.chainPitchMm) / 2;
    const definition: EscalatorTrackDefinition = {
      ...escalator,
      closedPath: [],
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: centerDistance, y: 0, z: 0 },
      sprocketToothPocketWidthMm: 58,
    };
    for (const travel of [0, 25, 50, 75, 100, 175, 300, 575, 1200, 2399]) {
      const pose = solveEscalatorChainPose(definition, travel);
      expect(pose.driveSprocketRotationRad).toBeCloseTo(-(travel / definition.chainPitchMm) * Math.PI * 2 / definition.sprocketToothCount, 10);
      expect(pose.idlerSprocketRotationRad).toBeCloseTo(-(travel / definition.chainPitchMm) * Math.PI * 2 / definition.sprocketToothCount, 10);
      expect(pose.driveSprocketToothPositions).toHaveLength(definition.sprocketToothCount);
      expect(pose.idlerSprocketToothPositions).toHaveLength(definition.sprocketToothCount);
      expect(pose.sprocketEngagement.drive.engagedRollerCount).toBeGreaterThan(0);
      expect(pose.sprocketEngagement.idler.engagedRollerCount).toBeGreaterThan(0);
      expect(pose.sprocketEngagement.drive.maxAngularPhaseErrorRad).toBeGreaterThanOrEqual(0);
      expect(pose.sprocketEngagement.idler.maxAngularPhaseErrorRad).toBeGreaterThanOrEqual(0);
      expect(pose.sprocketEngagement.drive.maxRadialPitchDeviationMm).toBeLessThanOrEqual(
        pose.driveSprocketRadiusMm * (1 - Math.cos(Math.PI / definition.sprocketToothCount)) + 1e-5,
      );
      expect(pose.sprocketEngagement.toothPocketClearanceMm).toBe(4);
      expect(pose.sprocketEngagement.phaseToleranceRad).toBeGreaterThan(0);
      expect(pose.sprocketEngagement.phaseAligned).toBe(
        pose.sprocketEngagement.drive.maxAngularPhaseErrorRad <= (pose.sprocketEngagement.phaseToleranceRad as number) + 1e-8 &&
        pose.sprocketEngagement.idler.maxAngularPhaseErrorRad <= (pose.sprocketEngagement.phaseToleranceRad as number) + 1e-8,
      );
    }
  });

  it("keeps roller centers on sprocket pitch arcs and preserves tooth phase at fractional chain travel", () => {
    const definition: EscalatorTrackDefinition = {
      ...escalator,
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: 600, y: 0, z: 0 },
      sprocketToothPocketWidthMm: 58,
    };
    for (const travel of [0, 25, 50, 75, 100, 175, 300, 575, 1200, 2399]) {
      const pose = solveEscalatorChainPose(definition, travel);
      expect(pose.sprocketEngagement.drive.maxRadialPitchDeviationMm).toBeLessThan(1e-6);
      expect(pose.sprocketEngagement.idler.maxRadialPitchDeviationMm).toBeLessThan(1e-6);
      expect(pose.sprocketEngagement.drive.contactState).toBe("pocket-clearance-only");
      expect(pose.sprocketEngagement.idler.contactState).toBe("pocket-clearance-only");
      expect(pose.sprocketEngagement.drive.remainingSideClearanceMm).toBeCloseTo(4,5);
      expect(pose.sprocketEngagement.idler.remainingSideClearanceMm).toBeCloseTo(4,5);
      expect(pose.sprocketEngagement.phaseAligned).toBe(true);
    }
    const onePitch = solveEscalatorChainPose(definition, definition.chainPitchMm);
    expect(onePitch.driveSprocketRotationRad).toBeCloseTo(-Math.PI*2/definition.sprocketToothCount,10);
  });

  it("reports sprocket phase-offset interference when roller displacement exceeds pocket side clearance", () => {
    const pose = solveEscalatorChainPose({
      ...escalator,
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: 600, y: 0, z: 0 },
      sprocketToothPocketWidthMm: 58,
      driveSprocketPhaseOffsetRad: 0.03,
    }, 0);
    expect(pose.sprocketEngagement.drive.contactState).toBe("phase-interference");
    expect(pose.sprocketEngagement.idler.contactState).toBe("pocket-clearance-only");
    expect(pose.sprocketEngagement.phaseAligned).toBe(false);
  });

  it("applies initial chain phase to both sprockets without losing roller-pocket alignment", () => {
    const pose = solveEscalatorChainPose({
      ...escalator,
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: 600, y: 0, z: 0 },
      initialChainPhaseMm: 50,
      sprocketToothPocketWidthMm: 58,
    }, 0);
    expect(pose.driveSprocketRotationRad).toBeCloseTo(-Math.PI/12, 8);
    expect(pose.sprocketEngagement.phaseAligned).toBe(true);
  });

  it("rejects negative roller-to-rail clearance as geometric interference", () => {
    expect(() => solveEscalatorChainPose({
      ...escalator,
      rollerRailClearanceMm: -0.5,
    }, 0)).toThrow(/finite and non-negative/);
  });

  it("requires a real roller diameter and positive pocket clearance before claiming engagement clearance", () => {
    expect(() => solveEscalatorChainPose({
      ...escalator,
      sprocketToothPocketWidthMm: 45,
    }, 0)).toThrow(/must exceed the roller diameter/);
    expect(() => solveEscalatorChainPose({
      ...escalator,
      rollerDiameterMm: undefined,
      sprocketToothPocketWidthMm: 58,
    }, 0)).toThrow(/roller diameter is required/);
  });

  it("rejects overlapping sprocket pitch circles when generating the escalator return loop", () => {
    expect(() => buildEscalatorSprocketTrackGeometry({
      chainPitchMm: 100,
      sprocketToothCount: 12,
      chainSpacingMm: 800,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: 100, y: 0, z: 0 },
    })).toThrow(/must not overlap/);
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
    expect(pose.driveSprocketAngleRad).toBeCloseTo((150 / escalator.chainPitchMm) * Math.PI * 2 / escalator.sprocketToothCount, 8);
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
    const carPulley=derived.parts.find(part=>part.id==="traction-sheave-car");
    const cwPulley=derived.parts.find(part=>part.id==="traction-sheave-counterweight");
    expect(carPulley?.z).toBeCloseTo((initialModel?.parts.find(part=>part.id==="traction-sheave-car")?.z||0)-250*Math.PI/4,8);
    expect(cwPulley?.z).toBeCloseTo((initialModel?.parts.find(part=>part.id==="traction-sheave-counterweight")?.z||0)+250*Math.PI/4,8);
    const radius=250;
    const distance=(point:{x:number;y:number;z:number},center:{x:number;y:number;z:number})=>Math.hypot(point.x-center.x,point.z-center.z);
    const carCenter={x:(carPulley?.x||0)+radius,y:0,z:(carPulley?.z||0)+radius};
    const cwCenter={x:(cwPulley?.x||0)+radius,y:0,z:(cwPulley?.z||0)+radius};
    expect(distance(movedRope!.points[1],carCenter)).toBeCloseTo(radius,7);
    expect(distance(movedRope!.points[25],carCenter)).toBeCloseTo(radius,7);
    expect(distance(movedRope!.points[51],cwCenter)).toBeCloseTo(radius,7);
    expect(distance(movedRope!.points[75],cwCenter)).toBeCloseTo(radius,7);
    expect(movedRope!.points[1].z).not.toBeCloseTo(initialRope!.points[1].z,5);
  });

  it("stores generated guide rails and roller envelopes in the central escalator assembly", () => {
    const centerDistance=(2400-escalator.sprocketToothCount*escalator.chainPitchMm)/2;
    const generated:EscalatorTrackDefinition={
      ...escalator,closedPath:[],generateFromSprocketCenters:true,
      driveSprocketCenter:{x:0,y:0,z:0},idlerSprocketCenter:{x:centerDistance,y:0,z:0},
    };
    const project=createEngineeringProject("escalator","Central escalator mechanism");
    const updated=updateEngineeringMechanism(project,generated,150);
    const derived=deriveEngineeringProject(updated);
    expect(derived.mechanismPose && "linkCount" in derived.mechanismPose ? derived.mechanismPose.linkCount : undefined).toBe(24);
    expect(derived.parts.filter(part=>part.kind==="track-rail")).toHaveLength(2*(derived.mechanismPose && "sprocketTrackGeometry" in derived.mechanismPose ? derived.mechanismPose.sprocketTrackGeometry!.guideRailCenterlines.left.length-1 : 0));
    const railSegment=derived.parts.find(part=>part.id==="step-guide-rail-left-segment-1");
    expect(railSegment?.cadGeometry?.kind).toBe("extrude");
    expect(railSegment?.cadGeometry?.plane).toBe("YZ");
    expect(railSegment?.cadGeometry?.profile).toHaveLength(8);
    expect(railSegment?.rotationY).toBeCloseTo(0,8);
    expect(railSegment?.rotationZ || 0).toBe(0);
    expect(railSegment?.cadGeometry?.profile?.[0]).toEqual({x:-20,y:0});
    expect(railSegment?.cadGeometry?.profile?.[1]).toEqual({x:20,y:0});
    expect(railSegment?.z).toBeCloseTo(100/(2*Math.sin(Math.PI/12))-55.5,8);
    expect((railSegment?.z || 0) + (railSegment?.height || 0)).toBeCloseTo(100/(2*Math.sin(Math.PI/12))-25.5,8);
    const track = derived.mechanismPose && "sprocketTrackGeometry" in derived.mechanismPose ? derived.mechanismPose.sprocketTrackGeometry : undefined;
    const leftRail = track?.guideRailCenterlines.left || [];
    const curvedIndex = leftRail.findIndex((point,index)=>index<leftRail.length-1 && Math.abs(leftRail[index+1].z-point.z)>1e-6);
    expect(curvedIndex).toBeGreaterThanOrEqual(0);
    const curvedStart = leftRail[curvedIndex], curvedEnd = leftRail[curvedIndex+1];
    const curvedSegment = derived.parts.find(part=>part.id==="step-guide-rail-left-segment-"+(curvedIndex+1));
    expect(curvedSegment?.rotationY).toBeCloseTo(-Math.atan2(curvedEnd.z-curvedStart.z,curvedEnd.x-curvedStart.x),8);
    expect((curvedSegment?.x || 0) + (curvedSegment?.width || 0)/2).toBeCloseTo((curvedStart.x+curvedEnd.x)/2,8);
    expect((curvedSegment?.z || 0) + (curvedSegment?.height || 0)).toBeCloseTo((curvedStart.z+curvedEnd.z)/2-25.5,8);
    expect(derived.mechanismPose && "rollerRailContact" in derived.mechanismPose ? derived.mechanismPose.rollerRailContact : undefined).toEqual({status:"clearance",nominalGapMm:0.5});
    expect(derived.parts.filter(part=>part.kind==="step-roller")).toHaveLength(96);
    const roller=derived.parts.find(part=>part.kind==="step-roller");
    expect(roller?.cadGeometry?.kind).toBe("revolve");
    expect(roller?.rotationX || 0).toBe(0);
    expect(roller?.cadGeometry?.plane).toBe("XZ");
    expect(roller?.depth).toBe(20);
    expect(derived.parts.find(part=>part.id==="step-guide-rail-left-segment-1")?.assemblyPath).toEqual(["escalator","step-chain","guide-rails","left"]);
    const firstRail=derived.parts.find(part=>part.id==="step-guide-rail-left-segment-1");
    const railCenterY=(firstRail?.y || 0)+(firstRail?.depth || 0)/2;
    const rollerNearRail=derived.parts.filter(part=>part.kind==="step-roller" && Math.abs(part.y+part.depth/2-railCenterY)<1e-6 && part.x+part.width>=(firstRail?.x || 0) && part.x<=(firstRail?.x || 0)+(firstRail?.width || 0)).sort((a,b)=>Math.abs(a.x+a.width/2-((firstRail?.x || 0)+(firstRail?.width || 0)/2))-Math.abs(b.x+b.width/2-((firstRail?.x || 0)+(firstRail?.width || 0)/2)))[0];
    expect(rollerNearRail).toBeDefined();
    expect(detectMeshInterferences([firstRail!,rollerNearRail!])).toEqual([]);
  });

  it("applies only the published Donghua C-13T chain dimensions and does not invent a sprocket profile", () => {
    const source = ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(profile => profile.id === "donghua-c-13t-14-29");
    expect(source).toBeDefined();
    expect(source?.manufacturer).toContain("Donghua");
    expect(source?.pitchMm).toBe(68.4);
    expect(source?.rollerDiameterMm).toBe(32);
    expect(source?.innerPlateWidthMm).toBe(20.6);
    expect(source?.pinDiameterMm).toBe(14.29);
    expect(source?.pinLengthMaxMm).toBe(45);
    expect(source?.pinOverallLengthMaxMm).toBe(50.85);
    expect(source?.bushDiameterD3Mm).toBe(23.5);
    expect(source?.bushDiameterD4Mm).toBe(28.5);
    expect(source?.bushLengthMaxMm).toBe(40.85);
    expect(source?.stepDistanceMm).toBe(410.4);
    expect(source?.linksPerStepPitch).toBe(6);
    expect(source?.stepDistanceMm).toBeCloseTo((source?.pitchMm ?? 0) * (source?.linksPerStepPitch ?? 0), 8);
    expect(source?.sprocketToothProfileStatus).toBe("not-published-in-sourced-chain-datasheet");
    const configured = applyEscalatorChainManufacturerProfile(escalator, "donghua-c-13t-14-29");
    expect(configured.manufacturerProfileId).toBe("donghua-c-13t-14-29");
    expect(configured.chainPitchMm).toBe(68.4);
    expect(configured.rollerDiameterMm).toBe(32);
    expect(configured.sprocketToothPocketWidthMm).toBeUndefined();
    expect(configured.rollerWidthMm).toBeUndefined();
  });

  it("keeps I.S.B. T66 and T66H as separate source-backed profiles and does not infer bush fit or sprocket teeth", () => {
    const t66 = ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(profile => profile.id === "isb-t66-type-i");
    const t66h = ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(profile => profile.id === "isb-t66h-type-ii");
    expect(t66).toBeDefined();
    expect(t66h).toBeDefined();
    expect(t66?.pitchMm).toBe(66.667);
    expect(t66?.rollerDiameterMm).toBe(28);
    expect(t66?.innerPlateWidthMm).toBe(25.4);
    expect(t66?.pinDiameterMm).toBe(14.29);
    expect(t66?.pinLengthMaxMm).toBe(51.4);
    expect(t66?.pinOverallLengthMaxMm).toBe(56);
    expect(t66?.bushDiameterD3Mm).toBe(21);
    expect(t66?.bushDiameterD4Mm).toBeUndefined();
    expect(t66?.bushLengthMaxMm).toBeUndefined();
    expect(t66?.rollerLinkOuterWidthMm).toBe(27);
    expect(t66?.plateHeightMm).toBe(38);
    expect(t66?.plateThicknessMm).toBe(4.8);
    expect(t66?.stepDistanceMm).toBe(400);
    expect(t66?.linksPerStepPitch).toBe(6);
    expect(t66?.attachmentType).toBe("I");
    expect(t66?.minimumBreakingLoadKN).toBe(147);
    expect(t66h?.plateHeightMm).toBe(42.2);
    expect(t66h?.plateThicknessMm).toBe(5.6);
    expect(t66h?.minimumBreakingLoadKN).toBe(215.6);
    const definition = applyEscalatorChainManufacturerProfile({
      ...escalator,
      chainPitchMm: 66.667,
      closedPath: [{x:0,y:0,z:0},{x:100,y:0,z:0},{x:100,y:0,z:100},{x:0,y:0,z:100},{x:0,y:0,z:0}],
    }, "isb-t66-type-i");
    expect(definition.manufacturerStepDistanceMm).toBe(400);
    expect(definition.manufacturerLinksPerStepPitch).toBe(6);
    expect(definition.manufacturerAttachmentType).toBe("I");
    expect(definition.rollerWidthMm).toBeUndefined();
    expect(definition.sprocketToothPocketWidthMm).toBeUndefined();
    const pose = solveEscalatorChainPose(definition, 0);
    expect(pose.linkCount).toBe(6);
    expect(pose.manufacturerStepDistanceMm).toBe(400);
    expect(pose.manufacturerAttachmentType).toBe("I");
    const assembly = buildEscalatorChainAssembly(pose);
    const pins = assembly.parts.filter(part => part.kind === "chain-pin-envelope");
    const attachments = assembly.parts.filter(part => part.kind === "step-attachment-pitch-reference");
    expect(pins).toHaveLength(12);
    expect(attachments).toHaveLength(2);
    expect(pins[0].name).toContain("T66");
    expect(pins[0].depth).toBe(51.4);
    expect(attachments[0].name).toContain("Type I");
    expect(assembly.reason).toContain("bush fit/axial length");
    const drawing = renderEscalatorChainReferenceDrawing(t66!);
    expect(drawing).toContain("d3=21");
    expect(drawing).toContain("d4=27");
    expect(drawing).toContain("bush axial length");
    expect(drawing).toContain("Attachment type: I");
    expect(drawing).toContain("NOT FOR MANUFACTURE");
  });

  it("creates only documented C-13T pin maximum-envelope solids in both chain rows", () => {
    const profile = ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(item => item.id === "donghua-c-13t-14-29");
    expect(profile).toBeDefined();
    const definition = applyEscalatorChainManufacturerProfile({
      ...escalator,
      closedPath: [
        { x: 0, y: 0, z: 0 },
        { x: 102.6, y: 0, z: 0 },
        { x: 102.6, y: 0, z: 102.6 },
        { x: 0, y: 0, z: 102.6 },
        { x: 0, y: 0, z: 0 },
      ],
    }, "donghua-c-13t-14-29");
    const pose = solveEscalatorChainPose(definition, 0);
    expect(pose.linkCount).toBe(6);
    expect(pose.manufacturerProfileId).toBe("donghua-c-13t-14-29");
    const assembly = buildEscalatorChainAssembly(pose);
    const pins = assembly.parts.filter(part => part.kind === "chain-pin-envelope");
    expect(pins).toHaveLength(12);
    expect(assembly.sourceEvidenceState).toBe("drawing-reconstructed-partial");
    expect(assembly.assemblies.every(item => item.evidenceState === "drawing-reconstructed-partial")).toBe(true);
    for (const pin of pins) {
      expect(pin.width).toBe(14.29);
      expect(pin.depth).toBe(45);
      expect(pin.height).toBe(14.29);
      expect(pin.cadGeometry?.kind).toBe("revolve");
      expect(pin.cadGeometry?.plane).toBe("XZ");
      expect(pin.cadGeometry?.profile).toEqual([
        { x: 0, y: -22.5 }, { x: 7.145, y: -22.5 },
        { x: 7.145, y: 22.5 }, { x: 0, y: 22.5 }, { x: 0, y: -22.5 },
      ]);
      expect(pin.manufacturerEvidence?.notes).toContain("50.85 mm");
      expect(pin.description).toContain("maximum envelope");
    }
    expect(assembly.parts.some(part => part.kind === "step-roller")).toBe(false);
    expect(assembly.parts.some(part => part.kind === "chain-plate-solid")).toBe(false);
  });

  it("exports the C-13T kinematic chain loop and return path without claiming tooth geometry", () => {
    const profileDefinition = applyEscalatorChainManufacturerProfile({
      ...escalator,
      closedPath: [],
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: 820.8, y: 0, z: 0 },
    }, "donghua-c-13t-14-29");
    const pose = solveEscalatorChainPose(profileDefinition, 0);
    expect(pose.linkCount).toBe(36);
    expect(pose.sprocketTrackGeometry).toBeDefined();
    const drawing = renderEscalatorChainLoopDrawing(pose);
    expect(drawing).toContain("FORWARD RUN");
    expect(drawing).toContain("RETURN RUN");
    expect(drawing).toContain("PITCH CIRCLE ONLY");
    expect(drawing).toContain("tooth count and tooth form are not source-verified");
    expect(drawing).toContain("NOT FOR MANUFACTURE");
    expect(drawing).toContain("68.40 mm");
  });

  it("creates revision-tracked open sweeps and a fused seam bridge for both continuous T-section guide rails", () => {
    const centerDistance = (2400 - escalator.sprocketToothCount * escalator.chainPitchMm) / 2;
    const generated: EscalatorTrackDefinition = {
      ...escalator,
      closedPath: [],
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: centerDistance, y: 0, z: 0 },
    };
    const project = updateEngineeringMechanism(
      createEngineeringProject("escalator", "Continuous guide rail BREP"),
      generated,
      0,
    );
    const graph = buildEngineeringFeatureGraph(project);
    expect(project.sketches?.filter(sketch => sketch.id.startsWith("escalator-guide-rail-"))).toHaveLength(8);
    expect(graph.ordered.map(feature => feature.id).sort()).toEqual([
      "escalator-guide-rail-main-sweep-left",
      "escalator-guide-rail-main-sweep-right",
      "escalator-guide-rail-bridge-sweep-left",
      "escalator-guide-rail-bridge-sweep-right",
      "escalator-guide-rail-fuse-left",
      "escalator-guide-rail-fuse-right",
    ].sort());
    expect(graph.missingSketches).toEqual([]);
    expect(graph.staleSketches).toEqual([]);
    for (const side of ["left", "right"] as const) {
      const profileSketch = project.sketches?.find(sketch => sketch.id === "escalator-guide-rail-profile-" + side);
      const pathSketch = project.sketches?.find(sketch => sketch.id === "escalator-guide-rail-main-path-" + side);
      expect(profileSketch?.plane).toBe("YZ");
      expect(profileSketch?.entities[0].closed).toBe(true);
      expect(profileSketch?.entities[0].points).toHaveLength(8);
      expect(pathSketch?.plane).toBe("XZ");
      expect(pathSketch?.entities[0].closed).toBe(false);
      const points = pathSketch?.entities[0].points || [];
      expect(points.length).toBeGreaterThan(20);
      expect(points[0]).not.toEqual(points[points.length - 1]);
      const feature = project.featureHistory?.find(item => item.id === "escalator-guide-rail-main-sweep-" + side);
      expect(feature?.sourceSketchIds).toHaveLength(2);
      expect(feature?.parameters?.workerType).toBe("sweep-solid");
      expect((feature?.parameters?.operationParameters as Record<string, unknown>)?.pathSketchId).toBe(pathSketch?.id);
      expect(project.featureHistory?.find(item => item.id === "escalator-guide-rail-fuse-" + side)?.inputPartIds).toHaveLength(2);
      expect(project.sketches?.find(sketch => sketch.id === "escalator-guide-rail-bridge-path-" + side)?.entities[0].points).toHaveLength(2);
    }
  });

  it("invalidates continuous guide rail BREP outputs when a source path or section changes", () => {
    const centerDistance = (2400 - escalator.sprocketToothCount * escalator.chainPitchMm) / 2;
    const generated: EscalatorTrackDefinition = {
      ...escalator,
      closedPath: [],
      generateFromSprocketCenters: true,
      driveSprocketCenter: { x: 0, y: 0, z: 0 },
      idlerSprocketCenter: { x: centerDistance, y: 0, z: 0 },
    };
    const project = updateEngineeringMechanism(createEngineeringProject("escalator", "Rail sweep invalidation"), generated, 0);
    const feature = project.featureHistory?.find(item => item.id === "escalator-guide-rail-main-sweep-left");
    const snapshot = feature?.parameters?.partSnapshot as import("../src/engineering/engineeringProjectModel").EngineeringPart;
    const committed = {
      ...project,
      additionalParts: [{
        ...snapshot,
        geometryStatus: "current" as const,
        occtMesh: { positions: [0,0,0], normals: [0,0,1], indices: [0], brep: "test-brep", volumeMm3: 1 },
      }],
    };
    const changed = updateEngineeringMechanism(committed, { ...generated, chainSpacingMm: generated.chainSpacingMm + 20 }, 0);
    const stale = changed.additionalParts.find(part => part.id === snapshot.id);
    expect(stale?.geometryStatus).toBe("stale");
    expect(stale?.occtMesh).toBeUndefined();
    const refreshed = changed.featureHistory?.find(item => item.id === "escalator-guide-rail-main-sweep-left");
    expect(refreshed?.sourceSketchRevisions?.["escalator-guide-rail-main-path-left"]).toBe(
      changed.sketches?.find(sketch => sketch.id === "escalator-guide-rail-main-path-left")?.revision,
    );
    expect(buildEngineeringFeatureGraph(changed).staleSketches).toEqual([]);
  });

  it("derives a dimensioned C-13T chain reference drawing from the selected manufacturer profile only", () => {
    const profile = ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(item => item.id === "donghua-c-13t-14-29");
    expect(profile).toBeDefined();
    const definition = applyEscalatorChainManufacturerProfile({
      ...escalator,
      closedPath: [
        { x: 0, y: 0, z: 0 }, { x: 205.2, y: 0, z: 0 },
        { x: 205.2, y: 0, z: 205.2 }, { x: 0, y: 0, z: 205.2 },
        { x: 0, y: 0, z: 0 },
      ],
    }, "donghua-c-13t-14-29");
    const drawing = renderEscalatorChainReferenceDrawing(profile!);
    expect(drawing).toContain("6 × 68.40 = 410.40 mm");
    expect(drawing).toContain("Roller outside diameter d1 max.: 32 mm");
    expect(drawing).toContain("Pin d2 max.: 14.29 mm");
    expect(drawing).toContain("b1 = 20.6 mm");
    expect(drawing).toContain("d3=23.5 mm");
    expect(drawing).toContain("d4=28.5 mm");
    expect(drawing).toContain("L1 max.: 40.85 mm");
    expect(drawing).toContain("L max.: 45 mm");
    expect(drawing).toContain("Lc max.: 50.85 mm");
    expect(drawing).toContain("NOT FOR MANUFACTURE");
    expect(drawing).not.toContain("SPROCKET TOOTH PROFILE VERIFIED");
    const project = updateEngineeringMechanism(createEngineeringProject("escalator", "C-13T chain drawing"), definition, 0);
    const derived = deriveEngineeringProject(project);
    expect(derived.drawings.chainReference).toBe(drawing);
    expect(derived.mechanismPose && "linkCount" in derived.mechanismPose ? derived.mechanismPose.linkCount : undefined).toBe(12);
  });

});
