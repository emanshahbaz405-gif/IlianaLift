/* global describe, expect, it */
import { createEngineeringProject, type EngineeringFeatureRecord, type EngineeringPart } from "../src/engineering/engineeringProjectModel";
import { createOcctFeatureExecutor, normalizeOcctFeatureMesh } from "../src/engineering/occtFeatureExecutor";

const snapshot: EngineeringPart = {
  id: "legacy-output", kind: "legacy-solid", name: "Legacy solid",
  x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
  material: "legacy", editable: true
};

const record = (workerType: string, withSnapshot = true): EngineeringFeatureRecord => ({
  id: "legacy-feature", operation: workerType, label: "Legacy feature",
  outputPartId: snapshot.id, inputPartIds: [],
  parameters: withSnapshot ? { workerType, partSnapshot: snapshot, operationParameters: {} } : { workerType, operationParameters: {} },
  createdAt: "2026-12-21T00:00:00.000Z", status: "active"
});

describe("OCCT feature replay contract", () => {
  it("preserves unsupported legacy metadata but marks snapshots without provenance as stale", async () => {
    const project = createEngineeringProject("elevator", "Legacy replay contract");
    const result = await createOcctFeatureExecutor(project)(record("legacy-import-operation"), []);
    expect(result.disposition).toBe("preserved");
    expect(result.parts).toHaveLength(1);
    expect(result.parts[0]).toMatchObject({ id: snapshot.id, geometryStatus: "stale" });
    expect(result.parts[0].occtMesh).toBeUndefined();
    expect(result.message).toContain("منشأ یا نسخه قابل اثبات ندارد");
  });

  it("fails explicitly when a replay record has no source snapshot", async () => {
    const project = createEngineeringProject("elevator", "Missing replay snapshot");
    await expect(createOcctFeatureExecutor(project)(record("legacy-import-operation", false), [])).rejects.toThrow("Snapshot");
  });

  it("accepts only OCCT-confirmed valid geometry with consistent finite mesh buffers", () => {
    const valid = {
      valid: true,
      brep: "valid-brep",
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      indices: [0, 1, 2],
      volumeMm3: 1
    };
    expect(normalizeOcctFeatureMesh(valid).volumeMm3).toBe(1);
    expect(() => normalizeOcctFeatureMesh({ ...valid, valid: false })).toThrow("هندسه معتبر");
    expect(() => normalizeOcctFeatureMesh({ ...valid, indices: [0, 1, 3] })).toThrow("شاخص‌های مثلث‌بندی");
    expect(() => normalizeOcctFeatureMesh({ ...valid, normals: [0, 0, 1] })).toThrow("بردارهای نرمال");
    expect(() => normalizeOcctFeatureMesh({ ...valid, positions: [0, 0, Number.NaN, 1, 0, 0, 0, 1, 0] })).toThrow("مختصات مش");
    expect(() => normalizeOcctFeatureMesh({ ...valid, volumeMm3: Number.NaN })).toThrow("حجم گزارش‌شده");
  });
});
