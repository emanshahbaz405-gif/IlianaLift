import type { EngineeringFeatureRecord, EngineeringPart, EngineeringProjectModel } from "./engineeringProjectModel";
import type { FeatureExecutionResult } from "./cadFeatureGraph";
import { reconcilePersistentTopologyNames, resolvePersistentTopologyIndex } from "./persistentTopology";
import { OCCT_CAD_WORKER_URL } from "./occtRuntime";

const WORKER_URL = OCCT_CAD_WORKER_URL;

type FeatureParameters = {
  workerType?: string;
  operationParameters?: Record<string, unknown>;
  sourceSketchId?: string;
  partSnapshot?: EngineeringPart;
};

type OcctWorkerMeshData = {
  brep?: unknown; positions?: ArrayLike<number>; normals?: ArrayLike<number>; indices?: ArrayLike<number>;
  volumeMm3?: unknown; valid?: unknown; faceGroups?: ArrayLike<number>; faceGroupsIndexed?: ArrayLike<number>;
  topologyIdentity?: NonNullable<EngineeringPart["occtMesh"]>["topologyIdentity"];
  topologyEvolution?: NonNullable<EngineeringPart["occtMesh"]>["topologyEvolution"];
};

export function normalizeOcctFeatureMesh(data: OcctWorkerMeshData): NonNullable<EngineeringPart["occtMesh"]> {
  if (!data?.brep || data.valid !== true || !data.positions || !data.normals || !data.indices) {
    throw new Error("OCCT هندسه معتبر و کامل برای بازسازی برنگرداند.");
  }
  const positions = Array.from(data.positions);
  const normals = Array.from(data.normals);
  const indices = Array.from(data.indices);
  const volumeMm3 = Number(data.volumeMm3);
  if (positions.length < 9 || positions.length % 3 !== 0 || positions.some(value => !Number.isFinite(Number(value)))) {
    throw new Error("مختصات مش OCCT ناقص یا غیرمتناهی است.");
  }
  if (normals.length !== positions.length || normals.some(value => !Number.isFinite(Number(value)))) {
    throw new Error("بردارهای نرمال مش OCCT با مختصات هندسه سازگار نیستند.");
  }
  if (indices.length < 3 || indices.length % 3 !== 0 || indices.some(value => !Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) >= positions.length / 3)) {
    throw new Error("شاخص‌های مثلث‌بندی مش OCCT نامعتبر هستند.");
  }
  if (!Number.isFinite(volumeMm3) || volumeMm3 < 0) {
    throw new Error("حجم گزارش‌شده توسط OCCT معتبر نیست.");
  }
  return {
    positions,
    normals,
    indices,
    brep: String(data.brep),
    volumeMm3,
    faceGroups: data.faceGroups ? Array.from(data.faceGroups) : undefined,
    faceGroupsIndexed: data.faceGroupsIndexed ? Array.from(data.faceGroupsIndexed) : undefined,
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
  return async (feature: EngineeringFeatureRecord, inputs: EngineeringPart[]): Promise<FeatureExecutionResult> => {
    const stored = (feature.parameters || {}) as FeatureParameters;
    const params = stored.operationParameters || {};
    const snapshot = stored.partSnapshot;
    const workerType = String(stored.workerType || feature.operation || "");
    const inputBReps = inputs.map(part => part.occtMesh?.brep || "");
    const outputId = feature.outputPartId || snapshot?.id || feature.id;
    const outputBase: EngineeringPart = snapshot || inputs[0] || {
      id: outputId, kind: "cad-solid", name: feature.label || feature.operation,
      x: 0, y: 0, z: 0, width: 1, depth: 1, height: 1,
      material: "user-defined", editable: true
    };
    let payload: Record<string, unknown> = { type: workerType };

    if (workerType === "build-sketch-solid") {
      const sketchId = String(stored.sourceSketchId || params.sourceSketchId || snapshot?.cadGeometry?.sourceSketchId || "");
      const sketch = (project.sketches || []).find(item => item.id === sketchId);
      if (!sketch) throw new Error("اسکچ منبع برای بازسازی حجم پیدا نشد: " + sketchId);
      payload = { type: workerType, sketch, operation: params.operation || snapshot?.cadGeometry?.kind || "extrude", depthMm: params.depthMm ?? snapshot?.cadGeometry?.depthMm ?? 100, revolveAngleDeg: params.revolveAngleDeg ?? snapshot?.cadGeometry?.revolveAngleDeg ?? 360 };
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
      const sourceIdentity = inputs[0]?.occtMesh?.topologyIdentity;
      if (workerType === "shell-solid" && typeof params.facePersistentId === "string") {
        const faceIndex = resolvePersistentTopologyIndex(sourceIdentity, "face", params.facePersistentId);
        if (faceIndex === undefined) throw new Error("شناسه پایدار سطح انتخاب‌شده پس از بازسازی ورودی قابل بازیابی نیست؛ انتخاب سطح باید دوباره انجام شود.");
        payload = { ...params, faceIndex, type: workerType, brep: inputBReps[0] };
      } else if (workerType === "edge-modifier" && typeof params.edgePersistentId === "string") {
        const edgeIndex = resolvePersistentTopologyIndex(sourceIdentity, "edge", params.edgePersistentId);
        if (edgeIndex === undefined) throw new Error("شناسه پایدار یال انتخاب‌شده پس از بازسازی ورودی قابل بازیابی نیست؛ انتخاب یال باید دوباره انجام شود.");
        payload = { ...params, edgeIndices: [edgeIndex], type: workerType, brep: inputBReps[0] };
      } else {
        payload = { ...params, type: workerType, brep: inputBReps[0] };
      }
    } else if (workerType === "sweep-solid") {
      if (!params.profile) throw new Error("پروفیل Sweep در تاریخچه موجود نیست.");
      const sketchId = String(stored.sourceSketchId || params.sourceSketchId || "");
      const sketch = (project.sketches || []).find(item => item.id === sketchId);
      const profileId = String((params.profile as {id?:unknown}).id || params.profileEntityId || "");
      const profile = sketch?.entities.find(entity => entity.id === profileId);
      if (!sketch || !profile || !profile.closed) throw new Error("پروفیل بسته Sweep در اسکچ منبع فعلی پیدا نشد؛ بازسازی از Snapshot قدیمی مجاز نیست.");
      let path = Array.isArray(params.path) ? params.path : [];
      const pathSketchId = String(params.pathSketchId || "");
      if (pathSketchId) {
        const pathSketch = (project.sketches || []).find(item => item.id === pathSketchId);
        const pathEntityId = String(params.pathEntityId || "");
        const pathEntity = pathSketch?.entities.find(entity => entity.id === pathEntityId);
        if (!pathSketch || !pathEntity || pathEntity.kind !== "polyline" || pathEntity.closed || pathEntity.points.length < 2) throw new Error("اسکچ مسیر Sweep در نسخه جاری پروژه پیدا نشد یا مسیر باز معتبر ندارد.");
        const offset = Number(pathSketch.offsetMm) || 0;
        path = pathEntity.points.map(point => pathSketch.plane === "XZ" ? ({ x: point.x, y: offset, z: point.y }) : pathSketch.plane === "YZ" ? ({ x: offset, y: point.x, z: point.y }) : ({ x: point.x, y: point.y, z: offset }));
      }
      if (!Array.isArray(path) || path.length < 2) throw new Error("مسیر Sweep در تاریخچه موجود نیست یا کمتر از دو نقطه دارد.");
      payload = { ...params, path, profile, profilePlane: sketch.plane || "XY", profileOffsetMm: sketch.offsetMm || 0, type: workerType };    } else if (workerType === "primitive-solid") {
      payload = { ...params, type: workerType };
    } else {
      if (!snapshot) throw new Error("برای Feature قدیمیِ فاقد تعریف بازسازی، Snapshot در دسترس نیست؛ بازسازی متوقف شد.");
      const provenance = snapshot.geometryProvenance;
      const sketchVersionsMatch = (feature.sourceSketchIds || []).every(id => {
        const current = (project.sketches || []).find(item => item.id === id);
        return Boolean(current) && Number(feature.sourceSketchRevisions?.[id] || 0) === (Number(current?.revision) || 1);
      });
      const verified = provenance?.featureId === feature.id
        && Number.isFinite(provenance.committedProjectRevision)
        && provenance.committedProjectRevision <= project.revision
        && sketchVersionsMatch
        && snapshot.geometryStatus !== "stale"
        && Boolean(snapshot.occtMesh?.brep);
      const preserved = verified
        ? { ...snapshot, id: outputId, geometryStatus: "current" as const }
        : { ...snapshot, id: outputId, occtMesh: undefined, geometryStatus: "stale" as const, geometryProvenance: undefined };
      return {
        parts: [preserved],
        disposition: "preserved",
        message: verified
          ? "بازاجرای این Feature پشتیبانی نمی‌شود؛ Snapshot دارای منشأ معتبر حفظ شد و به‌عنوان بازسازی جدید گزارش نشد."
          : "Snapshot قدیمی منشأ یا نسخه قابل اثبات ندارد؛ فقط فراداده حفظ شد و هندسه منسوخ/مسدود است."
      };
    }

    const response = await fetch(WORKER_URL);
    if (!response.ok) throw new Error("دریافت Worker بازسازی OCCT ناموفق بود.");
    const source = await response.text();
    const blobUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    const worker = new Worker(blobUrl, { type: "module" });
    let result: OcctWorkerMeshData;
    try {
      result = await new Promise<OcctWorkerMeshData>((resolve, reject) => {
        worker.onmessage = (event: MessageEvent) => {
          if (event.data?.type === "occt-solid-error") reject(new Error(event.data.message || "خطای بازسازی OCCT"));
          else if (event.data?.brep && event.data?.positions) resolve(event.data as OcctWorkerMeshData);
        };
        worker.onerror = (event: ErrorEvent) => reject(new Error(event.message || "خطای Worker بازسازی OCCT"));
        worker.postMessage(payload);
      });
    } finally {
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
    }

    const mesh = normalizeOcctFeatureMesh(result);
    const box = bounds(mesh.positions);
    const rebuilt: EngineeringPart = {
      ...outputBase,
      id: outputId,
      x: box.minX, y: box.minY, z: box.minZ,
      width: Math.max(0.001, box.maxX - box.minX),
      depth: Math.max(0.001, box.maxY - box.minY),
      height: Math.max(0.001, box.maxZ - box.minZ),
      sourcePartIds: [...(feature.inputPartIds || [])],
      geometryStatus: "current",
      occtMesh: {
        ...mesh,
        topologyIdentity: reconcilePersistentTopologyNames(
          feature.outputPartId || snapshot.id,
          snapshot?.occtMesh?.topologyIdentity,
          mesh.topologyIdentity,
          mesh.topologyEvolution,
          feature.id,
          inputs.map(input => ({ partId: input.id, identity: input.occtMesh?.topologyIdentity }))
        )
      }
    };
    return { parts: [rebuilt], disposition: "rebuilt" };
  };
}

