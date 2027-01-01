/* global describe, expect, it */
import {
  createEngineeringProject,
  deriveEngineeringProject,
  updateEngineeringAnalysisEvidence,
  updateEngineeringAnalysisInputs,
  updateEngineeringParameters,
  updateLegacyDesignProfile,
  type EngineeringInputEvidence,
} from "../src/engineering/engineeringProjectModel";
import { buildDefaultSpecs } from "../src/engineering/elevatorCatalog";
import { calculateAdvancedEngineering, exportEngineeringAnalysisHtml, getEngineeringSafetyChecklist } from "../src/engineering/engineeringAnalysis";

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
    project = updateEngineeringParameters(project, { ratedPersons: 8, balanceFactor: 0.6, carMassKg: 900, speedMs: 1, tractionRopeCount: 6, tractionRopeDiameterMm: 10, tractionRopeLinearMassKgPerM: 0.5, tractionRopeMinimumBreakingLoadKN: 40, tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 6, tractionSuspensionRatio: 1, tractionGrooveFrictionCoefficient: 0.1, tractionWrapAngleDeg: 180, tractionRopeDynamicFactor: 1.5, tractionRopeTerminationEfficiency: 0.9, tractionMachineRatedRpm: 1500, tractionMachineRatedPowerKw: 5, tractionMachineRatedTorqueNm: 30 });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "بار نامی")).toBe(600);
    expect(value(result, "عدم‌تعادل بدترین حالت")).toBe(360);
    expect(value(result, "بار طراحی هر طناب پس از ضریب افزوده")).toBeGreaterThan(0);
    expect(value(result, "گشتاور پایدار فلکه")).toBeGreaterThan(0);
    expect(value(result, "گشتاور قله فلکه با شتاب")).toBeGreaterThan(value(result, "گشتاور پایدار فلکه") ?? 0);
    expect(value(result, "گشتاور موتور در RPM نامی مرکزی")).toBeGreaterThan(0);
    expect(result.metrics.some(item => item.label === "نسبت MBL تعدیل‌شده به بار طراحی")).toBe(true);
    expect(result.warnings.some(warning => warning.includes("معیار پذیرش استاندارد نیست"))).toBe(true);
  });

  it("does not invent rope calculations when central manufacturer-backed inputs are missing", () => {
    const result = calculateAdvancedEngineering(createEngineeringProject("elevator"));
    expect(result.metrics.some(item => item.label.includes("طناب") || item.label.includes("فلکه") || item.label.includes("کشش ساده‌شده"))).toBe(false);
    expect(result.warnings.some(warning => warning.includes("tractionRopeCount") && warning.includes("انتخاب نشده"))).toBe(true);
  });

  it("independently compares 1:1 and 2:1 traction suspension calculations", () => {
    const common = {
      tractionRopeCount: 6, tractionRopeDiameterMm: 10, tractionRopeLinearMassKgPerM: 0.5,
      tractionRopeMinimumBreakingLoadKN: 40, tractionSheaveDiameterMm: 400, tractionSheaveGrooveCount: 6,
      tractionGrooveFrictionCoefficient: 0.1, tractionWrapAngleDeg: 180,
      tractionRopeDynamicFactor: 1.5, tractionRopeTerminationEfficiency: 0.9,
      tractionMachineRatedRpm: 1500,
    };
    const oneToOneProject = updateEngineeringParameters(createEngineeringProject("elevator"), {
      ...common, tractionSuspensionRatio: 1,
    });
    const twoToOneProject = updateEngineeringParameters(createEngineeringProject("elevator"), {
      ...common, tractionSuspensionRatio: 2,
    });
    const oneToOne = calculateAdvancedEngineering(oneToOneProject);
    const twoToOne = calculateAdvancedEngineering(twoToOneProject);

    // Independent hand-check: rope mass = linear mass × travel × reeving ratio × rope count.
    expect(value(oneToOne, "جرم طناب تخمینی")).toBeCloseTo(54, 6);
    expect(value(twoToOne, "جرم طناب تخمینی")).toBeCloseTo(108, 6);

    // Rope self-weight changes with reeving ratio, so per-rope tension is checked from each full expression.
    expect(value(oneToOne, "بار طراحی هر طناب پس از ضریب افزوده")).toBeCloseTo(4.2884886375, 8);
    expect(value(twoToOne, "بار طراحی هر طناب پس از ضریب افزوده")).toBeCloseTo(2.1827417625, 8);
    // Rope self-weight is also doubled by the 2:1 path, so the exact load is not a simple half.

    // At equal car speed and sheave diameter, 2:1 doubles sheave speed and halves torque.
    expect(value(oneToOne, "گشتاور قله فلکه با شتاب")).toBeGreaterThan(647.2389);
    expect(value(twoToOne, "گشتاور قله فلکه با شتاب")).toBeGreaterThan(323.61945);
    expect(value(twoToOne, "گشتاور قله فلکه با شتاب")).toBeGreaterThan(0);
    expect(value(twoToOne, "گشتاور قله فلکه با شتاب")).toBeLessThan(value(oneToOne, "گشتاور قله فلکه با شتاب") ?? 0);
    expect(oneToOne.evidenceSummary.unverifiedKeys).toContain("model.tractionRopeDiameterMm");
    expect(twoToOne.evidenceSummary.unverifiedKeys).toContain("model.tractionSheaveGrooveCount");
  });

  it("keeps the calculation report and derived CAD model on the same traction result and project revision", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      ratedPersons: 8, carMassKg: 900, balanceFactor: 0.45, travelMm: 18000, speedMs: 1,
      tractionRopeCount: 6, tractionRopeDiameterMm: 10, tractionSheaveGrooveCount: 6,
      tractionRopeLinearMassKgPerM: 0.5, tractionRopeMinimumBreakingLoadKN: 40,
      tractionSheaveDiameterMm: 400, tractionSuspensionRatio: 2,
      tractionRopeDynamicFactor: 1.5, tractionRopeTerminationEfficiency: 0.9,
    });
    const derived = deriveEngineeringProject(project);
    const report = calculateAdvancedEngineering(project);
    expect(derived.sourceRevision).toBe(project.revision);
    if (!("tractionCalculation" in derived.calculation)) throw new Error("Elevator calculation was not returned.");
    expect(derived.calculation.tractionCalculation?.dynamicTensionPerRopeKN).toBeCloseTo(
      value(report, "بار طراحی هر طناب پس از ضریب افزوده") ?? 0, 8,
    );
    expect(derived.calculation.tractionCalculation?.peakSheaveTorqueNm).toBeCloseTo(
      value(report, "گشتاور قله فلکه با شتاب") ?? 0, 8,
    );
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
    project = updateEngineeringParameters(project, {
      hydraulicJackType: "roped", hydraulicCylinderConstruction: "piston", hydraulicCylinderCount: 2, hydraulicCylinderBoreMm: 100,
      hydraulicRopingRatio: 2, hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160,
      hydraulicMotorRpm: 1500, hydraulicCylinderStrokeMm: 9000, hydraulicCylinderPlacement: "side",
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "بار نامی")).toBe(300);
    expect(value(result, "نیروی هر سیلندر")).toBeCloseTo(11.768, 2);
    expect(value(result, "فشار کاری نظری")).toBeCloseTo(14.98, 2);
    expect(value(result, "دبی موردنیاز پمپ")).toBeCloseTo(471.24, 1);
    expect(value(result, "کورس سیلندر")).toBe(9000);
    expect(value(result, "توان هیدرولیکی ورودی موتور")).toBeCloseTo(13.85, 1);
    expect(result.metrics.some(item => item.label.includes("طناب") || item.label.includes("فلکه") || item.label.includes("کشش ساده‌شده"))).toBe(false);
  });

  it("calculates hydraulic pressure and flow and compares demand with a provisional Blain PU60 reference range", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 900, travelMm: 18000, speedMs: 1,
      hydraulicJackType: "roped", hydraulicCylinderConstruction: "piston", hydraulicCylinderCount: 2, hydraulicCylinderBoreMm: 100,
      hydraulicRodDiameterMm: 60, hydraulicCylinderStrokeMm: 9000, hydraulicRopingRatio: 2,
      hydraulicCylinderPlacement: "twin-side", hydraulicCylinderXmm: 900, hydraulicCylinderYmm: 950,
      hydraulicCylinderSpacingMm: 1500, hydraulicCylinderUnsupportedLengthMm: 3000,
      hydraulicCylinderEndConditionFactor: 1, hydraulicCylinderElasticModulusMPa: 210000,
      hydraulicCylinderYieldStrengthMPa: 250, hydraulicPumpEfficiency: 0.85,
      hydraulicMaxPressureBar: 160, hydraulicMotorRpm: 1500,
      hydraulicPowerUnitCatalogId: "blain-pu60", hydraulicValveCatalogId: "blain-ev-3-4", hydraulicRuptureValveCatalogId: "blain-r10",
      hydraulicPowerUnitXmm: 2000, hydraulicPowerUnitYmm: 100, hydraulicPipeInnerDiameterMm: 25,
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "نیروی هر سیلندر")).toBeCloseTo(11.768, 2);
    expect(value(result, "فشار کاری نظری")).toBeCloseTo(14.98, 2);
    expect(value(result, "دبی موردنیاز پمپ")).toBeCloseTo(471.24, 1);
    expect(value(result, "کورس سیلندر")).toBe(9000);
    expect(value(result, "حد پایین بازه دبی پاوریونیت مرجع")).toBe(10);
    expect(value(result, "حد بالای بازه دبی پاوریونیت مرجع")).toBe(35);
    expect(value(result, "حد پایین بازه توان پاوریونیت مرجع")).toBe(1.5);
    expect(value(result, "حد بالای بازه توان پاوریونیت مرجع")).toBe(2.9);
    expect(result.warnings.some(warning => warning.includes("دبی نظری موردنیاز از سقف بازه منتشرشده"))).toBe(true);
    expect(result.warnings.some(warning => warning.includes("حد فشار مرکزی از بیشینه فشار منتشرشده شیر"))).toBe(true);
    expect(result.warnings.some(warning => warning.includes("ورودی قدیمی"))).toBe(false);
    expect(result.metrics.some(item => item.label.includes("طناب") || item.label.includes("فلکه") || item.label.includes("کشش ساده‌شده"))).toBe(false);
  });

  it("uses the documented MHY4 EV10 power-unit ranges and total oil capacity", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 900, travelMm: 18000, speedMs: 0.12,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1, hydraulicCylinderBoreMm: 100, hydraulicRodDiameterMm: 80,
      hydraulicRopingRatio: 1, hydraulicCylinderStrokeMm: 18000, hydraulicCylinderPlacement: "center",
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160, hydraulicMotorRpm: 1500,
      hydraulicPowerUnitCatalogId: "hydronic-mhy4-ev10-3-4",
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "حد پایین بازه دبی پاوریونیت مرجع")).toBe(8);
    expect(value(result, "حد بالای بازه دبی پاوریونیت مرجع")).toBe(35);
    expect(value(result, "حد پایین بازه توان پاوریونیت مرجع")).toBe(1.1);
    expect(value(result, "حد بالای بازه توان پاوریونیت مرجع")).toBe(3);
    expect(value(result, "حجم مخزن پاوریونیت کاتالوگ")).toBe(42);
    expect(value(result, "حد بالای بازه حجم روغن مخزن پاوریونیت مرجع")).toBe(38);
    expect(result.warnings.some(warning => warning.includes("پاکت بیرونی کاتالوگ"))).toBe(true);
  });

  it("compares Hydronic family power-unit demand against its published flow, motor, pressure and tank ranges", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 900, travelMm: 18000, speedMs: 1,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1,
      hydraulicRopingRatio: 1, hydraulicCylinderStrokeMm: 18000, hydraulicCylinderPlacement: "center",
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160, hydraulicMotorRpm: 1500,
      hydraulicPowerUnitCatalogId: "hydronic-home-power-units",
      hydraulicValveCatalogId: "blain-ev-3-4", hydraulicRuptureValveCatalogId: "blain-r10",
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "حد پایین بازه دبی پاوریونیت مرجع")).toBe(8);
    expect(value(result, "حد بالای بازه دبی پاوریونیت مرجع")).toBe(35);
    expect(value(result, "حد پایین بازه توان پاوریونیت مرجع")).toBe(0.7);
    expect(value(result, "حد بالای بازه توان پاوریونیت مرجع")).toBe(4.5);
    expect(value(result, "بیشینه فشار کاری پاوریونیت مرجع")).toBe(70);
    expect(value(result, "حد پایین بازه حجم روغن مخزن پاوریونیت مرجع")).toBe(20);
    expect(value(result, "حد بالای بازه حجم روغن مخزن پاوریونیت مرجع")).toBe(70);
    expect(result.warnings.some(warning => warning.includes("پاور یونیت فقط مرجع اطلاعاتی است"))).toBe(true);
    expect(result.warnings.some(warning => warning.includes("دبی نظری موردنیاز از سقف بازه منتشرشده"))).toBe(true);
  });

  it("resolves plunger effective area and body diameter from the selected Hydronic MINI jack catalog", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 900, travelMm: 18000, speedMs: 1,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1,
      hydraulicRopingRatio: 1, hydraulicCylinderStrokeMm: 18000, hydraulicCylinderPlacement: "center",
      hydraulicCylinderUnsupportedLengthMm: 3000, hydraulicCylinderEndConditionFactor: 1,
      hydraulicCylinderElasticModulusMPa: 210000, hydraulicCylinderYieldStrengthMPa: 250,
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160, hydraulicMotorRpm: 1500,
      hydraulicPowerUnitCatalogId: "blain-pu150", hydraulicValveCatalogId: "blain-ev-3-4",
      hydraulicRuptureValveCatalogId: "blain-r10",
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "قطر بدنه / بُر سیلندر")).toBe(100);
    expect(value(result, "قطر مؤثر محاسباتی")).toBe(80);
    expect(value(result, "مساحت مؤثر هر سیلندر")).toBeCloseTo(5027, 0);
    expect(result.warnings.some(warning => warning.includes("با مقدار کاتالوگ جک انتخاب‌شده یکسان نیست"))).toBe(false);
  });

  it("compares Hydronic MINI 80x5 pressure against its published maximum static pressure", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 5000, travelMm: 18000, speedMs: 1,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1,
      hydraulicRopingRatio: 1, hydraulicCylinderStrokeMm: 18000, hydraulicCylinderPlacement: "center",
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160, hydraulicMotorRpm: 1500,
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "حداکثر فشار استاتیک اعلام‌شده جک")).toBe(50);
    expect(result.warnings.some(warning => warning.includes("حداکثر فشار استاتیک اعلام‌شده در کاتالوگ جک"))).toBe(true);
  });

  it("tracks verified input evidence against the exact numeric value and marks changed inputs stale", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, { tractionRopeCount: 6 });
    project = updateEngineeringAnalysisEvidence(project, "model.tractionRopeCount", verifiedEvidence(6));
    const verified = calculateAdvancedEngineering(project);
    expect(verified.evidenceSummary.verified).toBe(1);
    project = updateEngineeringParameters(project, { tractionRopeCount: 8 });
    const changed = calculateAdvancedEngineering(project);
    expect(changed.evidenceSummary.stale).toBe(1);
    expect(changed.warnings.some(warning => warning.includes("منسوخ"))).toBe(true);
  });

  it("calculates a documented elevator guide-rail beam screening check", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringAnalysisInputs(project, { railSupportSpacingMm: 1500, railDesignLateralLoadN: 1000, railSectionModulusMm3: 10000, railSecondMomentMm4: 500000, railElasticModulusMPa: 210000, railYieldStrengthMPa: 250, railAllowableDeflectionMm: 3 });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "تنش خمشی غربالگری ریل راهنما")).toBeCloseTo(37.5, 6);
    expect(value(result, "خیز نظری ریل راهنما")).toBeGreaterThan(0);
    expect(result.warnings.some(warning => warning.includes("بررسی سازه‌ای ریل راهنما انجام نشد"))).toBe(false);
  });

  it("calculates Euler buckling screening for a hydraulic cylinder only with documented geometry and material inputs", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 900,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "piston", hydraulicCylinderCount: 2, hydraulicCylinderBoreMm: 100,
      hydraulicRopingRatio: 1, hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 160,
      hydraulicMotorRpm: 1500, hydraulicRodDiameterMm: 60, hydraulicCylinderUnsupportedLengthMm: 3000,
      hydraulicCylinderEndConditionFactor: 1, hydraulicCylinderElasticModulusMPa: 210000, hydraulicCylinderYieldStrengthMPa: 250,
    });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "بار بحرانی اویلر هر جک")).toBeGreaterThan(0);
    expect(value(result, "نسبت بار بحرانی به نیروی جک")).toBeGreaterThan(1);
    expect(result.warnings.some(warning => warning.includes("کمانش میله پیستون هیدرولیک محاسبه نشد"))).toBe(false);
  });

  it("uses Hydronic MINI 80x5 manufacturer A1 and J for hollow-ram buckling instead of a solid-rod assumption", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 8, carMassKg: 900,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1,
      hydraulicCylinderBoreMm: 100, hydraulicRodDiameterMm: 80,
      hydraulicRopingRatio: 1, hydraulicCylinderStrokeMm: 18000,
      hydraulicCylinderPlacement: "center", hydraulicPumpEfficiency: 0.85, hydraulicMotorRpm: 1500,
      hydraulicMaxPressureBar: 50, hydraulicCylinderUnsupportedLengthMm: 3000,
      hydraulicCylinderEndConditionFactor: 1, hydraulicCylinderElasticModulusMPa: 210000,
      hydraulicCylinderYieldStrengthMPa: 250,
    });
    const result = calculateAdvancedEngineering(project);
    const forceN = 1500 * 9.80665;
    const expectedCriticalLoadN = Math.PI ** 2 * 210000 * 832200 / (3000 ** 2);
    expect(value(result, "بار بحرانی اویلر هر جک")).toBeCloseTo(expectedCriticalLoadN / 1000, 2);
    expect(value(result, "تنش فشاری نظری هر جک")).toBeCloseTo(forceN / 955, 2);
    expect(value(result, "نسبت بار بحرانی به نیروی جک")).toBeCloseTo(expectedCriticalLoadN / forceN, 3);
    expect(result.assumptions.some(item => item.includes("خواص مقطع منتشرشده سازنده (A1 و J)"))).toBe(true);
  });

  it("blocks Hydronic catalog buckling properties when the entered ram diameter does not match the catalog", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 8, carMassKg: 900,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1,
      hydraulicCylinderBoreMm: 100, hydraulicRodDiameterMm: 75,
      hydraulicRopingRatio: 1, hydraulicCylinderStrokeMm: 18000,
      hydraulicCylinderPlacement: "center", hydraulicPumpEfficiency: 0.85, hydraulicMotorRpm: 1500,
      hydraulicMaxPressureBar: 50, hydraulicCylinderUnsupportedLengthMm: 3000,
      hydraulicCylinderEndConditionFactor: 1, hydraulicCylinderElasticModulusMPa: 210000,
      hydraulicCylinderYieldStrengthMPa: 250,
    });
    const result = calculateAdvancedEngineering(project);
    expect(result.metrics.some(item => item.label === "بار بحرانی اویلر هر جک")).toBe(false);
    expect(result.warnings.some(item => item.includes("قطر میله واردشده با قطر میله رکورد کاتالوگ"))).toBe(true);
  });

  it("calculates an escalator truss beam screening check from supplied section and load data", () => {
    let project = createEngineeringProject("escalator");
    project = updateEngineeringAnalysisInputs(project, { trussSupportSpanMm: 6000, trussDesignLoadN: 50000, trussSectionModulusMm3: 500000, trussSecondMomentMm4: 100000000, trussElasticModulusMPa: 210000, trussYieldStrengthMPa: 250, trussAllowableDeflectionMm: 10 });
    const result = calculateAdvancedEngineering(project);
    expect(value(result, "تنش خمشی غربالگری خرپای پله‌برقی")).toBeCloseTo(150, 6);
    expect(value(result, "خیز نظری خرپای پله‌برقی")).toBeGreaterThan(0);
    expect(result.warnings.some(warning => warning.includes("بررسی سازه‌ای خرپای پله‌برقی انجام نشد"))).toBe(false);
  });

  it("rejects Hydronic 691900G06 when calculated pump flow exceeds its documented 23 L/min ceiling", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, {
      system: "home", drive: "hydraulic", ratedPersons: 4, carMassKg: 900, travelMm: 18000, speedMs: 0.12,
      hydraulicJackType: "direct-acting", hydraulicCylinderConstruction: "plunger",
      hydraulicCylinderCatalogId: "hydronic-mini-jack-80x5", hydraulicCylinderCount: 1,
      hydraulicRopingRatio: 1, hydraulicCylinderStrokeMm: 18000, hydraulicCylinderPlacement: "center",
      hydraulicPumpEfficiency: 0.85, hydraulicMaxPressureBar: 50, hydraulicMotorRpm: 1500,
      hydraulicPowerUnitCatalogId: "hydronic-mhy4-ev10-3-4",
      hydraulicRuptureValveCatalogId: "hydronic-691900g06-jack-rupture-valve",
    });
    const highFlow = calculateAdvancedEngineering(project);
    expect(value(highFlow, "دبی موردنیاز پمپ")).toBeGreaterThan(23);
    expect(highFlow.warnings.some(warning => warning.includes("دبی نظری از بیشینه دبی منتشرشده شیر ترکیدگی"))).toBe(true);

    project = updateEngineeringParameters(project, { speedMs: 0.06 });
    const lowerFlow = calculateAdvancedEngineering(project);
    expect(value(lowerFlow, "دبی موردنیاز پمپ")).toBeLessThan(23);
    expect(lowerFlow.warnings.some(warning => warning.includes("دبی نظری از بیشینه دبی منتشرشده شیر ترکیدگی"))).toBe(false);
  });

  it("exports a printable calculation report with model revision, evidence status and limitations", () => {
    const project = updateEngineeringParameters(createEngineeringProject("elevator", "Report <fixture>"), { ratedPersons: 8 });
    const result = calculateAdvancedEngineering(project);
    const html = exportEngineeringAnalysisHtml(project, result);
    expect(html).toContain("Report &lt;fixture&gt;");
    expect(html).toContain("نسخه مدل مرکزی");
    expect(html).toContain("تعداد نفرات × ۷۵ کیلوگرم");
    expect(html).toContain("گواهی طراحی");
    expect(html).toContain("ورودی‌های تحلیل و وضعیت مدرک");
  });

  it("tracks equipment-specific safety evidence without claiming code compliance", () => {
    const traction = createEngineeringProject("elevator");
    const tractionChecklist = getEngineeringSafetyChecklist(traction);
    expect(tractionChecklist.some(item => item.key === "safety.traction")).toBe(true);
    expect(calculateAdvancedEngineering(traction).evidenceSummary.unverifiedKeys).toContain("safety.governor");
    const reviewed = updateEngineeringAnalysisEvidence(traction, "safety.governor", verifiedEvidence(1));
    expect(calculateAdvancedEngineering(reviewed).evidenceSummary.verified).toBe(1);

    const hydraulic = updateEngineeringParameters(traction, { drive: "hydraulic" });
    expect(getEngineeringSafetyChecklist(hydraulic).some(item => item.key === "safety.hydraulicRuptureValve")).toBe(true);
    expect(getEngineeringSafetyChecklist(hydraulic).some(item => item.key === "safety.traction")).toBe(false);
    expect(getEngineeringSafetyChecklist(createEngineeringProject("escalator")).some(item => item.key === "safety.escalatorEmergencyStop")).toBe(true);
  });

  it("does not accept evidence for a central traction parameter that failed range validation", () => {
    let project = createEngineeringProject("elevator");
    project = updateEngineeringParameters(project, { tractionRopeCount: 0 });
    project = updateEngineeringAnalysisEvidence(project, "model.tractionRopeCount", verifiedEvidence(0));
    const result = calculateAdvancedEngineering(project);
    expect(result.evidenceSummary.verified).toBe(0);
    expect(result.evidenceSummary.unverifiedKeys).toContain("model.tractionRopeCount");
    expect(result.warnings.some(warning => warning.includes("tractionRopeCount") && warning.includes("محدوده معتبر"))).toBe(true);
  });

  it("rejects out-of-range escalator occupancy rather than silently clamping it", () => {
    let project = createEngineeringProject("escalator");
    project = updateEngineeringAnalysisInputs(project, { stepOccupancyFactor: 1.2 });
    const result = calculateAdvancedEngineering(project);
    expect(result.warnings.some(warning => warning.includes("stepOccupancyFactor") && warning.includes("پیش‌فرض"))).toBe(true);
    expect(value(result, "ظرفیت عبور با ضریب اشغال")).toBeGreaterThan(0);
  });
});
