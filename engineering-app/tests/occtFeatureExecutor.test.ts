/* global describe, expect, it */
import { createEngineeringProject, type EngineeringFeatureRecord, type EngineeringPart } from "../src/engineering/engineeringProjectModel";
import { createOcctFeatureExecutor } from "../src/engineering/occtFeatureExecutor";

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
  it("preserves an unsupported legacy snapshot without claiming a geometry rebuild", async () => {
    const project = createEngineeringProject("elevator", "Legacy replay contract");
    const result = await createOcctFeatureExecutor(project)(record("legacy-import-operation"), []);
    expect(result.disposition).toBe("preserved");
    expect(result.parts).toEqual([snapshot]);
    expect(result.message).toContain("Snapshot");
  });

  it("fails explicitly when a replay record has no source snapshot", async () => {
    const project = createEngineeringProject("elevator", "Missing replay snapshot");
    await expect(createOcctFeatureExecutor(project)(record("legacy-import-operation", false), [])).rejects.toThrow("Snapshot");
  });
});
