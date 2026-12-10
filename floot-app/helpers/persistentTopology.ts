export type TopologyKind = "face" | "edge" | "vertex";
export type PersistentTopologyName = { id: string; kind: TopologyKind; hash: number; index: number; status: "new" | "matched" | "unresolved" };
export type PersistentTopologyRegistry = { version: 1; faces: PersistentTopologyName[]; edges: PersistentTopologyName[]; vertices: PersistentTopologyName[]; retired: PersistentTopologyName[] };

type TopologyIdentity = { faceHashes?: number[]; edgeHashes?: number[]; vertexHashes?: number[]; edgeFaceAdjacency?: { offsets: number[]; values: number[] } | null; persistentNames?: PersistentTopologyRegistry };

export function reconcilePersistentTopologyNames(partId: string, previous: TopologyIdentity | undefined, current: TopologyIdentity | undefined): TopologyIdentity | undefined {
  if (!current) return current;
  const old = previous?.persistentNames;
  const retired = [...(old?.retired || [])];
  const reconcile = (kind: TopologyKind, hashes: number[] | undefined, prior: PersistentTopologyName[] = []) => {
    const used = new Set<string>();
    const next = (hashes || []).map((hash, index) => {
      const match = prior.find(item => item.hash === hash && !used.has(item.id));
      if (match) { used.add(match.id); return { ...match, index, status: "matched" as const }; }
      return { id: partId + ":" + kind + ":" + String(hash) + ":" + index, kind, hash, index, status: old ? "unresolved" as const : "new" as const };
    });
    for (const item of prior) if (!used.has(item.id)) retired.push({ ...item, status: "unresolved" });
    return next;
  };
  return {
    ...current,
    persistentNames: {
      version: 1,
      faces: reconcile("face", current.faceHashes, old?.faces),
      edges: reconcile("edge", current.edgeHashes, old?.edges),
      vertices: reconcile("vertex", current.vertexHashes, old?.vertices),
      retired
    }
  };
}
