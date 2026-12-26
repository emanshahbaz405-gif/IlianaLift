/* global describe, expect, it */
import type { EngineeringPart } from "../src/engineering/engineeringProjectModel";
import { buildDoorMechanismAssembly, buildHydraulicJackAssembly, buildEscalatorChainAssembly } from "../src/engineering/mechanismAssemblyIntegration";
import { solveEscalatorChainPose, type EscalatorTrackDefinition } from "../src/engineering/mechanismKinematics";

const part = (id: string, kind: string, values: Partial<EngineeringPart> = {}): EngineeringPart => ({
  id, kind, name: id, x: 0, y: 0, z: 0, width: 100, depth: 40, height: 2000,
  material: "layout-envelope-unverified", editable: false, ...values,
});
const escalator: EscalatorTrackDefinition = {
  kind: "escalator-chain",
  closedPath: [{x:0,y:0,z:0},{x:600,y:0,z:0},{x:600,y:0,z:600},{x:0,y:0,z:600},{x:0,y:0,z:0}],
  chainPitchMm: 100, sprocketToothCount: 12,
  driveSprocketCenter: {x:0,y:0,z:0}, idlerSprocketCenter: {x:600,y:0,z:600},
  chainSpacingMm: 800, rollerAxleOffsetMm: 200,
};

describe("independent mechanism assemblies and motion evidence", () => {
  it("moves explicit center-opening door leaves and their attached hanger/shoe references", () => {
    const parts = [
      part("door", "door", { doorAssemblyId: "door" }),
      part("track", "door-track", { doorAssemblyId: "door", x: 0 }),
      part("leaf-a", "door-leaf", { doorAssemblyId: "door", doorOpening: "center", motionAxis: "x", motionDirection: -1, width: 400 }),
      part("leaf-b", "door-leaf", { doorAssemblyId: "door", doorOpening: "center", motionAxis: "x", motionDirection: 1, x: 400, width: 400 }),
      part("hanger-a", "door-hanger", { doorAssemblyId: "door", attachmentPartId: "leaf-a", x: 10 }),
      part("shoe-a", "door-shoe", { doorAssemblyId: "door", attachmentPartId: "leaf-a", x: 20 }),
    ];
    const result = buildDoorMechanismAssembly(parts, 100);
    expect(result.status).toBe("review");
    expect(result.assemblies[0].partIds).toContain("leaf-a");
    expect(result.joints.filter(joint => joint.kind === "slider")).toHaveLength(2);
    expect(result.parts.find(item => item.id === "leaf-a")?.x).toBe(-100);
    expect(result.parts.find(item => item.id === "leaf-b")?.x).toBe(500);
    expect(result.parts.find(item => item.id === "hanger-a")?.x).toBe(-90);
    expect(result.parts.find(item => item.id === "shoe-a")?.x).toBe(-80);
    expect(result.reason).toMatch(/operator synchronization/);
  });

  it("blocks door motion when direction or telescopic operator ratio is unverified", () => {
    const noDirection = [part("track", "door-track", { doorAssemblyId: "d" }), part("leaf", "door-leaf", { doorAssemblyId: "d", doorOpening: "side" })];
    expect(buildDoorMechanismAssembly(noDirection, 20).status).toBe("blocked");
    const telescopic = [part("track", "door-track", { doorAssemblyId: "t" }), part("leaf", "door-leaf", { doorAssemblyId: "t", doorOpening: "telescopic", motionAxis: "x", motionDirection: 1 })];
    expect(buildDoorMechanismAssembly(telescopic, 20).reason).toMatch(/motion law/);
  });

  it("creates a bounded hydraulic ram slider without upgrading the envelope to a manufacturing solid", () => {
    const parts = [
      part("hydraulic-mini80x5-cylinder-shell", "hydraulic-cylinder", { height: 10500, geometryStatus: "layout-envelope-unverified" }),
      part("hydraulic-mini80x5-ram", "hydraulic-ram", { z: 10500, height: 10000, geometryStatus: "layout-envelope-unverified" }),
    ];
    const result = buildHydraulicJackAssembly(parts, 10000, 2500);
    expect(result.status).toBe("review");
    expect(result.joints[0]).toMatchObject({ kind: "slider", axis: "z", value: 2500, motionDriven: true });
    expect(result.parts.find(item => item.id === "hydraulic-mini80x5-ram")?.z).toBe(13000);
    expect(result.sourceEvidenceState).toBe("drawing-reconstructed-partial");
    expect(buildHydraulicJackAssembly(parts, 10000, 11000).status).toBe("blocked");
  });

  it("creates independent left/right chain-link references and follows chain motion around the closed loop", () => {
    const first = solveEscalatorChainPose(escalator, 0);
    const moved = solveEscalatorChainPose(escalator, 100);
    const firstAssembly = buildEscalatorChainAssembly(first);
    const movedAssembly = buildEscalatorChainAssembly(moved);
    expect(firstAssembly.assemblies).toHaveLength(2);
    expect(firstAssembly.assemblies[0].partIds).toHaveLength(first.linkCount);
    expect(firstAssembly.assemblies[1].partIds).toHaveLength(first.linkCount);
    expect(firstAssembly.parts[0].x).not.toBe(movedAssembly.parts[0].x);
    expect(firstAssembly.parts.every(item => item.width === 0 && item.height === 0)).toBe(true);
    expect(firstAssembly.sourceEvidenceState).toBe("centerline-only");
    const looped = buildEscalatorChainAssembly(solveEscalatorChainPose(escalator, first.pathLengthMm));
    expect(looped.parts.map(item => [item.x,item.y,item.z])).toEqual(firstAssembly.parts.map(item => [item.x,item.y,item.z]));
  });
});
