/* global describe, expect, it */
import {
  addEngineeringPart,
  createEngineeringProject,
  updateEngineeringFeatureOutputs,
  updateEngineeringParameters,
  updateElevatorParametersAndLegacyDesign,
  updateEngineeringSketches,
  type EngineeringPart,
} from "../src/engineering/engineeringProjectModel";
import { buildEngineeringFeatureGraph } from "../src/engineering/cadFeatureGraph";

const sketch = (revision?: number) => ({
  id: "profile-sketch",
  name: "Profile sketch",
  plane: "XY" as const,
  entities: [{ id: "profile", kind: "polyline" as const, points: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }, { x: 0, y: 10 }], closed: true }],
  constraints: [],
  revision,
});

const solid = (): EngineeringPart => ({
  id: "sketch-driven-solid",
  kind: "cad-solid",
  name: "Sketch-driven solid",
  x: 0, y: 0, z: 0, width: 20, depth: 10, height: 10,
  material: "test",
  editable: true,
  cadGeometry: { kind: "extrude", plane: "XY", profile: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }, { x: 0, y: 10 }], depthMm: 10, sourceSketchId: "profile-sketch" },
  occtMesh: { positions: [0,0,0, 20,0,0, 20,10,10], normals: [0,0,1, 0,0,1, 0,0,1], indices: [0,1,2], brep: "valid-test-brep-payload", volumeMm3: 2000 },
});

describe("Sketch-to-Feature provenance and revision tracking", () => {
  it("records the source sketch and its revision when a sketch-driven solid is created", () => {
    const initial = updateEngineeringSketches(createEngineeringProject("elevator"), [sketch()]);
    const project = addEngineeringPart(initial, solid());
    const feature = project.featureHistory?.[0];

    expect(feature?.sourceSketchIds).toEqual(["profile-sketch"]);
    expect(feature?.sourceSketchRevisions).toEqual({ "profile-sketch": 1 });
    expect(buildEngineeringFeatureGraph(project).missingSketches).toHaveLength(0);
    expect(buildEngineeringFeatureGraph(project).staleSketches).toHaveLength(0);
  });

  it("marks downstream sketch features stale when the source sketch changes and refreshes provenance after replay", () => {
    const initial = updateEngineeringSketches(createEngineeringProject("elevator"), [sketch()]);
    const withSolid = addEngineeringPart(initial, solid());
    const changedSketch = { ...sketch(), entities: [{ ...sketch().entities[0], points: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 10 }, { x: 0, y: 10 }] }] };
    const edited = updateEngineeringSketches(withSolid, [changedSketch]);
    const stale = buildEngineeringFeatureGraph(edited);

    expect(edited.sketches?.[0].revision).toBe(2);
    expect(stale.staleSketches).toEqual([{ featureId: withSolid.featureHistory![0].id, sketchId: "profile-sketch", recordedRevision: 1, currentRevision: 2 }]);
    expect(edited.additionalParts[0].occtMesh).toBeUndefined();
    expect(edited.additionalParts[0].geometryStatus).toBe("stale");
    expect(edited.featureHistory?.[0].parameters?.partSnapshot).toMatchObject({ geometryStatus: "stale" });

    const preserved = updateEngineeringFeatureOutputs(edited, [solid()], []);
    expect(buildEngineeringFeatureGraph(preserved).staleSketches).toHaveLength(1);
    expect(preserved.additionalParts[0].occtMesh).toBeUndefined();
    expect(preserved.additionalParts[0].geometryStatus).toBe("stale");

    const replayed = updateEngineeringFeatureOutputs(preserved, [solid()], [withSolid.featureHistory![0].id]);
    expect(buildEngineeringFeatureGraph(replayed).staleSketches).toHaveLength(0);
    expect(replayed.revision).toBe(preserved.revision + 1);
    expect(replayed.additionalParts[0].geometryProvenance).toEqual({
      featureId: withSolid.featureHistory![0].id,
      sourceProjectRevision: preserved.revision,
      committedProjectRevision: replayed.revision,
      sourceSketchRevisions: { "profile-sketch": 2 },
    });
    expect(replayed.featureHistory?.[0].parameters?.partSnapshot).toMatchObject({
      geometryStatus: "current",
      geometryProvenance: {
        featureId: withSolid.featureHistory![0].id,
        committedProjectRevision: replayed.revision,
        sourceSketchRevisions: { "profile-sketch": 2 },
      },
    });
  });

  it("tracks every Loft section sketch and invalidates dependent downstream outputs", () => {
    const sectionA = sketch();
    const sectionB = { ...sketch(), id: "section-b", name: "Section B", entities: [{ ...sketch().entities[0], id: "profile-b", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }] }] };
    const withSketches = updateEngineeringSketches(createEngineeringProject("elevator"), [sectionA, sectionB]);
    const loft = addEngineeringPart(withSketches, { ...solid(), id: "loft-output", name: "Loft output", cadGeometry: undefined, occtFeature: { workerType: "loft-solid", sourceSketchId: sectionA.id, parameters: { sectionSketchIds: [sectionA.id, sectionB.id] } } });
    const downstream = addEngineeringPart(loft, { ...solid(), id: "downstream-output", name: "Downstream output", sourcePartIds: ["loft-output"], cadGeometry: undefined, occtFeature: { workerType: "transform-solid", parameters: { operation: "translate", value: 10 } } });
    expect(downstream.featureHistory?.[0].sourceSketchIds).toEqual([sectionA.id, sectionB.id]);
    const changed = updateEngineeringSketches(downstream, [{ ...sectionA, entities: [{ ...sectionA.entities[0], points: [{ x: 0, y: 0 }, { x: 25, y: 0 }, { x: 25, y: 10 }, { x: 0, y: 10 }] }] }, sectionB]);
    expect(changed.additionalParts.filter(part => part.id === "loft-output" || part.id === "downstream-output").every(part => part.geometryStatus === "stale" && !part.occtMesh)).toBe(true);
  });

  it("tracks and invalidates the independent Sweep path sketch", () => {
    const profileSketch = sketch();
    const pathSketch = { ...sketch(), id: "sweep-path", name: "Sweep path", entities: [{ id: "open-path", kind: "polyline" as const, points: [{ x: 0, y: 0 }, { x: 0, y: 50 }, { x: 20, y: 80 }], closed: false }] };
    const base = updateEngineeringSketches(createEngineeringProject("elevator"), [profileSketch, pathSketch]);
    const sweep = addEngineeringPart(base, { ...solid(), id: "sweep-output", name: "Sweep output", cadGeometry: undefined, occtFeature: { workerType: "sweep-solid", sourceSketchId: profileSketch.id, parameters: { profileEntityId: "profile", pathSketchId: pathSketch.id, pathEntityId: "open-path", path: [] } } });
    expect(sweep.featureHistory?.[0].sourceSketchIds).toEqual([profileSketch.id, pathSketch.id]);
    const editedPath = { ...pathSketch, entities: [{ ...pathSketch.entities[0], points: [{ x: 0, y: 0 }, { x: 0, y: 70 }, { x: 20, y: 100 }] }] };
    const changed = updateEngineeringSketches(sweep, [profileSketch, editedPath]);
    expect(changed.additionalParts[0].geometryStatus).toBe("stale");
    expect(changed.additionalParts[0].occtMesh).toBeUndefined();
    expect(buildEngineeringFeatureGraph(changed).staleSketches).toEqual([{ featureId: sweep.featureHistory![0].id, sketchId: pathSketch.id, recordedRevision: 1, currentRevision: 2 }]);
  });

  it("invalidates custom Feature geometry and its saved Snapshot when elevator parameters change", () => {
    const initial = updateEngineeringSketches(createEngineeringProject("elevator"), [sketch()]);
    const withSolid = addEngineeringPart(initial, solid());
    const changed = updateEngineeringParameters(withSolid, { carWidthMm: 1250 });
    expect(changed.revision).toBe(withSolid.revision + 1);
    expect(changed.additionalParts[0].geometryStatus).toBe("stale");
    expect(changed.additionalParts[0].occtMesh).toBeUndefined();
    expect(changed.featureHistory?.[0].parameters?.partSnapshot).toMatchObject({ geometryStatus: "stale" });
    expect((changed.featureHistory?.[0].parameters?.partSnapshot as EngineeringPart | undefined)?.occtMesh).toBeUndefined();
  });

  it("invalidates custom Feature geometry through the elevator-and-legacy synchronized parameter path", () => {
    const initial = addEngineeringPart(createEngineeringProject("elevator"), solid());
    const changed = updateElevatorParametersAndLegacyDesign(initial, { carWidthMm: 1300 });
    expect(changed.additionalParts[0].geometryStatus).toBe("stale");
    expect(changed.additionalParts[0].occtMesh).toBeUndefined();
  });

  it("blocks recompute preflight when a referenced source sketch is missing", () => {
    const initial = updateEngineeringSketches(createEngineeringProject("elevator"), [sketch()]);
    const withSolid = addEngineeringPart(initial, solid());
    const missing = updateEngineeringSketches(withSolid, []);
    const graph = buildEngineeringFeatureGraph(missing);

    expect(graph.missingSketches).toEqual([{ featureId: withSolid.featureHistory![0].id, sketchId: "profile-sketch" }]);
  });
});
