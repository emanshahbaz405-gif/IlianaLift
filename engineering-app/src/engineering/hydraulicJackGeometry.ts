import type { LiftDesignInput } from "./liftDesignEngine";

export type HydraulicVec3 = { x: number; y: number; z: number };
export type HydraulicJackFeature = {
  id: string;
  kind: "cylinder" | "ram" | "head" | "foot-plate" | "mounting-hole" | "center-hole";
  origin: HydraulicVec3;
  axis: "z";
  dimensions: Record<string, number>;
  evidence: "manufacturer-dimensioned-reconstruction";
};
export type HydraulicJackPort = {
  id: string;
  role: "pressure-inlet";
  position: HydraulicVec3 | null;
  connector: string | null;
  status: "unresolved-manufacturer-detail";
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
  evidence: "explicit-project-routing-input";
};
export type HydraulicPipeRouteIssue = { severity: "error" | "warning"; routeId: string; message: string };

const positive = (v: number | undefined, fallback: number) => Number.isFinite(v) && (v ?? 0) > 0 ? v as number : fallback;

/** Reconstructs only dimensions explicitly published in Hydronic HL 10.01 Rev.08. */
export function buildHydronicMini80x5Geometry(input: LiftDesignInput): HydraulicJackGeometry | null {
  if (input.drive !== "hydraulic" || input.hydraulicCylinderCatalogId !== "hydronic-mini-jack-80x5") return null;
  const stroke = positive(input.hydraulicCylinderStrokeMm, input.hydraulicJackType === "telescopic" ? 0 : input.travelMm / (input.hydraulicRopingRatio ?? 1));
  if (stroke <= 0) return null;
  const x = input.hydraulicCylinderXmm ?? input.shaftWidthMm / 2;
  const y = input.hydraulicCylinderYmm ?? input.shaftDepthMm / 2;
  const z = -input.pitMm;
  const features: HydraulicJackFeature[] = [
    { id: "mini80x5-cylinder-shell", kind: "cylinder", origin: { x, y, z }, axis: "z", dimensions: { outerDiameterMm: 100, wallThicknessMm: 5, strokeMm: stroke, drawingOverallLengthMm: stroke + 235 }, evidence: "manufacturer-dimensioned-reconstruction" },
    { id: "mini80x5-ram", kind: "ram", origin: { x, y, z: z + stroke }, axis: "z", dimensions: { diameterMm: 80, wallThicknessMm: 5, effectiveAreaMm2: 5027, threadNominalMm: 30, threadDesignation: 30 }, evidence: "manufacturer-dimensioned-reconstruction" },
    { id: "mini80x5-head", kind: "head", origin: { x, y, z: z + stroke - 147 }, axis: "z", dimensions: { outerDiameterMm: 110, heightMm: 147, ramDiameterMm: 80 }, evidence: "manufacturer-dimensioned-reconstruction" },
    { id: "mini80x5-foot-plate", kind: "foot-plate", origin: { x, y, z: z - 20 }, axis: "z", dimensions: { lengthMm: 300, widthMm: 160, thicknessMm: 20, holeSpacingXmm: 250, holeSpacingYmm: 110, mountingHoleDiameterMm: 22, centerHoleDiameterMm: 25 }, evidence: "manufacturer-dimensioned-reconstruction" },
    ...[[-125,-55],[125,-55],[-125,55],[125,55]].map(([dx,dy],i)=>({ id:`mini80x5-foot-hole-${i+1}`, kind:"mounting-hole" as const, origin:{x:x+dx,y:y+dy,z:z-20}, axis:"z" as const, dimensions:{diameterMm:22}, evidence:"manufacturer-dimensioned-reconstruction" as const })),
    { id: "mini80x5-foot-center-hole", kind: "center-hole", origin: { x, y, z: z - 20 }, axis: "z", dimensions: { diameterMm: 25 }, evidence: "manufacturer-dimensioned-reconstruction" },
  ];
  return {
    manufacturer: "Hydronic Lift", designation: "MINI 80x5", sourceDocument: "HL 10.01", sourceRevision: "Rev.08", sourceDate: "2023-03",
    geometryStatus: "drawing-reconstructed-partial", strokeMm: stroke, overallLengthMm: stroke + 235, features,
    ports: [{ id: "mini80x5-pressure-inlet", role: "pressure-inlet", position: null, connector: null, status: "unresolved-manufacturer-detail", reason: "جدول سازنده برای مدل 80x5 مقدار d3 اتصال را خالی گذاشته و مختصات/رزوه پورت در نقشه به‌صورت قابل‌استفاده برای CAD تعیین نشده است؛ اتصال لوله تا دریافت نقشه تکمیلی یا تأیید کتبی سازنده قفل است." }],
    limitations: ["هندسه از نقشه اندازه‌گذاری‌شده بازسازی شده و فایل native STEP/IGES نیست.", "ابعاد اتصال پایین و پورت مدل 80x5 نامشخص است؛ d3 مدل‌های 80x7.5 و 80x12 به این مدل تعمیم داده نشده‌اند.", "آب‌بندها، جزئیات داخلی، تلرانس‌ها و توپولوژی B-rep بازسازی نشده‌اند.", "قطعه برای ساخت یا تأیید انطباق قابل استفاده نیست."],
  };
}

/** A pipe route is accepted only when both real, documented port locations and connector specs are supplied. */
export function validateHydraulicPipeRoute(route: HydraulicPipeRoute, knownPortIds: ReadonlySet<string>): HydraulicPipeRouteIssue[] {
  const issues: HydraulicPipeRouteIssue[] = [];
  if (!knownPortIds.has(route.fromPortId) || !knownPortIds.has(route.toPortId)) issues.push({ severity: "error", routeId: route.id, message: "مبدأ یا مقصد مسیر به پورت مستند و شناخته‌شده متصل نیست." });
  if (![route.innerDiameterMm, route.outerDiameterMm, route.minimumBendRadiusMm, route.workingPressureBar].every(v => Number.isFinite(v) && v > 0)) issues.push({ severity: "error", routeId: route.id, message: "قطر داخلی/خارجی، شعاع خم و فشار کاری باید از دیتاشیت سازنده معتبر باشند." });
  if (route.outerDiameterMm <= route.innerDiameterMm) issues.push({ severity: "error", routeId: route.id, message: "قطر خارجی باید از قطر داخلی بزرگ‌تر باشد." });
  if (route.centerline.length < 2 || route.centerline.some(p => ![p.x,p.y,p.z].every(Number.isFinite))) issues.push({ severity: "error", routeId: route.id, message: "مسیر باید حداقل دو نقطه سه‌بعدی معتبر داشته باشد." });
  return issues;
}
