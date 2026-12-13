/* global describe, expect, it */
import {
  buildLiftCadModel,
  createLibraryPart,
  editCadPart,
  exportCadDxf,
  renderCadElevation,
  renderCadIsometric,
  renderCadPlan,
  LIFT_PART_LIBRARY,
  validateCadAssembly,
} from "../src/engineering/liftCadCore";

describe("lift CAD core regression cases migrated from Floot snapshot", () => {
  const input = {
    system: "passenger" as const,
    drive: "traction" as const,
    floors: 6,
    travelMm: 18000,
    ratedPersons: 8,
    carWidthMm: 1100,
    carDepthMm: 1400,
    shaftWidthMm: 1800,
    shaftDepthMm: 1900,
    doorWidthMm: 800,
    pitMm: 1400,
    overheadMm: 4200,
    speedMs: 1,
    carMassKg: 900,
    balanceFactor: 0.45,
    efficiency: 0.8,
  };

  it("builds one shared parametric assembly from input dimensions", () => {
    const model = buildLiftCadModel(input, 7);
    expect(model.revision).toBe(7);
    expect(model.parts.length).toBeGreaterThanOrEqual(7);
    expect(model.parts.find((part) => part.id === "car-main")?.x).toBe(350);
    expect(model.bounds.height).toBe(23600);
    expect(LIFT_PART_LIBRARY.length).toBe(6);
  });

  it("updates plan, elevation, isometric and DXF outputs from the same model", () => {
    const first = buildLiftCadModel(input);
    const changed = buildLiftCadModel({ ...input, shaftWidthMm: 2000, carWidthMm: 1200 });
    expect(renderCadPlan(first)).not.toBe(renderCadPlan(changed));
    expect(renderCadElevation(first)).toContain("18000 mm");
    expect(renderCadIsometric(first)).toContain("ISOMETRIC MODEL");
    expect(exportCadDxf(first)).toContain("SHAFT");
  });

  it("supports library instances, editable dimensions and assembly-envelope warnings", () => {
    const model = buildLiftCadModel(input);
    const added = createLibraryPart("guide-rail", model, 99);
    const withPart = { ...model, parts: [...model.parts, added] };
    expect(withPart.parts.some((part) => part.id === "guide-rail-99")).toBe(true);

    const moved = editCadPart(withPart, added.id, { x: 5000, width: 90 });
    expect(moved.parts.find((part) => part.id === added.id)?.width).toBe(90);
    expect(validateCadAssembly(moved).some((issue) => issue.partId === added.id && issue.severity === "warning")).toBe(true);
    expect(renderCadPlan(moved)).not.toBe(renderCadPlan(withPart));
  });
});
