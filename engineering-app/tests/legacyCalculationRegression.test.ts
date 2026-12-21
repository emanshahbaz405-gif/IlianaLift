/* global describe, expect, it */
import { buildDefaultSpecs, type Specs } from "../src/lib/elevatorCatalog";
import { computeEngineeringReport, getEstimate } from "../src/lib/elevatorCalculations";

describe("legacy design calculation safeguards", () => {
  it("derives passenger and home rated load from persons × 75 kg", () => {
    const specs = { ...buildDefaultSpecs("passenger"), persons: 8, loadKg: 630 };
    const report = computeEngineeringReport("passenger", specs, "fa");
    expect(report.assumptions.some(item => item.includes("8 نفر × ۷۵ کیلوگرم") || item.includes("8 persons × 75 kg/person"))).toBe(true);
    expect(getEstimate(report.estimates, "counterweightMass")).toBe(Number(specs.carMassKg) + 600 * Number(specs.balanceRatio));
  });

  it("keeps freight capacity as an explicit kilogram value", () => {
    const specs = { ...buildDefaultSpecs("freight"), loadKg: 2750 };
    const report = computeEngineeringReport("freight", specs, "en");
    expect(getEstimate(report.estimates, "counterweightMass")).toBe(Number(specs.carMassKg) + 2750 * Number(specs.balanceRatio));
  });

  it("does not invent rope count or MBL from a generic assumed rope", () => {
    const report = computeEngineeringReport("passenger", buildDefaultSpecs("passenger"), "en");
    expect(report.estimates.map(item => String(item.id))).not.toContain("suggestedRopes");
    expect(report.estimates.some(item => item.id === "ropeSafetyFactor")).toBe(false);
    expect(report.assumptions.some(item => item.includes("manufacturer minimum breaking load"))).toBe(true);
  });

  it("reports an MBL ratio only when rope count and manufacturer MBL are explicitly supplied", () => {
    const specs = { ...buildDefaultSpecs("passenger"), ropeCount: 6, ropeMinBreakingLoadKN: 55, suspensionRatio: 2 } as Specs & Record<string, number>;
    const report = computeEngineeringReport("passenger", specs, "en");
    expect(report.estimates.some(item => item.id === "ropeSafetyFactor")).toBe(true);
    expect(report.estimates.map(item => String(item.id))).not.toContain("suggestedRopes");
  });
});
