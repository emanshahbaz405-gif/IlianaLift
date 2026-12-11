import type { EngineeringFeatureRecord, EngineeringPart, EngineeringProjectModel } from "./engineeringProjectModel";
import { reconcilePersistentTopologyNames } from "./persistentTopology";
import { OCCT_CAD_WORKER_URL } from "./occtRuntime";

const WORKER_URL = OCCT_CAD_WORKER_URL;

type FeatureParameters = {
  workerType?: string;
  operationParameters?: Record<string, unknown>;
  sourceSketchId?: string;
  partSnapshot?: EngineeringPart;
};

function meshPayload(data: any): NonNullable<EngineeringPart["occtMesh"]> {
  if (!data?.brep || !data?.positions || !data?.indices) throw new Error("OCCT خروجی B-rep یا مش معتبر برنگرداند.");
  return {
    positions: Array.from(data.positions as ArrayLike<number>),
    normals: Array.from(data.normals as ArrayLike<number>),
    indices: Array.from(data.indices as ArrayLike<number>),
    brep: String(data.brep),
    volumeMm3: Number(data.volumeMm3),
    faceGroups: data.faceGroups ? Array.from(data.faceGroups as ArrayLike<number>) : undefined,
    faceGroupsIndexed: data.faceGroupsIndexed ? Array.from(data.faceGroupsIndexed as ArrayLike<number>) : undefined,
    topologyIdentity: data.topologyIdentity,
    topologyEvolution: data.topologyEvolution
  };
}

function bounds(positions: number[]) {
  const result = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (let i = 0; i < positions.length; i += 3) {
    result.minX = Math.min(result.minX, positions[i]); result.maxX = Math.max(result.maxX, positions[i]);
    result.minY = Math.min(result.minY, positions[i + 1]); result.maxY = Math.max(result.maxY, positions[i + 1]);
    result.minZ = Math.min(result.minZ, positions[i + 2]); result.maxZ = Math.max(result.maxZ, positions[i + 2]);
  }
  if (!Number.isFinite(result.minX)) throw new Error("مش خروجی OCCT خالی است.");
  return result;
}

export function createOcctFeatureExecutor(project: EngineeringProjectModel) {
  return async (feature: EngineeringFeatureRecord, inputs: EngineeringPart[]): Promise<EngineeringPart[]> => {
    const stored = (feature.parameters || {}) as FeatureParameters;
    const params = stored.operationParameters || {};
    const snapshot = stored.partSnapshot;
    if (!snapshot) throw new Error("Snapshot قطعه برای بازسازی این Feature در تاریخچه موجود نیست.");
    const workerType = String(stored.workerType || feature.operation || "");
    const inputBReps = inputs.map(part => part.occtMesh?.brep || "");
    let payload: Record<string, unknown> = { type: workerType };

    if (workerType === "build-sketch-solid") {
      const sketchId = String(stored.sourceSketchId || params.sourceSketchId || snapshot.cadGeometry?.sourceSketchId || "");
      const sketch = (project.sketches || []).find(item => item.id === sketchId);
      if (!sketch) throw new Error("اسکچ منبع برای بازسازی حجم پیدا نشد: " + sketchId);
      payload = { type: workerType, sketch, operation: params.operation || snapshot.cadGeometry?.kind || "extrude", depthMm: params.depthMm || snapshot.cadGeometry?.depthMm || 100, revolveAngleDeg: params.revolveAngleDeg || snapshot.cadGeometry?.revolveAngleDeg || 360 };
    } else if (workerType === "loft-solid") {
      const ids = Array.isArray(params.sectionSketchIds) ? params.sectionSketchIds.map(String) : [];
      const sections = ids.map(id => (project.sketches || []).find(item => item.id === id)).filter(Boolean);
      if (sections.length !== ids.length || sections.length < 2) throw new Error("اسکچ‌های مقطع Loft برای بازسازی کامل نیستند.");
      payload = { type: workerType, sections, ruled: Boolean(params.ruled) };
    } else if (workerType === "boolean-op") {
      if (inputBReps.length !== 2 || inputBReps.some(value => !value)) throw new Error("عملیات بولی برای بازسازی به دو B-rep ورودی نیاز دارد.");
      payload = { type: workerType, operation: params.operation, firstBrep: inputBReps[0], secondBrep: inputBReps[1] };
    } else if (workerType === "hole-solid" || workerType === "offset-solid" || workerType === "edge-modifier" || workerType === "shell-solid" || workerType === "pattern-solid" || workerType === "transform-solid") {
      if (inputBReps.length !== 1 || !inputBReps[0]) throw new Error("این عملیات برای بازسازی به یک B-rep ورودی نیاز دارد.");
      payload = { ...params, type: workerType, brep: inputBReps[0] };
    } else if (workerType === "sweep-solid") {
      if (!params.profile || !Array.isArray(params.path)) throw new Error("پروفیل یا مسیر Sweep در تاریخچه موجود نیست.");
      payload = { ...params, type: workerType };
    } else if (workerType === "primitive-solid") {
      payload = { ...params, type: workerType };
    } else {
      // Legacy records retain their original exact B-rep snapshot until a replay definition exists.
      return [{ ...snapshot, id: feature.outputPartId || snapshot.id }];
    }

    const response = await fetch(WORKER_URL);
    if (!response.ok) throw new Error("دریافت Worker بازسازی OCCT ناموفق بود.");
    const source = await response.text();
    const blobUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    const worker = new Worker(blobUrl, { type: "module" });
    let result: any;
    try {
      result = await new Promise((resolve, reject) => {
        worker.onmessage = (event: MessageEvent) => {
          if (event.data?.type === "occt-solid-error") reject(new Error(event.data.message || "خطای بازسازی OCCT"));
          else if (event.data?.brep && event.data?.positions) resolve(event.data);
        };
        worker.onerror = (event: ErrorEvent) => reject(new Error(event.message || "خطای Worker بازسازی OCCT"));
        worker.postMessage(payload);
      });
    } finally {
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
    }

    const mesh = meshPayload(result);
    const box = bounds(mesh.positions);
    const rebuilt: EngineeringPart = {
      ...snapshot,
      id: feature.outputPartId || snapshot.id,
      x: box.minX, y: box.minY, z: box.minZ,
      width: Math.max(0.001, box.maxX - box.minX),
      depth: Math.max(0.001, box.maxY - box.minY),
      height: Math.max(0.001, box.maxZ - box.minZ),
      sourcePartIds: [...(feature.inputPartIds || [])],
      occtMesh: {
        ...mesh,
        topologyIdentity: reconcilePersistentTopologyNames(
          feature.outputPartId || snapshot.id,
          snapshot.occtMesh?.topologyIdentity,
          mesh.topologyIdentity,
          mesh.topologyEvolution,
          feature.id,
          inputs.map(input => ({ partId: input.id, identity: input.occtMesh?.topologyIdentity }))
        )
      }
    };
    return [rebuilt];
  };
}

export type FeatureRecomputeResult = {
  project: EngineeringProjectModel;
  parts: EngineeringPart[];
  executedFeatureIds: string[];
};

function orderedActiveFeatures(features: EngineeringFeatureRecord[]): EngineeringFeatureRecord[] {
  const active = features.filter(feature => feature.status === "active" && feature.outputPartId);
  const byId = new Map(active.map(feature => [feature.id, feature]));
  const byOutput = new Map(active.map(feature => [feature.outputPartId as string, feature]));
  const outgoing = new Map<string, Set<string>>();
  const indegree = new Map(active.map(feature => [feature.id, 0]));
  for (const feature of active) {
    const dependencies = new Set<string>(feature.dependencies || []);
    for (const inputId of feature.inputPartIds || []) {
      const parent = byOutput.get(inputId);
      if (parent) dependencies.add(parent.id);
      else {
        const removedProducer = features.find(item => item.outputPartId === inputId && item.status !== "active");
        if (removedProducer) throw new Error("Feature «" + feature.label + "» به خروجی Feature غیرفعال وابسته است: " + inputId);
      }
    }
    for (const dependencyId of dependencies) {
      if (!byId.has(dependencyId)) {
        const inactive = features.find(item => item.id === dependencyId);
        if (inactive) throw new Error("وابستگی Feature «" + feature.label + "» فعال نیست: " + dependencyId);
        continue;
      }
      const targets = outgoing.get(dependencyId) || new Set<string>();
      if (!targets.has(feature.id)) {
        targets.add(feature.id);
        outgoing.set(dependencyId, targets);
        indegree.set(feature.id, (indegree.get(feature.id) || 0) + 1);
      }
    }
  }
  const orderKey = (id: string) => {
    const feature = byId.get(id)!;
    return feature.createdAt + "|" + id;
  };
  const ready = active.filter(feature => indegree.get(feature.id) === 0).map(feature => feature.id).sort((a,b)=>orderKey(a).localeCompare(orderKey(b)));
  const ordered: EngineeringFeatureRecord[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    ordered.push(byId.get(id)!);
    for (const next of outgoing.get(id) || []) {
      const remaining = (indegree.get(next) || 0) - 1;
      indegree.set(next, remaining);
      if (remaining === 0) {
        ready.push(next);
        ready.sort((a,b)=>orderKey(a).localeCompare(orderKey(b)));
      }
    }
  }
  if (ordered.length !== active.length) throw new Error("چرخه وابستگی در Feature Tree وجود دارد؛ بازسازی بدون تغییر مدل متوقف شد.");
  return ordered;
}

/**
 * Replays the active feature history in dependency order. Pass the current derived
 * part set as seedParts; the function is transactional and returns no partial project
 * when an OCCT operation fails.
 */
export async function recomputeEngineeringFeatureHistory(
  project: EngineeringProjectModel,
  seedParts: EngineeringPart[],
): Promise<FeatureRecomputeResult> {
  const features = project.featureHistory || [];
  const ordered = orderedActiveFeatures(features);
  const featureOutputIds = new Set(features.map(feature => feature.outputPartId).filter((id): id is string => Boolean(id)));
  const additionalIds = new Set(project.additionalParts.map(part => part.id));
  const working = new Map(seedParts.filter(part => !featureOutputIds.has(part.id)).map(part => [part.id, part]));
  const execute = createOcctFeatureExecutor(project);
  const executedFeatureIds: string[] = [];
  for (const feature of ordered) {
    const inputIds = feature.inputPartIds || [];
    const inputs = inputIds.map(id => {
      const part = working.get(id);
      if (!part) throw new Error("ورودی Feature «" + feature.label + "» در زنجیره بازسازی موجود نیست: " + id);
      return part;
    });
    const outputs = await execute(feature, inputs);
    if (!outputs.length) throw new Error("بازسازی Feature خروجی هندسی تولید نکرد: " + feature.label);
    for (const output of outputs) working.set(output.id, output);
    executedFeatureIds.push(feature.id);
  }
  const allParts = [...working.values()];
  const additionalParts = [
    ...allParts.filter(part => additionalIds.has(part.id) && !featureOutputIds.has(part.id)),
    ...allParts.filter(part => featureOutputIds.has(part.id)),
  ];
  const now = new Date().toISOString();
  return {
    project: { ...project, additionalParts, revision: project.revision + 1, updatedAt: now },
    parts: allParts,
    executedFeatureIds,
  };
}
