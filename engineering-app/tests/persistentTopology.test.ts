/* global describe, expect, it */
import {
  reconcilePersistentTopologyNames,
  resolvePersistentTopologyIndex,
  type TopologyIdentity,
  type TopologyEvolutionRecord,
} from "../src/engineering/persistentTopology";

const previousIdentity = (): TopologyIdentity => ({
  faceHashes: [101],
  edgeHashes: [201, 202],
  vertexHashes: [301, 302],
  persistentNames: {
    version: 1,
    faces: [{ id: "part:face:original", kind: "face", hash: 101, index: 0, status: "matched" }],
    edges: [
      { id: "part:edge:left", kind: "edge", hash: 201, index: 0, status: "matched" },
      { id: "part:edge:right", kind: "edge", hash: 202, index: 1, status: "matched" },
    ],
    vertices: [
      { id: "part:vertex:start", kind: "vertex", hash: 301, index: 0, status: "matched" },
      { id: "part:vertex:end", kind: "vertex", hash: 302, index: 1, status: "matched" },
    ],
    retired: [],
  },
});

describe("persistent topology lineage reconciliation", () => {
  it("resolves current edge and face indices by stable persistent identity only", () => {
    const identity = previousIdentity();
    expect(resolvePersistentTopologyIndex(identity, "edge", "part:edge:right")).toBe(1);
    expect(resolvePersistentTopologyIndex(identity, "face", "part:face:original")).toBe(0);
    expect(resolvePersistentTopologyIndex(identity, "edge", "missing-edge")).toBeUndefined();

    identity.persistentNames!.edges[1].status = "unresolved";
    expect(resolvePersistentTopologyIndex(identity, "edge", "part:edge:right")).toBeUndefined();
  });


  it("preserves identities for unchanged indexed faces, edges, and vertices", () => {
    const previous = previousIdentity();
    const current: TopologyIdentity = {
      faceHashes: [901],
      edgeHashes: [902, 903],
      vertexHashes: [904, 905],
    };
    const evolution: TopologyEvolutionRecord[] = [{
      unchangedIndexed: {
        faces: [[0]],
        edges: [[0, 1]],
        vertices: [[0, 1]],
      },
    }];

    const result = reconcilePersistentTopologyNames(
      "part",
      previous,
      current,
      evolution,
      "translate-1",
      [{ partId: "part", identity: previous }],
    );

    expect(result?.persistentNames?.faces[0]).toMatchObject({
      id: "part:face:original",
      status: "matched",
      parentIds: ["part:face:original"],
    });
    expect(result?.persistentNames?.edges.map((item) => item.id)).toEqual([
      "part:edge:left",
      "part:edge:right",
    ]);
    expect(result?.persistentNames?.vertices.map((item) => item.id)).toEqual([
      "part:vertex:start",
      "part:vertex:end",
    ]);
    expect(result?.persistentNames?.lineage).toHaveLength(5);
  });

  it("does not reuse one source identity for multiple split targets", () => {
    const previous = previousIdentity();
    const current: TopologyIdentity = {
      faceHashes: [911, 912],
      edgeHashes: [913, 914],
      vertexHashes: [915, 916],
    };
    const evolution: TopologyEvolutionRecord[] = [{
      modifiedIndexed: [0, 0, 2, 4, 0, 4, 1],
      unchangedIndexed: { faces: [[]], edges: [[]], vertices: [[]] },
    }];

    const result = reconcilePersistentTopologyNames(
      "part",
      previous,
      current,
      evolution,
      "split-face",
      [{ partId: "part", identity: previous }],
    );
    const faceNames = result?.persistentNames?.faces || [];

    expect(faceNames).toHaveLength(2);
    expect(faceNames[0].id).not.toBe("part:face:original");
    expect(faceNames[1].id).not.toBe("part:face:original");
    expect(faceNames[0].id).not.toBe(faceNames[1].id);
    expect(faceNames.every((item) => item.parentIds?.includes("part:face:original"))).toBe(true);
  });

  it("treats a null OCCT evolution history as absent instead of throwing", () => {
    const result = reconcilePersistentTopologyNames("part", previousIdentity(), {
      faceHashes: [931], edgeHashes: [932], vertexHashes: [933],
    }, null, "sweep-without-history");
    expect(result?.persistentNames?.faces[0].status).toBe("unresolved");
    expect(result?.persistentNames?.edges[0].status).toBe("unresolved");
    expect(result?.persistentNames?.vertices[0].status).toBe("unresolved");
  });

  it("marks prior names unresolved rather than guessing when evolution history is absent", () => {
    const previous = previousIdentity();
    const current: TopologyIdentity = {
      faceHashes: [921],
      edgeHashes: [922],
      vertexHashes: [923],
    };

    const result = reconcilePersistentTopologyNames("part", previous, current, [], "history-missing");
    const names = result?.persistentNames;

    expect(names?.faces[0].status).toBe("unresolved");
    expect(names?.edges[0].status).toBe("unresolved");
    expect(names?.vertices[0].status).toBe("unresolved");
    expect(names?.retired.map((item) => item.id)).toEqual([
      "part:face:original",
      "part:edge:left",
      "part:edge:right",
      "part:vertex:start",
      "part:vertex:end",
    ]);
  });
});
