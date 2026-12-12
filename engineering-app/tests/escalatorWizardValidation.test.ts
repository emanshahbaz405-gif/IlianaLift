/* global describe, expect, it */
import { calculateEscalator, DEFAULT_ESCALATOR_INPUT } from "../src/engineering/escalatorDesignEngine";
import { validateEscalatorWizard } from "../src/engineering/escalatorWizardValidation";
import { createEngineeringProject, deriveEngineeringProject, updateEngineeringParameters } from "../src/engineering/engineeringProjectModel";

describe("escalator design wizard", () => {
  it("accepts the default conceptual layout and returns finite derived values", () => {
    const result = validateEscalatorWizard(DEFAULT_ESCALATOR_INPUT);
    expect(result.errors).toEqual([]);
    expect(result.calculation.valid).toBe(true);
    expect(result.calculation.inclinedTrussLengthMm).toBeCloseTo(10000, 5);
    expect(result.calculation.estimatedStepCount).toBe(25);
    expect(result.calculation.stepFrequencyPerMinute).toBeCloseTo(75, 5);
  });

  it("assigns invalid geometry to the first step", () => {
    const result = validateEscalatorWizard({ ...DEFAULT_ESCALATOR_INPUT, riseMm: 0, inclinationDeg: 45, stepWidthMm: -1 });
    expect(result.stepErrors[0].length).toBeGreaterThanOrEqual(3);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it("assigns invalid movement and terminal-zone values to the second step", () => {
    const result = validateEscalatorWizard({
      ...DEFAULT_ESCALATOR_INPUT,
      speedMs: 0,
      stepPitchMm: 0,
      horizontalStepsTop: 1.5,
      pitDepthMm: -10,
    });
    expect(result.stepErrors[1].length).toBeGreaterThanOrEqual(4);
  });

  it("keeps short landing zones as a review warning rather than a compliance claim", () => {
    const result = validateEscalatorWizard({
      ...DEFAULT_ESCALATOR_INPUT,
      horizontalStepsTop: 1,
      horizontalStepsBottom: 1,
    });
    expect(result.errors).toEqual([]);
    expect(result.warnings.some((warning) => warning.includes("ناحیه تخت"))).toBe(true);
  });

  it("keeps calculations finite when a field is not a number", () => {
    const result = calculateEscalator({ ...DEFAULT_ESCALATOR_INPUT, riseMm: Number.NaN });
    expect(result.valid).toBe(false);
    expect(Number.isFinite(result.inclinedTrussLengthMm)).toBe(true);
    expect(Number.isFinite(result.overallEnvelopeLengthMm)).toBe(true);
  });

  it("updates the central project model and derives views from the changed parameters", () => {
    const project = createEngineeringProject("escalator");
    const before = deriveEngineeringProject(project);
    const changed = updateEngineeringParameters(project, { riseMm: 6200 });
    const after = deriveEngineeringProject(changed);
    expect(after.calculation).not.toEqual(before.calculation);
    expect(after.parts.find((part) => part.id === "truss-main")?.height).toBe(6200);
    expect(after.drawings.elevation).not.toBe(before.drawings.elevation);
    expect(changed.revision).toBe(project.revision + 1);
  });
});
