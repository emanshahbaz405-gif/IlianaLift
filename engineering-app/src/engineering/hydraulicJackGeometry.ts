import type { LiftDesignInput } from "./liftDesignEngine";
import { MANUFACTURER_REFERENCE_CATALOG } from "./manufacturerReferenceCatalog";

export type HydraulicVec3 = { x: number; y: number; z: number };
export type HydraulicJackFeature = {
  id: string;
  kind: "cylinder" | "ram" | "head" | "foot-plate" | "mounting-hole" | "center-hole";
  origin: HydraulicVec3;
  axis: "z";
  dimensions: Record<string, number>;
  evidence: "manufacturer-dimensioned-reconstruction";
};
export type HydraulicPortReference = {
  id: string;
  ownerPartId?: string;
  position: HydraulicVec3 | null;
  connector: string | null;
  status: "verified-manufacturer-detail" | "unresolved-manufacturer-detail";
  evidence: "manufacturer-datasheet" | "approved-project-drawing" | "unverified";
  sourceDocument?: string;
  sourceRevision?: string;
  drawingNumber?: string;
  pageNumber?: number;
  sourceUrl?: string;
  sourceConfigurationKey?: string;
};
export type HydraulicJackPort = HydraulicPortReference & {
  role: "pressure-inlet";
  reason: string;
};
export type HydraulicJackGeometry = {
  manufacturer: "Hydronic Lift";
  designation: "MINI 80x5";
  sourceDocument: "HL 10.01";
  sourceRevision: "Rev.08";
  sourceDate: "2023-03";
  geometryStatus: "drawing-reconstructed-partial";
  strokeMm: number;
  overallLengthMm: number;
  maxStaticPressureMPa: number;
  dampingStrokeMm: number;
  features: HydraulicJackFeature[];
  ports: HydraulicJackPort[];
  limitations: string[];
};
export type HydraulicPipeRoute = {
  id: string;
  service: "pressure" | "return" | "drain" | "pilot";
  fromPortId: string;
  toPortId: string;
  innerDiameterMm: number;
  outerDiameterMm: number;
  minimumBendRadiusMm: number;
  workingPressureBar: number;
  centerline: HydraulicVec3[];
  specificationEvidence: "manufacturer-datasheet" | "approved-project-drawing" | "unverified";
  hoseManufacturer?: string;
  hosePartNumber?: string;
  specificationReference?: string;
  specificationRevision?: string;
  specificationUrl?: string;
  ratedWorkingPressureBar?: number;
  /** Required flow calculated from the central hydraulic model for this circuit. */
  designFlowLMin?: number;
  /** Manufacturer-published allowable flow range for this exact hose part and revision. */
  ratedFlowMinLMin?: number;
  ratedFlowMaxLMin?: number;
  sourceConfigurationKey?: string;
  revision?: number;
};
export type HydraulicPipeRouteIssue = { severity: "error" | "warning"; routeId: string; message: string };

const positive = (v: number | undefined, fallback: number) => Number.isFinite(v) && (v ?? 0) > 0 ? v as number : fallback;

/** Stable key for the hydraulic hardware/layout inputs that determine port locations and hose applicability. */
export function hydraulicConfigurationKey(input: LiftDesignInput): string {
  return JSON.stringify({
    drive: input.drive,
    jackType: input.hydraulicJackType ?? null,
    construction: input.hydraulicCylinderConstruction ?? null,
    cylinderCatalogId: input.hydraulicCylinderCatalogId ?? null,
    cylinderCount: input.hydraulicCylinderCount ?? null,
    boreMm: input.hydraulicCylinderBoreMm ?? null,
    rodDiameterMm: input.hydraulicRodDiameterMm ?? null,
    strokeMm: input.hydraulicCylinderStrokeMm ?? null,
    ropingRatio: input.hydraulicRopingRatio ?? null,
    placement: input.hydraulicCylinderPlacement ?? null,
    pairAxis: input.hydraulicCylinderPairAxis ?? null,
    cylinderXmm: input.hydraulicCylinderXmm ?? null,
    cylinderYmm: input.hydraulicCylinderYmm ?? null,
    cylinderSpacingMm: input.hydraulicCylinderSpacingMm ?? null,
    powerUnitCatalogId: input.hydraulicPowerUnitCatalogId ?? null,
    valveCatalogId: input.hydraulicValveCatalogId ?? null,
    ruptureValveCatalogId: input.hydraulicRuptureValveCatalogId ?? null,
    powerUnitXmm: input.hydraulicPowerUnitXmm ?? null,
    powerUnitYmm: input.hydraulicPowerUnitYmm ?? null,
    pipeInnerDiameterMm: input.hydraulicPipeInnerDiameterMm ?? null,
    maximumPressureBar: input.hydraulicMaxPressureBar ?? null,
    pumpEfficiency: input.hydraulicPumpEfficiency ?? null,
    motorRpm: input.hydraulicMotorRpm ?? null,
    ratedPersons: input.ratedPersons ?? null,
    ratedLoadKg: input.ratedLoadKg ?? null,
    carMassKg: input.carMassKg ?? null,
    speedMs: input.speedMs ?? null,
    shaftWidthMm: input.shaftWidthMm,
    shaftDepthMm: input.shaftDepthMm,
    pitMm: input.pitMm,
    travelMm: input.travelMm,
  });
}

/** Reconstructs the selected Hydronic jack from the shared manufacturer catalog; no dimensions are duplicated here. */
export function buildHydronicMini80x5Geometry(input: LiftDesignInput): HydraulicJackGeometry | null {
  if (input.drive !== "hydraulic" || input.hydraulicCylinderCatalogId !== "hydronic-mini-jack-80x5") return null;
  const catalog = MANUFACTURER_REFERENCE_CATALOG.find(item => item.id === input.hydraulicCylinderCatalogId);
  const number = (label: string): number => {
    const value = catalog?.values.find(item => item.label === label)?.value;
    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : Number.NaN;
  };
  const text = (label: string) => {
    const value = catalog?.values.find(item => item.label === label)?.value;
    return typeof value === "string" ? value : undefined;
  };
  const ramDiameter = number("Ram diameter"), ramWall = number("Ram wall thickness"), ramArea = number("Ram effective area");
  const cylinderDiameter = number("Cylinder outer diameter"), cylinderWall = number("Cylinder wall thickness");
  const plateLength = number("Cylinder dimension A"), plateWidth = number("Cylinder dimension B");
  const holeSpacingX = number("Cylinder dimension C"), holeSpacingY = number("Cylinder dimension E");
  const overallLengthAllowance = number("Overall length allowance"), maxStaticPressureMPa = number("Maximum static pressure");
  const dampingStrokeMm = number("Damping stroke"), plateThickness = number("Foot plate thickness");
  const mountingHoleDiameter = number("Mounting hole diameter"), centerHoleDiameter = number("Center hole diameter");
  const headHeight = number("Head height"), headOuterDiameter = number("Head outer diameter"), thread = text("Ram top thread");
  const required = [ramDiameter, ramWall, ramArea, cylinderDiameter, cylinderWall, plateLength, plateWidth, holeSpacingX, holeSpacingY, overallLengthAllowance, maxStaticPressureMPa, dampingStrokeMm, plateThickness, mountingHoleDiameter, centerHoleDiameter, headHeight, headOuterDiameter];
  if (!catalog || required.some(value => !Number.isFinite(value)) || !thread) return null;
  const stroke = positive(input.hydraulicCylinderStrokeMm, input.hydraulicJackType === "telescopic" ? 0 : input.travelMm / (input.hydraulicRopingRatio ?? 1));
  if (stroke <= 0) return null;
  const x = input.hydraulicCylinderXmm ?? input.shaftWidthMm / 2;
  const y = input.hydraulicCylinderYmm ?? input.shaftDepthMm / 2;
  const z = -input.pitMm;
  const threadNominalMm = Number(thread.match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
  const features: HydraulicJackFeature[] = [
    { id: "mini80x5-cylinder-shell", kind: "cylinder", origin: { x, y, z }, axis: "z", dimensions: { outerDiameterMm: cylinderDiameter, wallThicknessMm: cylinderWall, strokeMm: stroke, drawingOverallLengthMm: stroke + overallLengthAllowance }, evidence: "manufacturer-dimensioned-reconstruction" },
    { id: "mini80x5-ram", kind: "ram", origin: { x, y, z: z + stroke }, axis: "z", dimensions: { diameterMm: ramDiameter, wallThicknessMm: ramWall, effectiveAreaMm2: ramArea, threadNominalMm, threadDesignation: threadNominalMm }, evidence: "manufacturer-dimensioned-reconstruction" },
    { id: "mini80x5-head", kind: "head", origin: { x, y, z: z + stroke - headHeight }, axis: "z", dimensions: { outerDiameterMm: headOuterDiameter, heightMm: headHeight, ramDiameterMm: ramDiameter }, evidence: "manufacturer-dimensioned-reconstruction" },
    { id: "mini80x5-foot-plate", kind: "foot-plate", origin: { x, y, z: z - plateThickness }, axis: "z", dimensions: { lengthMm: plateLength, widthMm: plateWidth, thicknessMm: plateThickness, holeSpacingXmm: holeSpacingX, holeSpacingYmm: holeSpacingY, mountingHoleDiameterMm: mountingHoleDiameter, centerHoleDiameterMm: centerHoleDiameter }, evidence: "manufacturer-dimensioned-reconstruction" },
    ...[[-holeSpacingX/2,-holeSpacingY/2],[holeSpacingX/2,-holeSpacingY/2],[-holeSpacingX/2,holeSpacingY/2],[holeSpacingX/2,holeSpacingY/2]].map(([dx,dy],i)=>({ id:`mini80x5-foot-hole-${i+1}`, kind:"mounting-hole" as const, origin:{x:x+dx,y:y+dy,z:z-plateThickness}, axis:"z" as const, dimensions:{diameterMm:mountingHoleDiameter}, evidence:"manufacturer-dimensioned-reconstruction" as const })),
    { id: "mini80x5-foot-center-hole", kind: "center-hole", origin: { x, y, z: z - plateThickness }, axis: "z", dimensions: { diameterMm: centerHoleDiameter }, evidence: "manufacturer-dimensioned-reconstruction" },
  ];
  return {
    manufacturer: "Hydronic Lift", designation: "MINI 80x5", sourceDocument: "HL 10.01", sourceRevision: "Rev.08", sourceDate: "2023-03",
    geometryStatus: "drawing-reconstructed-partial", strokeMm: stroke, overallLengthMm: stroke + overallLengthAllowance,
    maxStaticPressureMPa, dampingStrokeMm, features,
    ports: [{ id: "mini80x5-pressure-inlet", role: "pressure-inlet", ownerPartId: "hydraulic-mini80x5-cylinder-shell", position: null, connector: null, status: "unresolved-manufacturer-detail", evidence: "unverified", sourceConfigurationKey: hydraulicConfigurationKey(input), reason: "جدول سازنده برای مدل 80x5 مقدار d3 اتصال را خالی گذاشته و مختصات/رزوه پورت در نقشه به‌صورت قابل‌استفاده برای CAD تعیین نشده است؛ اتصال لوله تا دریافت نقشه تکمیلی یا تأیید کتبی سازنده قفل است." }],
    limitations: ["هندسه از نقشه اندازه‌گذاری‌شده بازسازی شده و فایل native STEP/IGES نیست.", "ابعاد اتصال پایین و پورت مدل 80x5 نامشخص است؛ d3 مدل‌های 80x7.5 و 80x12 به این مدل تعمیم داده نشده‌اند.", "آب‌بندها، جزئیات داخلی، تلرانس‌ها و توپولوژی B-rep بازسازی نشده‌اند.", "قطعه برای ساخت یا تأیید انطباق قابل استفاده نیست."],
  };
}

/** A route requires resolved port coordinates/connectors and source-backed hose specifications. */
export function validateHydraulicPipeRoute(route: HydraulicPipeRoute, ports: ReadonlyMap<string, HydraulicPortReference>): HydraulicPipeRouteIssue[] {
  const issues: HydraulicPipeRouteIssue[] = [];
  const from = ports.get(route.fromPortId), to = ports.get(route.toPortId);
  if (!from || !to) {
    issues.push({ severity: "error", routeId: route.id, message: "مبدأ یا مقصد مسیر به پورت مستند و شناخته‌شده متصل نیست." });
  } else {
    for (const port of [from, to]) {
      if (port.status !== "verified-manufacturer-detail" || !port.position || !port.connector || !port.ownerPartId || port.evidence === "unverified") {
        issues.push({ severity: "error", routeId: route.id, message: "پورت هیدرولیک تا ثبت قطعهٔ مالک، مختصات و مشخصات اتصال تأییدشده از سازنده یا نقشه مصوب قابل استفاده نیست." });
      }
      if (!port.sourceDocument?.trim() || !port.sourceRevision?.trim()) {
        issues.push({ severity: "error", routeId: route.id, message: "پورت تأییدشده باید شماره/نام سند مرجع و بازنگری دقیق نقشه یا دیتاشیت را داشته باشد." });
      }
    }
    if (from.position && to.position && route.centerline.length >= 2) {
      const first = route.centerline[0], last = route.centerline[route.centerline.length - 1];
      const distance = (a: HydraulicVec3, b: HydraulicVec3) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
      if (distance(first, from.position) > 1 || distance(last, to.position) > 1) issues.push({ severity: "error", routeId: route.id, message: "ابتدا و انتهای خط مرکزی لوله باید حداکثر با خطای ۱ میلی‌متر به مختصات پورت‌ها منطبق باشند." });
    }
  }
  if (!route.sourceConfigurationKey) issues.push({ severity: "error", routeId: route.id, message: "مسیر شیلنگ به پیکربندی فعلی جک و پاور یونیت متصل نشده است؛ مسیر قدیمی قابل تأیید نیست." });
  for (const port of [from, to]) {
    if (port && (!route.sourceConfigurationKey || port.sourceConfigurationKey !== route.sourceConfigurationKey)) {
      issues.push({ severity: "error", routeId: route.id, message: "پورت مبدأ یا مقصد متعلق به پیکربندی فعلی هیدرولیک نیست؛ مختصات و اتصال باید دوباره تأیید شوند." });
      break;
    }
  }
  if (route.specificationEvidence === "unverified") issues.push({ severity: "error", routeId: route.id, message: "مشخصات شلنگ و فشار کاری باید به دیتاشیت سازنده یا نقشه مصوب مستند باشند." });
  if (route.specificationEvidence !== "unverified" &&
      (!route.hoseManufacturer?.trim() || !route.hosePartNumber?.trim() || !route.specificationReference?.trim() || !route.specificationRevision?.trim())) {
    issues.push({ severity: "error", routeId: route.id, message: "تأیید مسیر به نام سازنده، شماره قطعه شلنگ، مرجع دیتاشیت/نقشه و شماره بازنگری نیاز دارد." });
  }
  if (![route.innerDiameterMm, route.outerDiameterMm, route.minimumBendRadiusMm, route.workingPressureBar, route.ratedWorkingPressureBar].every(v => typeof v === "number" && Number.isFinite(v) && v > 0)) {
    issues.push({ severity: "error", routeId: route.id, message: "قطر داخلی/خارجی، شعاع خم، فشار کاری و فشار کاری نامی شلنگ باید از دیتاشیت معتبر باشند." });
  }
  if (Number.isFinite(route.ratedWorkingPressureBar) && route.ratedWorkingPressureBar! > 0 && route.workingPressureBar > route.ratedWorkingPressureBar!) {
    issues.push({ severity: "error", routeId: route.id, message: "فشار کاری محاسبه‌شده از فشار کاری نامی شلنگ انتخاب‌شده بیشتر است." });
  }
  if (route.outerDiameterMm <= route.innerDiameterMm) issues.push({ severity: "error", routeId: route.id, message: "قطر خارجی باید از قطر داخلی بزرگ‌تر باشد." });
  if (![route.designFlowLMin, route.ratedFlowMinLMin, route.ratedFlowMaxLMin].every(v => typeof v === "number" && Number.isFinite(v) && v > 0)) {
    issues.push({ severity: "error", routeId: route.id, message: "دبی طراحی مدار و بازه دبی مجاز شیلنگ باید با مرجع سازنده برای همین شماره قطعه و بازنگری ثبت شوند." });
  } else {
    if (route.ratedFlowMinLMin! > route.ratedFlowMaxLMin!) issues.push({ severity: "error", routeId: route.id, message: "حداقل دبی مجاز شیلنگ از حداکثر دبی مجاز آن بیشتر است." });
    if (route.designFlowLMin! < route.ratedFlowMinLMin! || route.designFlowLMin! > route.ratedFlowMaxLMin!) issues.push({ severity: "error", routeId: route.id, message: "دبی طراحی مدار خارج از بازه دبی مجاز اعلام‌شده برای شیلنگ است." });
  }
  if (route.centerline.length < 2 || route.centerline.some(p => ![p.x,p.y,p.z].every(Number.isFinite))) issues.push({ severity: "error", routeId: route.id, message: "مسیر باید حداقل دو نقطه سه‌بعدی معتبر داشته باشد." });
  if (route.centerline.length >= 3 && Number.isFinite(route.minimumBendRadiusMm) && route.minimumBendRadiusMm > 0) {
    const distance = (a: HydraulicVec3, b: HydraulicVec3) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    const crossMagnitude = (a: HydraulicVec3, b: HydraulicVec3) => Math.hypot(
      a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x,
    );
    for (let index = 1; index < route.centerline.length - 1; index++) {
      const a = route.centerline[index - 1], b = route.centerline[index], c = route.centerline[index + 1];
      const ab = distance(a,b), bc = distance(b,c), ac = distance(a,c);
      const twiceTriangleArea = crossMagnitude(
        { x: b.x-a.x, y: b.y-a.y, z: b.z-a.z },
        { x: c.x-a.x, y: c.y-a.y, z: c.z-a.z },
      );
      if (twiceTriangleArea <= 1e-8) continue; // Collinear samples represent a straight section.
      const sampledRadius = (ab * bc * ac) / (2 * twiceTriangleArea);
      if (Number.isFinite(sampledRadius) && sampledRadius + 1e-6 < route.minimumBendRadiusMm) {
        issues.push({
          severity: "error", routeId: route.id,
          message: `شعاع خم نمونه‌برداری‌شدهٔ مسیر در نقطهٔ ${index} برابر ${sampledRadius.toFixed(2)} mm است و از حداقل مجاز سازنده (${route.minimumBendRadiusMm} mm) کمتر است.`,
        });
      }
    }
  }
  return issues;
}
