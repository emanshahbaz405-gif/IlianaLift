export type TopologyKind = "face" | "edge" | "vertex";
export type TopologyRelation = "unchanged" | "modified" | "generated" | "deleted" | "merged" | "unresolved";
export type IndexedTopologyAdjacency = { offsets: number[]; values: number[] };
export type PersistentTopologyName = {
  id: string;
  kind: TopologyKind;
  hash: number;
  index: number;
  status: "new" | "matched" | "unresolved";
  parentIds?: string[];
  featureId?: string;
  generation?: number;
};
export type TopologyLineageLink = {
  operationId: string;
  kind: TopologyKind;
  relation: TopologyRelation;
  inputPartId: string;
  sourceIndex: number;
  sourceId: string;
  targetIndices: number[];
  targetIds: string[];
  mapping: "occt-history" | "unchanged-subshape" | "edge-adjacency" | "none";
};
export type PersistentTopologyRegistry = {
  version: 2;
  faces: PersistentTopologyName[];
  edges: PersistentTopologyName[];
  vertices: PersistentTopologyName[];
  retired: PersistentTopologyName[];
  lineage: TopologyLineageLink[];
};
export type TopologyIdentity = {
  faceHashes?: number[];
  edgeHashes?: number[];
  vertexHashes?: number[];
  edgeFaceAdjacency?: IndexedTopologyAdjacency | null;
  vertexEdgeAdjacency?: IndexedTopologyAdjacency | null;
  persistentNames?: PersistentTopologyRegistry | {
    version: 1;
    faces: PersistentTopologyName[];
    edges: PersistentTopologyName[];
    vertices: PersistentTopologyName[];
    retired: PersistentTopologyName[];
  };
};
export type TopologyEvolutionRecord = {
  modifiedIndexed?: number[];
  generatedIndexed?: number[];
  deletedIndexed?: number[];
  edgeModifiedIndexed?: number[];
  edgeGeneratedIndexed?: number[];
  edgeDeletedIndexed?: number[];
  firstShapeIndexed?: number[];
  lastShapeIndexed?: number[];
  spineGeneratedIndexed?: number[];
  inputShapes?: number[];
  resultCounts?: number[];
  unchangedIndexed?: { faces: number[][]; edges: number[][]; vertices: number[][] };
};
export type TopologySource = { partId: string; identity?: TopologyIdentity };

type IndexedMapEntry = { targets: number[]; relation: "unchanged" | "modified" | "generated" };
type KindMap = Map<number, IndexedMapEntry>;
type SourceMaps = Record<TopologyKind, KindMap>;

const kindPlural: Record<TopologyKind, "faces" | "edges" | "vertices"> = { face: "faces", edge: "edges", vertex: "vertices" };
const kindCode: Record<TopologyKind, number> = { face: 4, edge: 6, vertex: 7 };
const emptyMap = (): KindMap => new Map();
const emptySourceMaps = (): SourceMaps => ({ face: emptyMap(), edge: emptyMap(), vertex: emptyMap() });
type CrossKindMaps = Record<TopologyKind, Record<TopologyKind, KindMap>>;
const emptyCrossKindMaps = (): CrossKindMaps => ({
  face: { face: emptyMap(), edge: emptyMap(), vertex: emptyMap() },
  edge: { face: emptyMap(), edge: emptyMap(), vertex: emptyMap() },
  vertex: { face: emptyMap(), edge: emptyMap(), vertex: emptyMap() },
});

function addMapping(map: KindMap, sourceIndex: number, targetIndex: number, relation: IndexedMapEntry["relation"]): void {
  if (sourceIndex < 0 || targetIndex < 0) return;
  const entry = map.get(sourceIndex) || { targets: [], relation };
  if (!entry.targets.includes(targetIndex)) entry.targets.push(targetIndex);
  if (relation === "generated" || (relation === "modified" && entry.relation === "unchanged")) entry.relation = relation;
  map.set(sourceIndex, entry);
}
function decodeEvolutionRecords(flat: number[] | undefined, targetKind: number): Array<{ input: number; source: number; target: number }> {
  const decoded: Array<{ input: number; source: number; target: number }> = [];
  if (!flat) return decoded;
  for (let cursor = 0; cursor + 2 < flat.length;) {
    const input = Number(flat[cursor++]);
    const source = Number(flat[cursor++]);
    const count = Math.max(0, Math.floor(Number(flat[cursor++])));
    for (let index = 0; index < count && cursor + 1 < flat.length; index++) {
      const kind = Number(flat[cursor++]);
      const target = Number(flat[cursor++]);
      if (kind === targetKind && target >= 0) decoded.push({ input, source, target });
    }
  }
  return decoded;
}
function decodeDeletedRecords(flat: number[] | undefined): Array<{ input: number; source: number }> {
  const decoded: Array<{ input: number; source: number }> = [];
  if (!flat) return decoded;
  for (let cursor = 0; cursor + 1 < flat.length; cursor += 2) decoded.push({ input: Number(flat[cursor]), source: Number(flat[cursor + 1]) });
  return decoded;
}
function stepMaps(record: TopologyEvolutionRecord): SourceMaps[] {
  const inputCount = Math.max(
    record.unchangedIndexed?.faces.length || 0,
    record.unchangedIndexed?.edges.length || 0,
    record.unchangedIndexed?.vertices.length || 0,
    record.inputShapes ? Math.floor(record.inputShapes.length / 3) : 0,
    1
  );
  const maps = Array.from({ length: inputCount }, emptySourceMaps);
  const unchangedKinds: Array<[TopologyKind, number[][] | undefined]> = [
    ["face", record.unchangedIndexed?.faces],
    ["edge", record.unchangedIndexed?.edges],
    ["vertex", record.unchangedIndexed?.vertices],
  ];
  for (const [kind, byInput] of unchangedKinds) {
    (byInput || []).forEach((indices, input) => indices.forEach((target, source) => {
      if (target >= 0) addMapping(maps[input][kind], source, target, "unchanged");
    }));
  }
  const faceSourceRecords = [
    ...decodeEvolutionRecords(record.modifiedIndexed, kindCode.face).map(item => ({ ...item, relation: "modified" as const, sourceKind: "face" as const })),
    ...decodeEvolutionRecords(record.generatedIndexed, kindCode.face).map(item => ({ ...item, relation: "generated" as const, sourceKind: "face" as const })),
  ];
  const edgeSourceRecords = [
    ...decodeEvolutionRecords(record.edgeModifiedIndexed, kindCode.edge).map(item => ({ ...item, relation: "modified" as const, sourceKind: "edge" as const })),
    ...decodeEvolutionRecords(record.edgeGeneratedIndexed, kindCode.edge).map(item => ({ ...item, relation: "generated" as const, sourceKind: "edge" as const })),
  ];
  for (const item of faceSourceRecords) if (maps[item.input]) addMapping(maps[item.input].face, item.source, item.target, item.relation);
  for (const item of edgeSourceRecords) if (maps[item.input]) addMapping(maps[item.input].edge, item.source, item.target, item.relation);
  // Face/edge algorithms can generate lower-dimensional sub-shapes as well.
  for (const item of decodeEvolutionRecords(record.modifiedIndexed, kindCode.edge)) if (maps[item.input]) addMapping(maps[item.input].edge, item.source, item.target, "modified");
  for (const item of decodeEvolutionRecords(record.generatedIndexed, kindCode.edge)) if (maps[item.input]) addMapping(maps[item.input].edge, item.source, item.target, "generated");
  for (const item of decodeEvolutionRecords(record.modifiedIndexed, kindCode.vertex)) if (maps[item.input]) addMapping(maps[item.input].vertex, item.source, item.target, "modified");
  for (const item of decodeEvolutionRecords(record.generatedIndexed, kindCode.vertex)) if (maps[item.input]) addMapping(maps[item.input].vertex, item.source, item.target, "generated");
  for (const item of decodeEvolutionRecords(record.edgeModifiedIndexed, kindCode.vertex)) if (maps[item.input]) addMapping(maps[item.input].vertex, item.source, item.target, "modified");
  for (const item of decodeEvolutionRecords(record.edgeGeneratedIndexed, kindCode.vertex)) if (maps[item.input]) addMapping(maps[item.input].vertex, item.source, item.target, "generated");
  return maps;
}
function composeSourceMaps(
  sources: TopologySource[],
  evolution: TopologyEvolutionRecord[] | null,
): Array<{ source: TopologySource; maps: SourceMaps; crossMaps: CrossKindMaps; deleted: Array<{ kind: TopologyKind; sourceIndex: number }> }> {
  const history = evolution || [];
  const tracked = sources.map(source => {
    const identity = source.identity;
    const maps = emptySourceMaps();
    for (const kind of ["face", "edge", "vertex"] as TopologyKind[]) {
      const hashField: Record<TopologyKind, "faceHashes" | "edgeHashes" | "vertexHashes"> = { face: "faceHashes", edge: "edgeHashes", vertex: "vertexHashes" };
      const count = identity?.[hashField[kind]]?.length || 0;
      for (let index = 0; index < count; index++) maps[kind].set(index, { targets: [index], relation: "unchanged" });
    }
    return { source, maps, crossMaps: emptyCrossKindMaps(), deleted: [] as Array<{ kind: TopologyKind; sourceIndex: number }> };
  });
  if (!history.length) return tracked.map(item => ({ ...item, maps: emptySourceMaps(), crossMaps: emptyCrossKindMaps(), deleted: [] }));
  history.forEach((record, evolutionIndex) => {
    const mapsByInput = stepMaps(record);
    const crossRecords: Array<{ flat: number[] | undefined; sourceKind: TopologyKind; relation: IndexedMapEntry["relation"] }> = [
      { flat: record.modifiedIndexed, sourceKind: "face", relation: "modified" },
      { flat: record.generatedIndexed, sourceKind: "face", relation: "generated" },
      { flat: record.edgeModifiedIndexed, sourceKind: "edge", relation: "modified" },
      { flat: record.edgeGeneratedIndexed, sourceKind: "edge", relation: "generated" },
    ];
    for (let sourceIndex = 0; sourceIndex < tracked.length; sourceIndex++) {
      const inputIndex = evolutionIndex === 0 ? sourceIndex : 0;
      const step = mapsByInput[inputIndex];
      if (!step) {
        tracked[sourceIndex].maps = emptySourceMaps();
        tracked[sourceIndex].crossMaps = emptyCrossKindMaps();
        continue;
      }
      const deletedRecords: Array<{ kind: TopologyKind; flat: number[] | undefined }> = [
        { kind: "face", flat: record.deletedIndexed },
        { kind: "edge", flat: record.edgeDeletedIndexed },
      ];
      for (const deletedRecord of deletedRecords) {
        for (const item of decodeDeletedRecords(deletedRecord.flat)) {
          if (item.input !== inputIndex) continue;
          for (const [originalIndex, current] of tracked[sourceIndex].maps[deletedRecord.kind]) {
            if (current.targets.includes(item.source) &&
              !tracked[sourceIndex].deleted.some(entry => entry.kind === deletedRecord.kind && entry.sourceIndex === originalIndex)) {
              tracked[sourceIndex].deleted.push({ kind: deletedRecord.kind, sourceIndex: originalIndex });
            }
          }
        }
      }
      const nextCross = emptyCrossKindMaps();
      for (const sourceKind of ["face", "edge", "vertex"] as TopologyKind[]) {
        for (const targetKind of ["face", "edge", "vertex"] as TopologyKind[]) {
          if (sourceKind === targetKind) continue;
          for (const [originalIndex, current] of tracked[sourceIndex].crossMaps[sourceKind][targetKind]) {
            for (const currentIndex of current.targets) {
              const mapped = step[targetKind].get(currentIndex);
              if (mapped) for (const targetIndex of mapped.targets) addMapping(nextCross[sourceKind][targetKind], originalIndex, targetIndex, mapped.relation);
            }
          }
        }
      }
      for (const recordMap of crossRecords) {
        for (const targetKind of ["face", "edge", "vertex"] as TopologyKind[]) {
          if (targetKind === recordMap.sourceKind) continue;
          for (const item of decodeEvolutionRecords(recordMap.flat, kindCode[targetKind])) {
            if (item.input !== inputIndex) continue;
            for (const [originalIndex, current] of tracked[sourceIndex].maps[recordMap.sourceKind]) {
              if (current.targets.includes(item.source)) addMapping(nextCross[recordMap.sourceKind][targetKind], originalIndex, item.target, recordMap.relation);
            }
          }
        }
      }
      const next = emptySourceMaps();
      for (const kind of ["face", "edge", "vertex"] as TopologyKind[]) {
        for (const [originalIndex, current] of tracked[sourceIndex].maps[kind]) {
          const targets: number[] = [];
          let relation: IndexedMapEntry["relation"] = current.relation;
          for (const currentIndex of current.targets) {
            const mapped = step[kind].get(currentIndex);
            if (!mapped) continue;
            targets.push(...mapped.targets);
            if (mapped.relation === "generated" || (mapped.relation === "modified" && relation === "unchanged")) relation = mapped.relation;
          }
          if (targets.length) next[kind].set(originalIndex, { targets: [...new Set(targets)].sort((a,b)=>a-b), relation });
        }
      }
      tracked[sourceIndex].maps = next;
      tracked[sourceIndex].crossMaps = nextCross;
    }
  });
  return tracked;
}
function adjacencyFor(adjacency: IndexedTopologyAdjacency | null | undefined, index: number): number[] {
  if (!adjacency || index < 0 || index + 1 >= adjacency.offsets.length) return [];
  return adjacency.values.slice(adjacency.offsets[index], adjacency.offsets[index + 1]);
}
function inferVertexTargets(
  source: TopologyIdentity | undefined,
  target: TopologyIdentity,
  sourceVertexIndex: number,
  edgeMap: KindMap,
): number[] {
  const incident = adjacencyFor(source?.vertexEdgeAdjacency, sourceVertexIndex);
  if (incident.length < 2 || !target.vertexEdgeAdjacency) return [];
  let candidates: Set<number> | undefined;
  for (const sourceEdgeIndex of incident) {
    const mappedEdges = edgeMap.get(sourceEdgeIndex)?.targets || [];
    if (!mappedEdges.length) return [];
    const matchingVertices = new Set<number>();
    for (let vertexIndex = 0; vertexIndex + 1 < target.vertexEdgeAdjacency.offsets.length; vertexIndex++) {
      const targetEdges = adjacencyFor(target.vertexEdgeAdjacency, vertexIndex);
      if (mappedEdges.some(edgeIndex => targetEdges.includes(edgeIndex))) matchingVertices.add(vertexIndex);
    }
    if (!candidates) candidates = matchingVertices;
    else candidates = new Set([...candidates].filter(vertexIndex => matchingVertices.has(vertexIndex)));
    if (!candidates.size) return [];
  }
  return candidates ? [...candidates] : [];
}
function priorByParent(
  prior: PersistentTopologyName[],
  kind: TopologyKind,
  parents: string[],
  generation: number,
): PersistentTopologyName | undefined {
  const sorted = [...parents].sort();
  return prior.find(item => item.kind === kind && (item.generation || 0) === generation &&
    [...(item.parentIds || [])].sort().join("|") === sorted.join("|"));
}

export function reconcilePersistentTopologyNames(
  partId: string,
  previous: TopologyIdentity | undefined,
  current: TopologyIdentity | undefined,
  evolution: TopologyEvolutionRecord[] | null = [],
  featureId = "initial",
  inputSources: TopologySource[] = [],
): TopologyIdentity | undefined {
  if (!current) return current;
  const oldRegistry = previous?.persistentNames;
  const history = evolution || [];
  const sourceMaps = composeSourceMaps(inputSources, history);
  type ParentEntry = { id: string; relation: IndexedMapEntry["relation"]; sourceKind: TopologyKind; sourceIndex: number; partId: string };
  const parentMap: Record<TopologyKind, Map<number, ParentEntry[]>> = { face: new Map(), edge: new Map(), vertex: new Map() };
  const addParent = (targetKind: TopologyKind, targetIndex: number, entry: ParentEntry) => {
    const list = parentMap[targetKind].get(targetIndex) || [];
    if (!list.some(item => item.id === entry.id && item.sourceKind === entry.sourceKind && item.sourceIndex === entry.sourceIndex)) list.push(entry);
    parentMap[targetKind].set(targetIndex, list);
  };
  const deletedLinks: TopologyLineageLink[] = [];
  for (const { source, maps, deleted } of sourceMaps) {
    for (const kind of ["face", "edge", "vertex"] as TopologyKind[]) {
      const oldNames = source.identity?.persistentNames?.[kindPlural[kind]] || [];
      for (const [sourceIndex, mapped] of maps[kind]) {
        const sourceName = oldNames[sourceIndex];
        const sourceId = sourceName?.id || source.partId + ":" + kind + ":legacy:" + sourceIndex;
        for (const targetIndex of mapped.targets) {
          addParent(kind, targetIndex, { id: sourceId, relation: mapped.relation, sourceKind: kind, sourceIndex, partId: source.partId });
        }
      }
    }
    for (const item of deleted) {
      const sourceName = source.identity?.persistentNames?.[kindPlural[item.kind]]?.[item.sourceIndex];
      if (sourceName) deletedLinks.push({
        operationId: featureId, kind: item.kind, relation: "deleted", inputPartId: source.partId,
        sourceIndex: item.sourceIndex, sourceId: sourceName.id, targetIndices: [], targetIds: [], mapping: "occt-history",
      });
    }
  }
  // Compose cross-dimensional OCCT history through every operation in a feature chain.
  // This preserves, for example, an original edge's lineage when a later operation
  // turns its intermediate descendants into final faces or vertices.
  for (const { source, crossMaps } of sourceMaps) {
    for (const sourceKind of ["face", "edge", "vertex"] as TopologyKind[]) {
      const sourceNames = source.identity?.persistentNames?.[kindPlural[sourceKind]] || [];
      for (const targetKind of ["face", "edge", "vertex"] as TopologyKind[]) {
        if (sourceKind === targetKind) continue;
        for (const [sourceIndex, mapped] of crossMaps[sourceKind][targetKind]) {
          const sourceName = sourceNames[sourceIndex];
          if (!sourceName) continue;
          for (const targetIndex of mapped.targets) {
            addParent(targetKind, targetIndex, {
              id: sourceName.id, relation: mapped.relation, sourceKind, sourceIndex, partId: source.partId,
            });
          }
        }
      }
    }
  }
  // Vertices do not have a dedicated OCCT evolution list in this wrapper. Recover only
  // unambiguous vertex lineage from the exact edge-to-vertex incidence graph.
  for (const { source, maps } of sourceMaps) {
    const oldVertices = source.identity?.persistentNames?.vertices || [];
    for (let sourceIndex = 0; sourceIndex < oldVertices.length; sourceIndex++) {
      if (maps.vertex.has(sourceIndex)) continue;
      const candidates = inferVertexTargets(source.identity, current, sourceIndex, maps.edge);
      if (candidates.length === 1) {
        addParent("vertex", candidates[0], { id: oldVertices[sourceIndex].id, relation: "modified", sourceKind: "vertex", sourceIndex, partId: source.partId });
        maps.vertex.set(sourceIndex, { targets: candidates, relation: "modified" });
      }
    }
  }
  const lineage: TopologyLineageLink[] = [...deletedLinks];
  const retired = [...(oldRegistry?.retired || [])];
  const hasUsableHistory = (evolution || []).some(record => Boolean(record.unchangedIndexed?.faces?.length || record.unchangedIndexed?.edges?.length || record.unchangedIndexed?.vertices?.length || record.modifiedIndexed?.length || record.generatedIndexed?.length || record.edgeModifiedIndexed?.length || record.edgeGeneratedIndexed?.length));
  // Count distinct target sub-shapes per source name. A source that maps to multiple
  // targets was split and must not pass its old persistent name to every child.
  const sourceTargetMultiplicity = new Map<string, number>();
  for (const kind of ["face", "edge", "vertex"] as TopologyKind[]) {
    for (const entries of parentMap[kind].values()) {
      for (const entry of entries) {
        const key = kind + "|" + entry.partId + "|" + entry.sourceKind + "|" + entry.id;
        sourceTargetMultiplicity.set(key, (sourceTargetMultiplicity.get(key) || 0) + 1);
      }
    }
  }
  const buildNames = (kind: TopologyKind, hashes: number[] | undefined, prior: PersistentTopologyName[] = []) => {
    const parents = parentMap[kind], names: PersistentTopologyName[] = [];
    const generatedOrdinal = new Map<string, number>();
    const usedPrior = new Set<string>();
    for (let index = 0; index < (hashes || []).length; index++) {
      const entries = parents.get(index) || [];
      const parentIds = [...new Set(entries.map(entry => entry.id))].sort();
      const inherited = entries.filter(entry => entry.sourceKind === kind && entry.relation !== "generated");
      const inheritedWasSplit = inherited.some(entry => (sourceTargetMultiplicity.get(kind + "|" + entry.partId + "|" + entry.sourceKind + "|" + entry.id) || 0) > 1);
      let generation = 0;
      let id: string;
      let status: PersistentTopologyName["status"];
      if (inherited.length === 1 && parentIds.length === 1 && !inheritedWasSplit) {
        id = inherited[0].id;
        status = "matched";
      } else if (inherited.length > 1 || (inherited.length === 1 && parentIds.length > 1)) {
        const previousMerge = priorByParent(prior, kind, parentIds, 0);
        id = previousMerge?.id || partId + ":" + kind + ":" + featureId + ":merge:" + parentIds.join("+");
        status = previousMerge ? "matched" : "new";
        generation = 0;
      } else if (parentIds.length) {
        const key = parentIds.join("|");
        generation = generatedOrdinal.get(key) || 0;
        generatedOrdinal.set(key, generation + 1);
        const previousGenerated = priorByParent(prior, kind, parentIds, generation);
        id = previousGenerated?.id || partId + ":" + kind + ":" + featureId + ":generated:" + key + ":" + generation;
        status = previousGenerated ? "matched" : "new";
      } else {
        const stableRootId = partId + ":" + kind + ":" + featureId + ":root:" + index;
        if (oldRegistry && !hasUsableHistory) {
          generation = Math.max(-1, ...prior.map(item => item.generation ?? -1)) + 1;
          id = partId + ":" + kind + ":" + featureId + ":unresolved:" + index + ":" + generation;
          status = "unresolved";
        } else {
          const previousRoot = prior.find(item => item.id === stableRootId);
          id = previousRoot?.id || stableRootId;
          status = previousRoot ? "matched" : "new";
          generation = index;
        }
      }
      if (usedPrior.has(id)) {
        const key = parentIds.join("|") || id;
        generation = generatedOrdinal.get(key) || 0;
        generatedOrdinal.set(key, generation + 1);
        const previousDerived = priorByParent(prior, kind, parentIds, generation);
        id = previousDerived?.id || partId + ":" + kind + ":" + featureId + ":derived:" + key + ":" + generation;
        status = previousDerived ? "matched" : "new";
      }
      usedPrior.add(id);
      const name: PersistentTopologyName = { id, kind, hash: Number((hashes || [])[index]), index, status, parentIds, featureId, generation };
      names.push(name);
    }
    for (const entry of parents.entries()) {
      const [targetIndex, sources] = entry;
      const target = names[targetIndex];
      if (!target) continue;
      const sourceIds = [...new Set(sources.map(source => source.id))];
      const relation: TopologyRelation = sourceIds.length > 1 ? "merged" : sources[0]?.relation || "unresolved";
      for (const source of sources) {
        lineage.push({
          operationId: featureId, kind, relation, inputPartId: source.partId,
          sourceIndex: source.sourceIndex, sourceId: source.id, targetIndices: [targetIndex], targetIds: [target.id],
          mapping: source.relation === "unchanged" ? "unchanged-subshape" : "occt-history",
        });
      }
      if (sourceIds.length > 0) target.parentIds = sourceIds;
    }
    for (const item of prior) if (!usedPrior.has(item.id) && !retired.some(old => old.id === item.id)) retired.push({ ...item, status: "unresolved" });
    return names;
  };
  const faces = buildNames("face", current.faceHashes, oldRegistry?.faces || []);
  const edges = buildNames("edge", current.edgeHashes, oldRegistry?.edges || []);
  const vertices = buildNames("vertex", current.vertexHashes, oldRegistry?.vertices || []);
  return {
    ...current,
    persistentNames: { version: 2, faces, edges, vertices, retired, lineage },
  };
}


/** Resolve a stable persistent subshape identity to the current OCCT index.
 * Unresolved or retired identities are deliberately not mapped by hash or array position.
 */
export function resolvePersistentTopologyIndex(
  identity: TopologyIdentity | undefined,
  kind: TopologyKind,
  persistentId: string,
): number | undefined {
  if (!persistentId) return undefined;
  const registry = identity?.persistentNames;
  if (!registry) return undefined;
  const names = kind === "face" ? registry.faces : kind === "edge" ? registry.edges : registry.vertices;
  const match = names.find(item => item.id === persistentId);
  if (!match || match.status === "unresolved" || !Number.isInteger(match.index) || match.index < 0) return undefined;
  return match.index;
}
