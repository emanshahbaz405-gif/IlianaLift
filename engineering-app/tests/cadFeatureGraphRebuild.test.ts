/* global describe, expect, it */
import { createEngineeringProject, type EngineeringFeatureRecord, type EngineeringPart } from "../src/engineering/engineeringProjectModel";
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
    const before = project.additionalParts.map(part => ({ ...part }));
    const result = await recomputeEngineeringFeatureGraph(project, async (item, inputs) => {
      if (item.id === "feature-4") throw new Error("reference rebuild failure");
      return executeParametricStep(item, inputs);
    });
    expect(result.rolledBack).toBe(true);
    expect(result.failed).toEqual([{ featureId: "feature-4", message: "reference rebuild failure" }]);
    expect(result.completed).toEqual([]);
    expect(result.parts).toEqual(before.concat(
      result.parts.filter(part => part.id !== "feature-chain-seed" && part.id !== "shaft-main")
    ).filter(part => part.id === "feature-chain-seed"));
  });
});
