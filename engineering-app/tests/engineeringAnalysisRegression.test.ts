/* global describe, expect, it */
import {
  createEngineeringProject,
  updateEngineeringAnalysisEvidence,
  updateEngineeringAnalysisInputs,
  updateEngineeringParameters,
  updateLegacyDesignProfile,
  type EngineeringInputEvidence,
} from "../src/engineering/engineeringProjectModel";
import { buildDefaultSpecs } from "../src/engineering/elevatorCatalog";
import { calculateAdvancedEngineering } from "../src/engineering/engineeringAnalysis";

const value = (result: ReturnType<typeof calculateAdvancedEngineering>, label: string) =>
  result.metrics.find(item => item.label === label)?.value;

const verifiedEvidence = (verifiedValue: number): EngineeringInputEvidence => ({
  status: "verified",
  sourceUrl: "https://manufacturer.example/technical-data.pdf",
  documentTitle: "Technical Data Sheet",
  documentRevision: "Rev 2",
  documentDate: "2026-10-01",
  reviewedBy: "Engineering reviewer",
  reviewedAt: "2026-12-21T12:00:00.000Z",
  verifiedValue,
});

describe("advanced engineering calculation regression", () => {
  it("uses 75 kg per person and the worst full-load or empty-car traction imbalance", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, { ratedPersons: 8, balanceFactor: 0.6, carMassKg: 900, speedMs: 1 });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "بار نامی")).toBe(600);
    expect(value(result, "عدم‌تعادل بدترین حالت")).toBe(360);
    expect(result.metrics.some(item => item.label === "نسبت MBL به بار استاتیک طناب")).toBe(true);
    expect(result.warnings.some(warning => warning.includes("معیار پذیرش استاندارد نیست"))).toBe(false);
  });

  it("uses explicit freight kg capacity and does not report passenger traffic capacity for freight lifts", () => {
    let project = createEngineeringProject("elevator");
    project = updateLegacyDesignProfile(project, "freight", { ...buildDefaultSpecs("freight"), loadKg: 2750 });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "بار نامی")).toBe(2750);
    expect(result.metrics.some(item => item.label === "ظرفیت جابه‌جایی پنج‌دقیقه‌ای")).toBe(false);
    expect(result.evidenceSummary.unverified).toBeGreaterThan(0);
  });

  it("calculates hydraulic cylinder force, pressure, flow and pump power without traction rope metrics", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, { system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 900, travelMm: 18000, speedMs: 1 });
    project = updateEngineeringAnalysisInputs(project, {
      hydraulicCylinderCount: 2,
      hydraulicCylinderBoreMm: 100,
      hydraulicRopingRatio: 2,
      hydraulicPumpEfficiency: 0.85,
      hydraulicMaxPressureBar: 160,
      motorRpm: 1500,
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "بار نامی")).toBe(300);
    expect(value(result, "نیروی هر سیلندر")).toBeCloseTo(2.942, 2);
    expect(value(result, "فشار کاری نظری")).toBeCloseTo(3.746, 2);
    expect(value(result, "دبی موردنیاز پمپ")).toBeCloseTo(1884.96, 1);
    expect(value(result, "کورس نظری سیلندر")).toBe(36000);
    expect(value(result, "توان هیدرولیکی ورودی موتور")).toBeCloseTo(13.85, 1);
    expect(result.metrics.some(item => item.label.includes("طناب") || item.label.includes("فلکه") || item.label.includes("کشش ساده‌شده"))).toBe(false);
  });

  it("tracks verified input evidence against the exact numeric value and marks changed inputs stale", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringAnalysisEvidence(project, "ropeCount", verifiedEvidence(6));
    const verified = calculateAdvancedEngineering(project);
    expect(verified.evidenceSummary.verified).toBe(1);
    project = updateEngineeringAnalysisInputs(project, { ropeCount: 8 });
    const changed = calculateAdvancedEngineering(project);
    expect(changed.evidenceSummary.stale).toBe(1);
    expect(changed.warnings.some(warning => warning.includes("منسوخ"))).toBe(true);
  });

  it("rejects out-of-range escalator occupancy rather than silently clamping it", () => {
    let project = createEngineeringProject("escalator");
    project = updateEngineeringAnalysisInputs(project, { stepOccupancyFactor: 1.2 });
    const result = calculateAdvancedEngineering(project);
    expect(result.warnings.some(warning => warning.includes("stepOccupancyFactor") && warning.includes("پیش‌فرض"))).toBe(true);
    expect(value(result, "ظرفیت عبور با ضریب اشغال")).toBeGreaterThan(0);
  });
});
