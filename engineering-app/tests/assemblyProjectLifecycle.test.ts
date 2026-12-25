/* global describe, expect, it */
import {
  createEngineeringProject,
  deriveEngineeringProject,
  updateEngineeringAssemblies,
  updateEngineeringJoints,
  updateEngineeringMotionSettings,
  updateEngineeringToleranceSettings,
  updateEngineeringToleranceStacks,
  type EngineeringPart,
} from "../src/engineering/engineeringProjectModel";
import { buildCadAssemblyTreeRows, validateCadAssemblies, type CadAssembly } from "../src/engineering/cadAdvanced";
import { validateCadJoints, type CadJoint } from "../src/engineering/cadKernel";
import { deserializeEngineeringModel, serializeEngineeringModel } from "../src/lib/engineeringProjects";
import type { EngineeringToleranceStack } from "../src/engineering/toleranceStack";

const joint = (parentPartId: string, childPartId: string, kind: CadJoint["kind"], axis: "x"|"y"|"z" = "z"): CadJoint => ({
  id: parentPartId + "->" + childPartId,
  kind,
  parentPartId,
  childPartId,
  offset: { x: 0, y: 0, z: 0 },
  childOffset: { x: 0, y: 0, z: 0 },
  axis,
  value: 0,
  ratio: 1,
  pitchMm: 10,
  linearToleranceMm: 0.1,
  angularToleranceDeg: 0.1,
});

describe("assembly project lifecycle and persistence", () => {
  it("persists nested assemblies, joint links, motion driver settings and collision tolerances", () => {
    let project = createEngineeringProject("elevator", "Assembly lifecycle fixture");
    const parts: EngineeringPart[] = [
      { id: "shaft", kind: "shaft", name: "Shaft", x: 0, y: 0, z: 0, width: 2000, depth: 1800, height: 20000, material: "boundary", editable: false },
      { id: "car", kind: "car", name: "Car", x: 400, y: 300, z: 0, width: 1100, depth: 1400, height: 2200, material: "steel", editable: true },
      { id: "door", kind: "door", name: "Door", x: 400, y: 1665, z: 0, width: 900, depth: 35, height: 2100, material: "steel", editable: true },
      { id: "counterweight", kind: "counterweight", name: "Counterweight", x: 1500, y: 700, z: 0, width: 140, depth: 420, height: 1900, material: "steel", editable: true },
    ];
    const assemblies: CadAssembly[] = [
      { id: "root", name: "Elevator", partIds: ["shaft"] },
      { id: "car-group", name: "Car group", partIds: ["car", "door"], parentAssemblyId: "root" },
      { id: "counterweight-group", name: "Counterweight group", partIds: ["counterweight"], parentAssemblyId: "root" },
    ];
    const joints = [
      joint("shaft", "car", "slider", "z"),
      joint("car", "door", "slider", "x"),
      joint("shaft", "counterweight", "slider", "z"),
    ];
    project = updateEngineeringAssemblies(project, assemblies);
    project = updateEngineeringJoints(project, joints);
    project = updateEngineeringMotionSettings(project, { driverJointId: joints[0].id, from: 0, to: 2500, frameCount: 48, mode: "spatial" });
    project = updateEngineeringToleranceSettings(project, { meshBroadphaseMm: 0.02, occtDistanceMm: 0.003, occtVolumeMm3: 0.005, exactMotionSamples: 16 });
    const toleranceStacks: EngineeringToleranceStack[] = [{
      id: "car-clearance-stack", name: "Car-to-shaft side clearance",
      dimensions: [
        { id: "shaft-clear-width", label: "Shaft clear width", nominalMm: 2000, lowerDeviationMm: -2, upperDeviationMm: 2, direction: 1, sourceDocument: "shaft-drawing.pdf", sourceRevision: "Rev B", verified: true },
        { id: "car-width", label: "Car width", nominalMm: 1100, lowerDeviationMm: -1, upperDeviationMm: 1, direction: -1, sourceDocument: "car-drawing.pdf", sourceRevision: "Rev A", verified: true },
        { id: "guide-clearance", label: "Guide interface allowance", nominalMm: 30, lowerDeviationMm: -0.5, upperDeviationMm: 0.5, direction: -1, verified: false },
      ],
    }];
    project = updateEngineeringToleranceStacks(project, toleranceStacks);

    const restored = deserializeEngineeringModel(JSON.parse(serializeEngineeringModel(project)));
    expect(restored.assemblies).toEqual(assemblies);
    expect(restored.joints).toEqual(joints);
    expect(restored.assemblyMotionSettings).toEqual({ driverJointId: joints[0].id, from: 0, to: 2500, frameCount: 48, mode: "spatial" });
    expect(restored.assemblyToleranceSettings).toEqual({ meshBroadphaseMm: 0.02, occtDistanceMm: 0.003, occtVolumeMm3: 0.005, exactMotionSamples: 16 });
    expect(restored.toleranceStacks).toEqual(toleranceStacks);
    expect(buildCadAssemblyTreeRows(restored.assemblies || []).map(row => [row.assembly.id, row.depth])).toEqual([["root",0],["car-group",1],["counterweight-group",1]]);
    expect(validateCadAssemblies(parts, restored.assemblies || [])).toHaveLength(0);
    expect(validateCadJoints(parts, restored.joints || [])).toHaveLength(0);
  });

  it("rejects a physical part assigned directly to multiple assemblies", () => {
    const parts: EngineeringPart[] = [
      { id: "car", kind: "car", name: "Car", x: 0, y: 0, z: 0, width: 1000, depth: 1200, height: 2100, material: "steel", editable: true },
    ];
    const issues = validateCadAssemblies(parts, [
      { id: "root-a", name: "Assembly A", partIds: ["car"] },
      { id: "root-b", name: "Assembly B", partIds: ["car"] },
    ]);
    expect(issues.filter(issue => issue.code === "multiple-membership")).toHaveLength(1);
    expect(issues[0].assemblyId).toBe("root-b");
    expect(issues[0].message).toContain("root-a");
  });

  it("rejects invalid motion and tolerance values instead of persisting unsafe settings", () => {
    const project = createEngineeringProject("elevator");
    expect(() => updateEngineeringMotionSettings(project, { driverJointId: "j1", from: 0, to: 90, frameCount: 1, mode: "spatial" })).toThrow();
    expect(() => updateEngineeringToleranceSettings(project, { meshBroadphaseMm: -1, occtDistanceMm: 0, occtVolumeMm3: 0, exactMotionSamples: 12 })).toThrow();
  });

  it("rejects malformed or duplicate tolerance stack records", () => {
    const project = createEngineeringProject("elevator");
    const stack: EngineeringToleranceStack = { id: "stack", name: "Stack", dimensions: [{ id: "d", label: "Dimension", nominalMm: 10, lowerDeviationMm: -0.1, upperDeviationMm: 0.1, direction: 1 }] };
    expect(() => updateEngineeringToleranceStacks(project, [stack, stack])).toThrow("یکتا");
    expect(() => updateEngineeringToleranceStacks(project, [{ ...stack, dimensions: [] }])).toThrow("حداقل یک بُعد");
  });

  it("builds reference assembly trees from actual elevator and escalator component models without claiming certification", () => {
    const elevator = deriveEngineeringProject(createEngineeringProject("elevator", "Elevator reference mechanism"));
    const elevatorIds = new Set(elevator.parts.map(part => part.id));
    expect(["shaft-main","car-main","door-main","rail-left","rail-right","counterweight-main","buffer-car"].every(id => elevatorIds.has(id))).toBe(true);
    const elevatorAssemblies: CadAssembly[] = [
      { id: "elevator-root", name: "Elevator", partIds: ["shaft-main"] },
      { id: "elevator-car", name: "Car and entrance", partIds: ["car-main","door-main"], parentAssemblyId: "elevator-root" },
      { id: "elevator-guide", name: "Guide rails", partIds: ["rail-left","rail-right"], parentAssemblyId: "elevator-root" },
      { id: "elevator-counterweight", name: "Counterweight and buffer", partIds: ["counterweight-main","buffer-car"], parentAssemblyId: "elevator-root" },
    ];
    const elevatorJoints = [
      joint("rail-left","car-main","slider","z"),
      joint("car-main","door-main","slider","x"),
      joint("rail-right","counterweight-main","slider","z"),
      joint("shaft-main","buffer-car","fixed","z"),
    ];
    expect(validateCadAssemblies(elevator.parts,elevatorAssemblies)).toHaveLength(0);
    expect(validateCadJoints(elevator.parts,elevatorJoints)).toHaveLength(0);
    expect(buildCadAssemblyTreeRows(elevatorAssemblies)).toHaveLength(4);

    const escalator = deriveEngineeringProject(createEngineeringProject("escalator", "Escalator reference topology"));
    const escalatorIds = new Set(escalator.parts.map(part => part.id));
    expect(["truss-main","landing-bottom","landing-top","step-run","handrail-left","handrail-right"].every(id => escalatorIds.has(id))).toBe(true);
    const escalatorAssemblies: CadAssembly[] = [
      { id: "escalator-root", name: "Escalator", partIds: ["truss-main"] },
      { id: "escalator-landings", name: "Landings", partIds: ["landing-bottom","landing-top"], parentAssemblyId: "escalator-root" },
      { id: "escalator-step-path", name: "Conceptual step path", partIds: ["step-run"], parentAssemblyId: "escalator-root" },
      { id: "escalator-handrails", name: "Handrails", partIds: ["handrail-left","handrail-right"], parentAssemblyId: "escalator-root" },
    ];
    const escalatorJoints = [
      joint("truss-main","landing-bottom","fixed"),
      joint("truss-main","landing-top","fixed"),
      joint("truss-main","step-run","slider","x"),
      joint("truss-main","handrail-left","fixed"),
      joint("truss-main","handrail-right","fixed"),
    ];
    expect(validateCadAssemblies(escalator.parts,escalatorAssemblies)).toHaveLength(0);
    expect(validateCadJoints(escalator.parts,escalatorJoints)).toHaveLength(0);
    expect(buildCadAssemblyTreeRows(escalatorAssemblies)).toHaveLength(4);
  });
});
