/* global describe, expect, it */
import { createEngineeringProject, deriveEngineeringProject, type EngineeringFeatureRecord, type EngineeringPart } from "../src/engineering/engineeringProjectModel";
import { recomputeEngineeringFeatureGraph } from "../src/engineering/cadFeatureGraph";

const basePart = (): EngineeringPart => ({
  id: "feature-chain-seed", kind: "test-solid", name: "Feature chain seed",
  x: 0, y: 0, z: 0, width: 10, depth: 10, height: 10,
  material: "test fixture", editable: true,
});

const feature = (id: string, inputPartId: string, outputPartId: string, deltaMm: number): EngineeringFeatureRecord => ({
  id, operation: "test-parametric-step", label: id, inputPartIds: [inputPartId],
  outputPartId, parameters: { operationParameters: { deltaMm } },
  createdAt: "2026-12-12T00:00:00.000Z", status: "active",
});

const projectWithChain = (deltas: number[]) => {
  const project = createEngineeringProject("elevator", "Feature rebuild regression");
  project.additionalParts = [basePart()];
  project.featureHistory = deltas.map((delta, index) =>
    feature("feature-" + (index + 1), index ? "output-" + index : "feature-chain-seed", "output-" + (index + 1), delta)
  );
  return project;
};

const executeParametricStep = async (item: EngineeringFeatureRecord, inputs: EngineeringPart[]) => {
  const input = inputs[0];
  const delta = Number((item.parameters?.operationParameters as { deltaMm?: number } | undefined)?.deltaMm || 0);
  return [{ ...input, id: item.outputPartId || input.id, width: input.width + delta }];
};

describe("dependent Feature graph rebuild regression", () => {
  it("replays a five-feature dependency chain in order and propagates changed upstream parameters", async () => {
    const project = projectWithChain([1, 2, 3, 4, 5]);
    const first = await recomputeEngineeringFeatureGraph(project, executeParametricStep);
    expect(first.rolledBack).toBe(false);
    expect(first.completed).toEqual(["feature-1", "feature-2", "feature-3", "feature-4", "feature-5"]);
    expect(first.parts.find(part => part.id === "output-5")?.width).toBe(25);

    project.featureHistory![0] = {
      ...project.featureHistory![0],
      parameters: { operationParameters: { deltaMm: 7 } },
    };
    const changed = await recomputeEngineeringFeatureGraph(project, executeParametricStep);
    expect(changed.rolledBack).toBe(false);
    expect(changed.completed).toEqual(first.completed);
    expect(changed.parts.find(part => part.id === "output-5")?.width).toBe(31);
  });

  it("rolls back the entire dependent chain if a downstream Feature fails", async () => {
    const project = projectWithChain([1, 2, 3, 4, 5]);
    const before = deriveEngineeringProject(project).parts;
    const result = await recomputeEngineeringFeatureGraph(project, async (item, inputs) => {
      if (item.id === "feature-4") throw new Error("reference rebuild failure");
      return executeParametricStep(item, inputs);
    });
    expect(result.rolledBack).toBe(true);
    expect(result.failed).toEqual([{ featureId: "feature-4", message: "reference rebuild failure" }]);
    expect(result.completed).toEqual([]);
    expect(result.parts).toEqual(before);
  });

  it("keeps the processed prefix stable when a dependent id sorts before its producer", async () => {
    const project = createEngineeringProject("elevator", "Feature graph stable queue regression");
    project.additionalParts = [basePart()];
    project.featureHistory = [
      feature("z-upstream", "feature-chain-seed", "output-z", 2),
      feature("a-downstream", "output-z", "output-a", 3),
    ];
    const result = await recomputeEngineeringFeatureGraph(project, executeParametricStep);
    expect(result.rolledBack).toBe(false);
    expect(result.completed).toEqual(["z-upstream", "a-downstream"]);
    expect(result.parts.find(part => part.id === "output-a")?.width).toBe(15);
  });
  it("reports preserved legacy snapshots separately and still replays their downstream dependents", async () => {
    const project = projectWithChain([1, 2]);
    const result = await recomputeEngineeringFeatureGraph(project, async (item, inputs) => {
      if (item.id === "feature-1") return {
        parts: [{ ...inputs[0], id: item.outputPartId || inputs[0].id }],
        disposition: "preserved",
        message: "legacy snapshot"
      };
      return executeParametricStep(item, inputs);
    });
    expect(result.rolledBack).toBe(false);
    expect(result.preserved).toEqual(["feature-1"]);
    expect(result.completed).toEqual(["feature-2"]);
    expect(result.parts.find(part => part.id === "output-2")?.width).toBe(12);
  });

  it("discards results when the project revision changes during an asynchronous replay", async () => {
    const project = projectWithChain([1, 2]);
    let current = true;
    const before = deriveEngineeringProject(project).parts;
    const result = await recomputeEngineeringFeatureGraph(project, async (item, inputs) => {
      const output = await executeParametricStep(item, inputs);
      current = false;
      return output;
    }, () => current);
    expect(result.stale).toBe(true);
    expect(result.rolledBack).toBe(true);
    expect(result.completed).toEqual([]);
    expect(result.parts).toEqual(before);
    expect(result.failed[0].message).toContain("نسخه پروژه");
  });

  it("rejects stale geometry returned with a rebuilt disposition", async () => {
    const project = projectWithChain([1]);
    const result = await recomputeEngineeringFeatureGraph(project, async (item, inputs) => [{ ...inputs[0], id: item.outputPartId || inputs[0].id, geometryStatus: "stale" }]);
    expect(result.rolledBack).toBe(true);
    expect(result.completed).toEqual([]);
    expect(result.failed[0].message).toContain("خروجی آن همچنان منسوخ است");
  });

  it("blocks downstream replay when a preserved snapshot is explicitly stale", async () => {
    const project = projectWithChain([1, 2]);
    const result = await recomputeEngineeringFeatureGraph(project, async (item, inputs) => {
      if (item.id === "feature-1") return { parts: [{ ...inputs[0], id: item.outputPartId || inputs[0].id, geometryStatus: "stale" }], disposition: "preserved" };
      return executeParametricStep(item, inputs);
    });
    expect(result.rolledBack).toBe(false);
    expect(result.preserved).toEqual(["feature-1"]);
    expect(result.blocked).toEqual(["feature-1", "feature-2"]);
    expect(result.completed).toEqual([]);
  });

  it("blocks downstream features when an upstream feature is suppressed", async () => {
    const project = projectWithChain([1, 2]);
    project.featureHistory![0] = { ...project.featureHistory![0], status: "suppressed" };
    const result = await recomputeEngineeringFeatureGraph(project, executeParametricStep);
    expect(result.rolledBack).toBe(false);
    expect(result.blocked).toEqual(["feature-1", "feature-2"]);
    expect(result.completed).toEqual([]);
  });

});