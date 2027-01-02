import type { LiftDesignInput, LiftDesignResult } from "./liftDesignEngine";
import type { ElevatorCategory, Specs } from "./elevatorCatalog";
import { legacySpecsToLiftParameters } from "./legacyLiftDesignerAdapter";
import { solveCadConstraints, type CadConstraint } from "./parametricCad";
import { isPersonRatedLiftSystem, liftDesignEngine } from "./liftDesignEngine";
import { buildLiftCadModel, validateCadAssembly, auditLiftClearances, type LiftCadModel, type CadPart, type CadPath, type CadAssemblyIssue, type CadClearanceMeasurement, type LiftMaintenanceAccessAudit } from "./liftCadCore";
import type { EscalatorInput, EscalatorReport } from "./escalatorDesignEngine";
import { calculateEscalator, renderEscalatorSvg } from "./escalatorDesignEngine";
import type { CadAssembly, CadSketch } from "./cadAdvanced";
import type { CadAssemblyToleranceSettings, CadGeometryDefinition, CadJoint, CadMotionDriverSettings } from "./cadKernel";
import { DEFAULT_CAD_ASSEMBLY_TOLERANCES, DEFAULT_CAD_MOTION_SETTINGS } from "./cadKernel";
import { solveAssemblyKinematics, refreshSketchDrivenParts } from "./cadKernel";
import { evaluateEngineeringParameters, type EngineeringExpressionIssue, type EngineeringExpressionResult, type EngineeringParameterDefinition } from "./parametricExpressions";
import type { ManufacturerEvidence } from "./manufacturerEvidence";
import { reconcilePersistentTopologyNames, type TopologyIdentity, type TopologyEvolutionRecord } from "./persistentTopology";
import { evaluateToleranceStack, type EngineeringToleranceStack } from "./toleranceStack";
import { solveElevatorTractionPose, solveEscalatorChainPose, sampleElevatorTractionSweep, ESCALATOR_CHAIN_MANUFACTURER_PROFILES, type ElevatorTractionDefinition, type ElevatorTractionPose, type EscalatorTrackDefinition, type EscalatorChainPose, type EscalatorChainManufacturerProfile } from "./mechanismKinematics";
import { buildHydronicMini80x5Geometry, hydraulicConfigurationKey, validateHydraulicPipeRoute, type HydraulicJackGeometry, type HydraulicPipeRoute, type HydraulicPortReference } from "./hydraulicJackGeometry";
import { DEFAULT_TRACTION_ACCELERATION_MS2 } from "./tractionDriveCalculation";
import { buildDoorMechanismAssembly, buildHydraulicJackAssembly, buildEscalatorChainAssembly, type MechanismAssembly } from "./mechanismAssemblyIntegration";
import { renderEscalatorChainLoopDrawing, renderEscalatorChainReferenceDrawing } from "./escalatorChainReferenceDrawing";

export type EngineeringEquipmentType = "elevator" | "escalator";
export type EngineeringParameters = LiftDesignInput | EscalatorInput;
export type EngineeringPart = {
  id: string;
  kind: string;
  name: string;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  material: string;
  editable: boolean;
  featureOperation?: string;
  sourcePartIds?: string[];
  attachmentPartId?: string;
  manufacturer?: string;
  manufacturerPartNumber?: string;
  manufacturerEvidence?: ManufacturerEvidence;
  sourceReference?: string;
  certificationReference?: string;
  densityKgM3?: number;
  unitCost?: number;
  currency?: string;
  description?: string;
  groupId?: string;
  groupIndex?: number;
  assemblyPath?: string[];
  color?: string;
  rotationX?: number;
  rotationY?: number;
  rotationZ?: number;
  cadGeometry?: CadGeometryDefinition;
  occtFeature?: { workerType: string; parameters: Record<string, unknown>; sourceSketchId?: string };
  occtMesh?: { positions: number[]; normals: number[]; indices: number[]; brep: string; volumeMm3: number; faceGroups?: number[]; faceGroupsIndexed?: number[]; topologyIdentity?: TopologyIdentity; topologyEvolution?: TopologyEvolutionRecord[] };
  geometryProvenance?: { featureId: string; sourceProjectRevision: number; committedProjectRevision: number; sourceSketchRevisions: Record<string, number> };
  doorAssemblyId?: string;
  doorOpening?: LiftDesignInput["doorOpening"];
  componentRole?: string;
  motionAxis?: "x" | "y";
  motionDirection?: -1 | 1;
  motionRatio?: number;
  motionTravelMm?: number;
  motionFraction?: number;
  geometryStatus?: "current" | "stale" | "layout-envelope-unverified";
};
export type EngineeringFeatureRecord = { id: string; operation: string; label: string; outputPartId?: string; inputPartIds?: string[]; dependencies?: string[]; sourceSketchIds?: string[]; sourceSketchRevisions?: Record<string,number>; parameters?: Record<string, unknown>; createdAt: string; status: "active" | "suppressed" | "removed" };
export type EngineeringComponentDefinition = {
  equipmentType: EngineeringEquipmentType;
  kind: string;
  nameFa: string;
  nameEn: string;
  descriptionFa: string;
  material: string;
};

export const ENGINEERING_COMPONENT_LIBRARY: ReadonlyArray<EngineeringComponentDefinition> = [
  { equipmentType: "elevator", kind: "shaft", nameFa: "پاکت چاه", nameEn: "Shaft envelope", descriptionFa: "مرز هندسی چاه و محدوده نصب", material: "معماری / بتن" },
  { equipmentType: "elevator", kind: "car", nameFa: "کابین", nameEn: "Elevator car", descriptionFa: "پاکت پارامتریک کابین و کف", material: "فولاد / مطابق سازنده" },
  { equipmentType: "elevator", kind: "door", nameFa: "درب", nameEn: "Entrance doors", descriptionFa: "بازشوی طبقه و کابین", material: "سیستم درب سازنده" },
  { equipmentType: "elevator", kind: "door-leaf", nameFa: "لته درب", nameEn: "Door leaves", descriptionFa: "لته‌های مستقل با مسیر حرکت و بازشدگی پارامتریک؛ ابعاد سازنده تأییدنشده", material: "پروفیل/ورق مطابق سازنده" },
  { equipmentType: "elevator", kind: "door-track", nameFa: "ریل بالا و پایین درب", nameEn: "Door tracks", descriptionFa: "پاکت ریل راهنمای بالا و پایین؛ مقطع و اتصالات نیازمند نقشه سازنده", material: "سیستم ریل سازنده" },
  { equipmentType: "elevator", kind: "door-hanger", nameFa: "آویز و غلتک درب", nameEn: "Door hangers and rollers", descriptionFa: "پاکت آویز و غلتک هر لته؛ قطر/باربری تأییدنشده", material: "مجموعه آویز سازنده" },
  { equipmentType: "elevator", kind: "door-shoe", nameFa: "کفشک راهنمای درب", nameEn: "Door guide shoes", descriptionFa: "کفشک‌های راهنمای پایین هر لته؛ لقی و جنس تأییدنشده", material: "سیستم کفشک سازنده" },
  { equipmentType: "elevator", kind: "door-operator", nameFa: "اپراتور درب", nameEn: "Door operator", descriptionFa: "پاکت اپراتور و اتصال به مکانیزم درب؛ مدل سازنده انتخاب نشده", material: "اپراتور سازنده" },
  { equipmentType: "elevator", kind: "cabin-floor", nameFa: "کف کابین", nameEn: "Cabin floor", descriptionFa: "پنل کف قابل انتخاب و متصل به ابعاد کابین", material: "پوشش انتخابی / زیرسازی تأییدنشده" },
  { equipmentType: "elevator", kind: "cabin-wall-panel", nameFa: "پنل دیواره کابین", nameEn: "Cabin wall panels", descriptionFa: "پنل‌های دیواره با حذف وجه‌های دارای ورودی", material: "پوشش انتخابی / ضخامت تأییدنشده" },
  { equipmentType: "elevator", kind: "cabin-mirror", nameFa: "آینه کابین", nameEn: "Cabin mirror", descriptionFa: "پنل آینه در وجه انتخابی کابین", material: "آینه ایمن / جزئیات نصب تأییدنشده" },
  { equipmentType: "elevator", kind: "cabin-handrail", nameFa: "دستگیره کابین", nameEn: "Cabin handrail", descriptionFa: "موقعیت دستگیره در سمت‌های انتخابی", material: "مجموعه دستگیره سازنده" },
  { equipmentType: "elevator", kind: "cabin-ceiling", nameFa: "سقف کابین", nameEn: "Cabin ceiling", descriptionFa: "پنل سقف داخلی قابل پیکربندی", material: "پنل سقف سازنده" },
  { equipmentType: "elevator", kind: "cabin-light", nameFa: "چراغ کابین", nameEn: "Cabin lighting", descriptionFa: "پنل‌های نور سقفی و محل جانمایی", material: "چراغ و درایور سازنده" },
  { equipmentType: "elevator", kind: "guide-rail", nameFa: "ریل راهنما", nameEn: "Guide rails", descriptionFa: "مسیر هدایت کابین و وزنه", material: "مقطع فولادی انتخابی" },
  { equipmentType: "elevator", kind: "counterweight", nameFa: "وزنه تعادل", nameEn: "Counterweight", descriptionFa: "پاکت وزنه و قاب آن", material: "فولاد / وزنه پرکن" },
  { equipmentType: "elevator", kind: "buffer", nameFa: "ضربه‌گیر", nameEn: "Buffers", descriptionFa: "پاکت پارامتریک بافر با تراز تماس و کورس فشردگی قابل ورود", material: "مطابق گواهی سازنده" },
  { equipmentType: "elevator", kind: "maintenance-access", nameFa: "پاکت کار تعمیراتی ماشین", nameEn: "Machine maintenance work envelope", descriptionFa: "حجم آزاد کار پیرامون ماشین بر اساس ورودی پروژه", material: "فاصله و دسترسی نیازمند تأیید" },
  { equipmentType: "elevator", kind: "machine-extraction-path", nameFa: "مسیر دسترسی و خروج ماشین", nameEn: "Machine access and extraction path", descriptionFa: "مسیر افقی سرویس و بیرون‌آوری ماشین", material: "نقشه معماری و تجهیزات حمل لازم" },
  { equipmentType: "elevator", kind: "hydraulic-support", nameFa: "تکیه‌گاه جک هیدرولیک", nameEn: "Hydraulic jack support", descriptionFa: "پاکت تکیه‌گاه زیر صفحه جک", material: "محاسبه سازه‌ای و تأیید انکر لازم" },
  { equipmentType: "escalator", kind: "truss", nameFa: "خرپا", nameEn: "Escalator truss", descriptionFa: "سازه باربر مسیر شیب‌دار", material: "فولاد سازه‌ای" },
  { equipmentType: "escalator", kind: "steps", nameFa: "پله و زنجیر", nameEn: "Steps and chain", descriptionFa: "مسیر گردش پله‌ها و زنجیر", material: "آلیاژ / مجموعه سازنده" },
  { equipmentType: "escalator", kind: "handrail", nameFa: "هندریل", nameEn: "Handrail system", descriptionFa: "نوار هندریل و مسیر برگشت", material: "پلیمر / مجموعه سازنده" },
  { equipmentType: "escalator", kind: "landing", nameFa: "پاگردها", nameEn: "Landings", descriptionFa: "پاگرد بالا و پایین و صفحات شانه‌ای", material: "فولاد / آلومینیوم" },
  { equipmentType: "escalator", kind: "drive", nameFa: "ایستگاه محرکه", nameEn: "Drive station", descriptionFa: "پاکت اولیه موتور، گیربکس و ترمز", material: "مطابق سازنده" },
  { equipmentType: "escalator", kind: "tension", nameFa: "ایستگاه کشش", nameEn: "Tension station", descriptionFa: "مجموعه تنظیم کشش زنجیر", material: "مطابق سازنده" },
  { equipmentType: "escalator", kind: "skirt", nameFa: "پنل‌های جانبی", nameEn: "Skirt panels", descriptionFa: "پاکت پنل‌های جانبی و محافظ", material: "فولاد / استیل" },
  { equipmentType: "elevator", kind: "machine", nameFa: "ماشین محرکه", nameEn: "Traction machine", descriptionFa: "پاکت پارامتریک موتور و گیربکس", material: "مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "traction-sheave", nameFa: "فلکه کشش", nameEn: "Traction sheave", descriptionFa: "فلکه و شیارهای طناب", material: "مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "brake", nameFa: "ترمز", nameEn: "Machine brake", descriptionFa: "مجموعه ترمز محرکه", material: "گواهی و مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "governor", nameFa: "گاورنر", nameEn: "Overspeed governor", descriptionFa: "محدوده گاورنر و طناب آن", material: "گواهی سازنده لازم" },
  { equipmentType: "elevator", kind: "safety-gear", nameFa: "پاراشوت", nameEn: "Safety gear", descriptionFa: "مجموعه ایمنی کابین/وزنه", material: "گواهی سازنده لازم" },
  { equipmentType: "elevator", kind: "hoist-rope", nameFa: "طناب تعلیق", nameEn: "Suspension ropes", descriptionFa: "مسیر و تعداد طناب‌های تعلیق", material: "مشخصات طناب و سازنده لازم" },
  { equipmentType: "elevator", kind: "compensation", nameFa: "زنجیر جبران", nameEn: "Compensation chain", descriptionFa: "مسیر زنجیر یا طناب جبران", material: "مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "door-operator", nameFa: "مکانیزم درب", nameEn: "Door operator", descriptionFa: "محرک و مکانیزم درب کابین", material: "مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "guide-shoe", nameFa: "کفشک راهنما", nameEn: "Guide shoes", descriptionFa: "کفشک لغزشی یا رولری", material: "مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "rail-bracket", nameFa: "براکت ریل", nameEn: "Rail brackets", descriptionFa: "براکت و اتصالات ریل", material: "مقطع و محاسبات سازه‌ای لازم" },
  { equipmentType: "elevator", kind: "controller", nameFa: "تابلو کنترل", nameEn: "Lift controller", descriptionFa: "پاکت تابلو و تجهیزات کنترل", material: "مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "traveling-cable", nameFa: "کابل متحرک", nameEn: "Traveling cable", descriptionFa: "مسیر کابل متحرک کابین", material: "مشخصات سازنده لازم" },
  { equipmentType: "elevator", kind: "car-frame", nameFa: "یوک و شاسی کابین", nameEn: "Car sling and frame", descriptionFa: "قاب و شاسی باربر کابین", material: "محاسبات سازه‌ای و سازنده لازم" },
  { equipmentType: "elevator", kind: "pit-ladder", nameFa: "نردبان چاهک", nameEn: "Pit ladder", descriptionFa: "پاکت دسترسی چاهک", material: "مطابق مقررات محل نصب" },
  { equipmentType: "elevator", kind: "overhead-beam", nameFa: "تیر سقف چاه", nameEn: "Overhead lifting beam", descriptionFa: "تیر حمل و نصب تجهیزات", material: "محاسبات سازه‌ای لازم" },
  { equipmentType: "escalator", kind: "combplate", nameFa: "صفحه شانه‌ای", nameEn: "Comb plate", descriptionFa: "صفحه شانه‌ای ورودی و خروجی", material: "مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "step-roller", nameFa: "رولر پله", nameEn: "Step rollers", descriptionFa: "رولرهای اصلی و کمکی پله", material: "مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "step-chain", nameFa: "زنجیر پله", nameEn: "Step chain", descriptionFa: "زنجیرهای دو طرف مسیر پله", material: "مشخصات سازنده و کشش لازم" },
  { equipmentType: "escalator", kind: "handrail-drive", nameFa: "محرک هندریل", nameEn: "Handrail drive", descriptionFa: "مجموعه محرک و رولرهای هندریل", material: "مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "balustrade", nameFa: "نرده و شیشه", nameEn: "Balustrade", descriptionFa: "پاکت نرده، شیشه و پایه‌ها", material: "مشخصات سازنده و شیشه ایمن لازم" },
  { equipmentType: "escalator", kind: "drive-shaft", nameFa: "شفت محرک", nameEn: "Drive shaft", descriptionFa: "شفت و چرخ‌زنجیر محرک", material: "محاسبات محور و سازنده لازم" },
  { equipmentType: "escalator", kind: "tension-carriage", nameFa: "کالسکه کشش", nameEn: "Tension carriage", descriptionFa: "مکانیزم کشش زنجیر پله", material: "مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "skirt-switch", nameFa: "کلید ایمنی پنل", nameEn: "Skirt safety switch", descriptionFa: "محدوده حسگر و کلید ایمنی", material: "گواهی سازنده لازم" },
  { equipmentType: "escalator", kind: "emergency-stop", nameFa: "توقف اضطراری", nameEn: "Emergency stop", descriptionFa: "پاکت کلید توقف اضطراری", material: "گواهی و مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "escalator-brake", nameFa: "ترمز پله‌برقی", nameEn: "Escalator brake", descriptionFa: "مجموعه ترمز و محرک", material: "گواهی سازنده لازم" },
  { equipmentType: "escalator", kind: "controller", nameFa: "تابلو کنترل", nameEn: "Escalator controller", descriptionFa: "پاکت تابلو و تجهیزات کنترل", material: "مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "track-system", nameFa: "ریل مسیر پله", nameEn: "Step track system", descriptionFa: "ریل‌های مسیر بالا، پایین و برگشت", material: "مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "newel", nameFa: "پایه هندریل", nameEn: "Newel assembly", descriptionFa: "مجموعه پایه و برگشت هندریل", material: "مشخصات سازنده لازم" },
  { equipmentType: "escalator", kind: "skirt-panel", nameFa: "اسکرت پنل", nameEn: "Skirt panel", descriptionFa: "پنل جانبی و فاصله تا پله", material: "مشخصات سازنده و استاندارد لازم" },
];
export type EngineeringReviewStatus = "open" | "evidence" | "reviewed" | "not-applicable";
export type EngineeringReviewItem = { id:string; category:string; title:string; reference?:string; edition?:string; status:EngineeringReviewStatus; evidenceUrl?:string; notes?:string; reviewedAt?:string };

export type EngineeringInputEvidence = ManufacturerEvidence & { verifiedValue?: number };

export type EngineeringEquipmentGroup = { count: number; clearSpacingMm: number; axis: "x" | "y" };
export type EngineeringEquipmentGroupAudit = { status: "not-applicable" | "clear" | "review-required" | "blocked"; instanceCount: number; axis: "x" | "y"; configuredClearSpacingMm: number; minimumMeasuredShaftGapMm: number | null; minimumMeasuredCabinGapMm: number | null; minimumMeasuredEquipmentClearanceMm: number | null; movementPathEnvelopeChecks: number; movementPathPotentialInterferences: number; interferencePairs: Array<{ firstPartId: string; secondPartId: string }>; findings: string[]; maintenanceAccessConfiguredInstances: number; maintenanceAccessRequiredInstances: number };

export type EngineeringProjectModel = {
  schemaVersion: 2;
  id: string;
  name: string;
  equipmentType: EngineeringEquipmentType;
  /** Group instances are derived from the canonical equipment model, never stored as duplicate parts. */
  equipmentGroup?: EngineeringEquipmentGroup;
  revision: number;
  units: "mm";
  parameters: EngineeringParameters;
  partOverrides: Record<string, Partial<EngineeringPart>>;
  additionalParts: EngineeringPart[];
  constraints?: CadConstraint[];
  assemblies?: CadAssembly[];
  sketches?: CadSketch[];
  joints?: CadJoint[];
  assemblyMotionSettings?: CadMotionDriverSettings;
  assemblyToleranceSettings?: CadAssemblyToleranceSettings;
  mechanismDefinition?: ElevatorTractionDefinition | EscalatorTrackDefinition;
  mechanismDriverValue?: number;
  /** Persisted assembly membership/evidence state for generated mechanisms. */
  mechanismAssemblyRecords?: Array<MechanismAssembly & { motionStatus: "ready" | "blocked" | "review"; blockedReason?: string; sourceRevision: number }>;
  mechanismAssemblySourceRevision?: number;
  mechanismAssemblyBlockedReasons?: string[];
  /** Source-bound hydraulic ports and hose routes are persisted with the central project. */
  hydraulicPipeRoutes?: HydraulicPipeRoute[];
  hydraulicPortReferences?: HydraulicPortReference[];
  toleranceStacks?: EngineeringToleranceStack[];
  featureHistory?: EngineeringFeatureRecord[];
  analysisInputs?: Record<string, number>;
  analysisInputEvidence?: Record<string, EngineeringInputEvidence>;
  parametricDefinitions?: EngineeringParameterDefinition[];
  designReviews?: EngineeringReviewItem[];
  legacyDesign?: { category: ElevatorCategory; specs: Specs };
  /** Stable link to the legacy project record during one-time workspace migration. */
  legacySourceProjectId?: string;
  legacySourceRevision?: number;
  updatedAt: string;
};
export type EngineeringDerivedModel = {
  project: EngineeringProjectModel;
  sourceRevision: number;
  parameterIssues: EngineeringExpressionIssue[];
  calculation: LiftDesignResult | EscalatorReport;
  parts: EngineeringPart[];
  bounds: { width: number; depth: number; height: number };
  drawings: { plan: string; elevation: string; isometric: string; chainReference?: string; chainLoop?: string };
  elevatorCadModel?: LiftCadModel;
  mechanismPose?: ElevatorTractionPose | EscalatorChainPose;
  mechanismGeometry?: {
    sourceRevision: number;
    doorAssemblies: Array<{ assemblyId: string; partIds: string[]; geometryStatus: "layout-envelope-unverified" }>;
    hydraulicJack?: HydraulicJackGeometry | null;
    escalatorChain?: { pose: EscalatorChainPose; manufacturerProfile?: EscalatorChainManufacturerProfile; sprocketToothProfileStatus: "not-published-in-sourced-chain-datasheet" | "not-selected" };
  };
  clearanceAudit?: { measurements: CadClearanceMeasurement[]; maintenance: LiftMaintenanceAccessAudit };
  equipmentGroupAudit?: EngineeringEquipmentGroupAudit;
  mechanismMotionValidation?: {
    status: "not-configured" | "clear" | "review" | "blocked";
    sampleCount: number;
    maximumStepMm: number;
    issues: Array<CadAssemblyIssue & { firstCarZMm: number; occurrences: number }>;
    minimumClearances: CadClearanceMeasurement[];
    travelCoverage: { requestedMinCarZMm: number; requestedMaxCarZMm: number; sampledMinCarZMm: number | null; sampledMaxCarZMm: number | null; maximumObservedStepMm: number | null; endpointsCovered: boolean };
    note: string;
  };
};

export const DEFAULT_ELEVATOR_PARAMETERS: LiftDesignInput = {
  system: "passenger", drive: "traction", tractionMachineType: "gearless", entranceSides: ["front"], doorOpening: "side", cabinFinish: "stainless", cabinFloorFinish: "vinyl", cabinMirrorSide: "none", cabinHandrailSides: "one", cabinLighting: "led", floors: 6, travelMm: 18000,
  ratedPersons: 8, carWidthMm: 1100, carDepthMm: 1400, carHeightMm: 2200, doorHeightMm: 2100, doorThicknessMm: 35, railOffsetMm: 90, railWidthMm: 70, railDepthMm: 50, counterweightWidthMm: 140, counterweightDepthMm: 420, counterweightHeightMm: 1900, bufferWidthMm: 200, bufferDepthMm: 200, bufferHeightMm: 300, shaftWidthMm: 1800,
  shaftDepthMm: 1900, doorWidthMm: 800, pitMm: 1400, overheadMm: 4200,
  speedMs: 1, carMassKg: 900, balanceFactor: .45, efficiency: .8,
};

export const DEFAULT_ESCALATOR_PARAMETERS: EscalatorInput = {
  riseMm: 5000, inclinationDeg: 30, stepWidthMm: 1000, speedMs: .5,
  stepPitchMm: 400, horizontalStepsTop: 3, horizontalStepsBottom: 3, pitDepthMm: 1000,
};

function makeId(): string {
  return crypto.randomUUID();
}

export function createEngineeringProject(
  equipmentType: "elevator",
  name?: string,
  parameters?: LiftDesignInput,
): EngineeringProjectModel;
export function createEngineeringProject(
  equipmentType: "escalator",
  name?: string,
  parameters?: EscalatorInput,
): EngineeringProjectModel;
export function createEngineeringProject(
  equipmentType: EngineeringEquipmentType,
  name = equipmentType === "elevator" ? "پروژه آسانسور جدید" : "پروژه پله‌برقی جدید",
  parameters?: EngineeringParameters,
): EngineeringProjectModel {
  const defaults = equipmentType === "elevator" ? DEFAULT_ELEVATOR_PARAMETERS : DEFAULT_ESCALATOR_PARAMETERS;
  const reviewTitles=equipmentType==="elevator"?["ابعاد چاه، کابین و فواصل ایمنی","ظرفیت بار و بارگذاری کابین","سیستم تعلیق، طناب و کشش","محرکه، موتور و ترمز","کنترل سرعت، گاورنر و پاراشوت","درب‌ها، قفل‌ها و اینترلاک‌ها","نجات اضطراری و ارتباطات","سازه، ریل‌ها و اتصالات","برق، کنترل و سازگاری الکترومغناطیسی","دسترسی، علائم و الزامات کاربری"]:["هندسه، شیب و پاکت نصب","پله‌ها، زنجیر و مسیر برگشت","سرعت پله و هماهنگی هندریل","محرکه، گیربکس و ترمز","توقف اضطراری و تجهیزات حفاظتی","خرپا، تکیه‌گاه و اتصالات سازه‌ای","برق، کنترل و تجهیزات ایمنی","دسترسی، پاگردها و نگهداری"];
  const designReviews:EngineeringReviewItem[]=reviewTitles.map(title=>({id:makeId(),category:equipmentType,title,status:"open" as const}));
  return {
    schemaVersion: 2, id: makeId(), name, equipmentType, revision: 1, units: "mm",
    parameters: { ...defaults, ...(parameters || {}) } as EngineeringParameters,
    equipmentGroup: { count: 1, clearSpacingMm: 0, axis: "x" },
    partOverrides: {}, additionalParts: [], constraints: [], assemblies: [], sketches: [], joints: [], assemblyMotionSettings: { ...DEFAULT_CAD_MOTION_SETTINGS }, assemblyToleranceSettings: { ...DEFAULT_CAD_ASSEMBLY_TOLERANCES }, toleranceStacks: [], featureHistory: [], designReviews, mechanismAssemblyRecords: [], mechanismAssemblyBlockedReasons: [], hydraulicPipeRoutes: [], hydraulicPortReferences: [],
    updatedAt: new Date().toISOString(),
  };
}

export function duplicateEngineeringProject(project: EngineeringProjectModel, suffix = " - کپی"): EngineeringProjectModel {
  const copy = JSON.parse(JSON.stringify(project)) as EngineeringProjectModel;
  return {
    ...copy,
    id: makeId(),
    name: `${project.name}${suffix}`,
    revision: 1,
    updatedAt: new Date().toISOString(),
  };
}

function invalidateFeatureGeometry(project: EngineeringProjectModel): Pick<EngineeringProjectModel, "additionalParts" | "featureHistory"> {
  const activeOutputIds = new Set((project.featureHistory || [])
    .filter(feature => feature.status === "active" && feature.outputPartId)
    .map(feature => feature.outputPartId as string));
  const additionalParts = project.additionalParts.map(part => activeOutputIds.has(part.id)
    ? { ...part, occtMesh: undefined, geometryStatus: "stale" as const, geometryProvenance: undefined }
    : part);
  const featureHistory = (project.featureHistory || []).map(feature => {
    if (feature.status !== "active" || !feature.outputPartId) return feature;
    const stored = feature.parameters || {};
    const snapshot = stored.partSnapshot && typeof stored.partSnapshot === "object"
      ? stored.partSnapshot as EngineeringPart : undefined;
    return snapshot
      ? { ...feature, parameters: { ...stored, partSnapshot: { ...snapshot, occtMesh: undefined, geometryStatus: "stale" as const, geometryProvenance: undefined } } }
      : feature;
  });
  return { additionalParts, featureHistory };
}

/** @deprecated Compatibility entry point. Legacy form data is immediately mapped into central parameters and is not stored as a parallel profile. */
export function updateLegacyDesignProfile(project: EngineeringProjectModel, category: ElevatorCategory, specs: Specs): EngineeringProjectModel {
  if (category === "escalator" || project.equipmentType !== "elevator") return project;
  return updateEngineeringParameters(project, legacySpecsToLiftParameters(category, specs));
}

/** @deprecated Use updateEngineeringParameters; retained for saved callers during migration. */
export function updateElevatorParametersAndLegacyDesign(
  project: EngineeringProjectModel,
  patch: Partial<LiftDesignInput>,
): EngineeringProjectModel {
  if (project.equipmentType !== "elevator") throw new Error("پارامترهای آسانسور را نمی‌توان روی پروژه پله‌برقی اعمال کرد.");
  return updateEngineeringParameters(project, patch);
}

export function updateEngineeringEquipmentGroup(project: EngineeringProjectModel, group: EngineeringEquipmentGroup): EngineeringProjectModel {
  if (!Number.isInteger(group.count) || group.count < 1 || group.count > 8) throw new Error("تعداد دستگاه‌های گروه باید عدد صحیح بین ۱ تا ۸ باشد.");
  if (!Number.isFinite(group.clearSpacingMm) || group.clearSpacingMm < 0) throw new Error("فاصله آزاد گروه باید عددی و نامنفی باشد.");
  if (group.axis !== "x" && group.axis !== "y") throw new Error("محور جانمایی گروه معتبر نیست.");
  const current = project.equipmentGroup || { count: 1, clearSpacingMm: 0, axis: "x" as const };
  if (JSON.stringify(current) === JSON.stringify(group)) return project;
  return { ...project, equipmentGroup: { ...group }, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringReview(project:EngineeringProjectModel,itemId:string,patch:Partial<EngineeringReviewItem>):EngineeringProjectModel {
  const now=new Date().toISOString();
  return {...project,designReviews:(project.designReviews||[]).map(item=>item.id===itemId?{...item,...patch,reviewedAt:patch.status==="reviewed"?now:item.reviewedAt}:item),revision:project.revision+1,updatedAt:now};
}

export function updateEngineeringParameterDefinitions(project:EngineeringProjectModel,definitions:EngineeringParameterDefinition[]):EngineeringProjectModel {
  const changed=JSON.stringify(definitions)!==JSON.stringify(project.parametricDefinitions||[]);
  const invalidated=changed?invalidateFeatureGeometry(project):{};
  return synchronizeEngineeringMechanismAssemblies({...project,...invalidated,parametricDefinitions:definitions,revision:project.revision+1,updatedAt:new Date().toISOString()});
}

export function evaluateProjectParameters(project:EngineeringProjectModel):EngineeringExpressionResult {
  return evaluateEngineeringParameters(project.parametricDefinitions||[]);
}

const PROJECT_PARAMETER_DIMENSIONS:Record<string,{dimension:string;factor:number}>={
  travelMm:{dimension:"length",factor:1},hydraulicCylinderStrokeMm:{dimension:"length",factor:1},shaftWidthMm:{dimension:"length",factor:1},shaftDepthMm:{dimension:"length",factor:1},carWidthMm:{dimension:"length",factor:1},carDepthMm:{dimension:"length",factor:1},carHeightMm:{dimension:"length",factor:1},doorHeightMm:{dimension:"length",factor:1},doorThicknessMm:{dimension:"length",factor:1},railOffsetMm:{dimension:"length",factor:1},railWidthMm:{dimension:"length",factor:1},railDepthMm:{dimension:"length",factor:1},counterweightWidthMm:{dimension:"length",factor:1},counterweightDepthMm:{dimension:"length",factor:1},counterweightHeightMm:{dimension:"length",factor:1},bufferWidthMm:{dimension:"length",factor:1},bufferDepthMm:{dimension:"length",factor:1},bufferHeightMm:{dimension:"length",factor:1},doorWidthMm:{dimension:"length",factor:1},pitMm:{dimension:"length",factor:1},overheadMm:{dimension:"length",factor:1},riseMm:{dimension:"length",factor:1},stepWidthMm:{dimension:"length",factor:1},stepPitchMm:{dimension:"length",factor:1},pitDepthMm:{dimension:"length",factor:1},
  carMassKg:{dimension:"mass",factor:1},ratedLoadKg:{dimension:"mass",factor:1},speedMs:{dimension:"speed",factor:1000},inclinationDeg:{dimension:"angle",factor:Math.PI/180},floors:{dimension:"scalar",factor:1},ratedPersons:{dimension:"scalar",factor:1},balanceFactor:{dimension:"scalar",factor:1},efficiency:{dimension:"scalar",factor:1},horizontalStepsTop:{dimension:"scalar",factor:1},horizontalStepsBottom:{dimension:"scalar",factor:1}
};

function validateProjectParameterTarget(target:string,value:number):string|undefined {
  if(!Number.isFinite(value))return "مقدار پارامتر باید عدد متناهی باشد.";
  if(target==="floors"&&(!Number.isInteger(value)||value<2))return "تعداد طبقات باید عدد صحیح و حداقل دو باشد.";
  if(target==="ratedPersons"&&(!Number.isInteger(value)||value<1))return "ظرفیت نفرات باید عدد صحیح و حداقل یک نفر باشد.";
  if((target==="horizontalStepsTop"||target==="horizontalStepsBottom")&&(!Number.isInteger(value)||value<0))return "تعداد پله‌های افقی باید عدد صحیح و نامنفی باشد.";
  if(target==="balanceFactor"&&(value<0||value>1))return "ضریب تعادل باید بین صفر و یک باشد.";
  if(target==="efficiency"&&(value<=0||value>1))return "بازده باید بزرگ‌تر از صفر و حداکثر یک باشد.";
  if(target==="inclinationDeg"&&(value<=0||value>=45))return "زاویه شیب پله‌برقی باید بین صفر و ۴۵ درجه باشد.";
  if(["pitMm","overheadMm","pitDepthMm","carMassKg"].includes(target)&&value<0)return "این مقدار نمی‌تواند منفی باشد.";
  if(!["pitMm","overheadMm","pitDepthMm","carMassKg","balanceFactor","efficiency","horizontalStepsTop","horizontalStepsBottom"].includes(target)&&value<=0)return "این پارامتر باید بزرگ‌تر از صفر باشد.";
  return undefined;
}

export function getProjectParameterIssues(project:EngineeringProjectModel):EngineeringExpressionIssue[] {
  const evaluated=evaluateProjectParameters(project);
  const issues=[...evaluated.issues];
  for(const definition of project.parametricDefinitions||[]){
    if(!definition.targetParameter)continue;
    const target=PROJECT_PARAMETER_DIMENSIONS[definition.targetParameter];
    if(!target){issues.push({parameter:definition.name,code:"unsupported-target",message:"پارامتر مقصد در مدل مرکزی پشتیبانی نمی‌شود: "+definition.targetParameter});continue;}
    const quantity=evaluated.values[definition.name];
    if(!quantity)continue;
    if(quantity.dimension!==target.dimension){issues.push({parameter:definition.name,code:"dimension",message:"بُعد عبارت با پارامتر مقصد "+definition.targetParameter+" سازگار نیست."});continue;}
    if(definition.targetParameter==="ratedLoadKg"&&project.equipmentType==="elevator"&&isPersonRatedLiftSystem((project.parameters as LiftDesignInput).system)){issues.push({parameter:definition.name,code:"invalid-value",message:"ظرفیت آسانسور مسافری باید از تعداد نفرات × ۷۵ کیلوگرم محاسبه شود؛ به‌جای آن ratedPersons را تغییر دهید."});continue;}
    const invalid=validateProjectParameterTarget(definition.targetParameter,quantity.value/target.factor);
    if(invalid)issues.push({parameter:definition.name,code:"invalid-value",message:invalid});
  }
  return issues;
}

export function resolveProjectParameterValues(project:EngineeringProjectModel):EngineeringParameters {
  const values={...project.parameters} as unknown as Record<string,number|string>;
  if(project.equipmentType==="elevator"&&!isPersonRatedLiftSystem((project.parameters as LiftDesignInput).system)&&!(Number(values.ratedLoadKg)>0)){const legacyLoad=Number(project.legacyDesign?.specs?.loadKg);if(Number.isFinite(legacyLoad)&&legacyLoad>0)values.ratedLoadKg=legacyLoad;}
  const evaluated=evaluateProjectParameters(project);
  const invalidDefinitions=new Set(getProjectParameterIssues(project).map(issue=>issue.parameter));
  for(const definition of project.parametricDefinitions||[]){
    const target=definition.targetParameter;const quantity=evaluated.values[definition.name];const spec=target?PROJECT_PARAMETER_DIMENSIONS[target]:undefined;
    if(!target||!quantity||!spec||quantity.dimension!==spec.dimension||invalidDefinitions.has(definition.name))continue;
    values[target]=quantity.value/spec.factor;
  }
  return values as EngineeringParameters;
}

export function updateEngineeringAnalysisInputs(project: EngineeringProjectModel, patch: Record<string, number>): EngineeringProjectModel {
  return { ...project, analysisInputs: { ...(project.analysisInputs || {}), ...patch }, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringAnalysisEvidence(project: EngineeringProjectModel, key: string, evidence: EngineeringInputEvidence): EngineeringProjectModel {
  return { ...project, analysisInputEvidence: { ...(project.analysisInputEvidence || {}), [key]: { ...evidence } }, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringParameters<T extends EngineeringProjectModel>(
  project: T,
  patch: Partial<EngineeringParameters>,
): T {
  const parameters = { ...project.parameters, ...patch } as EngineeringParameters;
  const invalidated = JSON.stringify(parameters) !== JSON.stringify(project.parameters) ? invalidateFeatureGeometry(project) : {};
  const nextProject = {
    ...project, ...invalidated,
    parameters,
    revision: project.revision + 1,
    updatedAt: new Date().toISOString(),
  };
  const hydraulicConfigurationChanged = project.equipmentType === "elevator" &&
    hydraulicConfigurationKey(resolveProjectParameterValues(project) as LiftDesignInput) !==
    hydraulicConfigurationKey(resolveProjectParameterValues(nextProject) as LiftDesignInput);
  const withHydraulicHoses = hydraulicConfigurationChanged ? synchronizeHydraulicHoseSweepFeatures(nextProject) : nextProject;
  return synchronizeEngineeringMechanismAssemblies(withHydraulicHoses) as T;
}

export function updateEngineeringConstraints(project: EngineeringProjectModel, constraints: CadConstraint[]): EngineeringProjectModel {
  return synchronizeEngineeringMechanismAssemblies({ ...project, constraints, revision: project.revision + 1, updatedAt: new Date().toISOString() });
}

export function updateEngineeringAssemblies(project: EngineeringProjectModel, assemblies: CadAssembly[]): EngineeringProjectModel {
  return { ...project, assemblies, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringSketches(project: EngineeringProjectModel, sketches: CadSketch[]): EngineeringProjectModel {
  const previous = new Map((project.sketches || []).map(sketch => [sketch.id, sketch]));
  const next = new Map(sketches.map(sketch => [sketch.id, sketch]));
  const changedSketchIds = new Set<string>();
  for (const [id, prior] of previous) {
    const candidate = next.get(id);
    if (!candidate) { changedSketchIds.add(id); continue; }
    const before = JSON.stringify({ ...prior, revision: undefined });
    const after = JSON.stringify({ ...candidate, revision: undefined });
    if (before !== after) changedSketchIds.add(id);
  }
  for (const id of next.keys()) if (!previous.has(id)) changedSketchIds.add(id);
  const versioned = sketches.map(sketch => {
    const prior = previous.get(sketch.id);
    if (!prior) return { ...sketch, revision: Math.max(1, Number(sketch.revision) || 1) };
    const before = JSON.stringify({ ...prior, revision: undefined });
    const after = JSON.stringify({ ...sketch, revision: undefined });
    return { ...sketch, revision: before === after ? (prior.revision || 1) : (prior.revision || 1) + 1 };
  });
  const features = (project.featureHistory || []).filter(feature => feature.status !== "removed");
  const invalidated = new Set<string>();
  const outputOwners = new Map<string,string[]>();
  for (const feature of features) if (feature.outputPartId) {
    const owners = outputOwners.get(feature.outputPartId) || []; owners.push(feature.id); outputOwners.set(feature.outputPartId, owners);
  }
  for (const feature of features) {
    const stored = feature.parameters || {};
    const operation = stored.operationParameters && typeof stored.operationParameters === "object" ? stored.operationParameters as Record<string,unknown> : {};
    const sectionIds = Array.isArray(operation.sectionSketchIds) ? operation.sectionSketchIds.map(String) : [];
    const pathSketchId = String(operation.pathSketchId || "");
    const sketchIds = [...new Set([...(feature.sourceSketchIds || []), String(stored.sourceSketchId || operation.sourceSketchId || ""), ...sectionIds, pathSketchId].filter(Boolean))];
    if (sketchIds.some(id => changedSketchIds.has(id))) invalidated.add(feature.id);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (const feature of features) {
      if (invalidated.has(feature.id)) continue;
      const dependsOnInvalidatedOutput = (feature.inputPartIds || []).some(partId => (outputOwners.get(partId) || []).some(owner => invalidated.has(owner))) || (feature.dependencies || []).some(dependencyId => invalidated.has(dependencyId));
      if (dependsOnInvalidatedOutput) { invalidated.add(feature.id); changed = true; }
    }
  }
  const invalidatedOutputIds = new Set(features.filter(feature => invalidated.has(feature.id)).map(feature => feature.outputPartId).filter((id): id is string => Boolean(id)));
  const additionalParts = project.additionalParts.map(part => invalidatedOutputIds.has(part.id) ? { ...part, occtMesh: undefined, geometryStatus: "stale" as const, geometryProvenance: undefined } : part);
  const featureHistory = (project.featureHistory || []).map(feature => {
    if (!invalidated.has(feature.id)) return feature;
    const stored = feature.parameters || {};
    const snapshot = stored.partSnapshot && typeof stored.partSnapshot === "object" ? stored.partSnapshot as EngineeringPart : undefined;
    return { ...feature, parameters: snapshot ? { ...stored, partSnapshot: { ...snapshot, occtMesh: undefined, geometryStatus: "stale" as const, geometryProvenance: undefined } } : stored };
  });
  return { ...project, sketches: versioned, additionalParts, featureHistory, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

/** Persists source-backed hydraulic port references against the current jack/power-unit configuration. */
export function updateHydraulicPortReferences(project: EngineeringProjectModel, ports: HydraulicPortReference[]): EngineeringProjectModel {
  if (project.equipmentType !== "elevator" || (project.parameters as LiftDesignInput).drive !== "hydraulic") {
    throw new Error("Hydraulic ports can only be edited in a hydraulic elevator project.");
  }
  const ids = ports.map(port => String(port.id || "").trim());
  if (ids.some(id => !id) || new Set(ids).size !== ids.length) throw new Error("Hydraulic port IDs must be unique and non-empty.");
  const sourceConfigurationKey = hydraulicConfigurationKey(resolveProjectParameterValues(project) as LiftDesignInput);
  for (const port of ports) {
    if (port.status === "verified-manufacturer-detail" &&
        (!port.ownerPartId?.trim() || !port.position || !port.connector?.trim() || port.evidence === "unverified" ||
         !port.sourceDocument?.trim() || !port.sourceRevision?.trim())) {
      throw new Error("A verified hydraulic port requires its owner part, coordinates, connector, source document and exact revision.");
    }
  }
  const copied = ports.map(port => ({
    ...port,
    position: port.position ? { ...port.position } : null,
    sourceConfigurationKey,
  }));
  const nextProject = { ...project, hydraulicPortReferences: copied, revision: project.revision + 1, updatedAt: new Date().toISOString() };
  return synchronizeEngineeringMechanismAssemblies(synchronizeHydraulicHoseSweepFeatures(nextProject));
}

/** Persists hydraulic hose routes; a later hardware/layout change makes their source key stale and blocks them. */
export function updateHydraulicPipeRoutes(project: EngineeringProjectModel, routes: HydraulicPipeRoute[]): EngineeringProjectModel {
  if (project.equipmentType !== "elevator" || (project.parameters as LiftDesignInput).drive !== "hydraulic") {
    throw new Error("Hydraulic pipe routes can only be edited in a hydraulic elevator project.");
  }
  const ids = routes.map(route => String(route.id || "").trim());
  if (ids.some(id => !id) || new Set(ids).size !== ids.length) throw new Error("Hydraulic route IDs must be unique and non-empty.");
  const currentParameters = resolveProjectParameterValues(project) as LiftDesignInput;
  const sourceConfigurationKey = hydraulicConfigurationKey(currentParameters);
  const calculatedDesignFlowLMin = liftDesignEngine(currentParameters).hydraulicCalculation?.requiredFlowLMin ?? undefined;
  const normalizedRoutes = routes.map(route => ({ ...route, designFlowLMin: calculatedDesignFlowLMin }));
  for (const route of normalizedRoutes) {
    if (route.specificationEvidence !== "unverified" &&
        (!route.hoseManufacturer?.trim() || !route.hosePartNumber?.trim() || !route.specificationReference?.trim() ||
         !route.specificationRevision?.trim() || !Number.isFinite(route.ratedWorkingPressureBar) || (route.ratedWorkingPressureBar ?? 0) <= 0 ||
         !Number.isFinite(route.designFlowLMin) || (route.designFlowLMin ?? 0) <= 0 ||
         !Number.isFinite(route.ratedFlowMinLMin) || (route.ratedFlowMinLMin ?? 0) <= 0 ||
         !Number.isFinite(route.ratedFlowMaxLMin) || (route.ratedFlowMaxLMin ?? 0) <= 0)) {
      throw new Error("A verified hydraulic hose route requires manufacturer evidence, working-pressure rating, design flow and the manufacturer-published allowable flow range.");
    }
    if (route.ratedWorkingPressureBar && route.workingPressureBar > route.ratedWorkingPressureBar) {
      throw new Error("Hydraulic hose working pressure exceeds the selected hose rating.");
    }
    if (route.specificationEvidence !== "unverified" && (route.designFlowLMin! < route.ratedFlowMinLMin! || route.designFlowLMin! > route.ratedFlowMaxLMin!)) {
      throw new Error("Hydraulic design flow is outside the selected hose manufacturer flow range.");
    }
  }
  const previous = new Map((project.hydraulicPipeRoutes || []).map(route => [route.id, route]));
  const copied = normalizedRoutes.map(route => {
    const prior = previous.get(route.id);
    const priorComparable = prior ? { ...prior, revision: undefined, sourceConfigurationKey: undefined } : undefined;
    const nextComparable = { ...route, revision: undefined, sourceConfigurationKey: undefined };
    const unchanged = priorComparable ? JSON.stringify(priorComparable) === JSON.stringify(nextComparable) : false;
    const revision = prior
      ? (unchanged && prior.sourceConfigurationKey === sourceConfigurationKey ? Math.max(1, Number(prior.revision) || 1) : Math.max(1, Number(prior.revision) || 1) + 1)
      : 1;
    return { ...route, revision, centerline: route.centerline.map(point => ({ ...point })), sourceConfigurationKey };
  });
  const nextProject = { ...project, hydraulicPipeRoutes: copied, revision: project.revision + 1, updatedAt: new Date().toISOString() };
  return synchronizeEngineeringMechanismAssemblies(synchronizeHydraulicHoseSweepFeatures(nextProject));
}

export function updateEngineeringJoints(project: EngineeringProjectModel, joints: CadJoint[]): EngineeringProjectModel {
  return synchronizeEngineeringMechanismAssemblies({
    ...project,
    joints,
    revision: project.revision + 1,
    updatedAt: new Date().toISOString(),
  });
}

function synchronizeHydraulicHoseSweepFeatures(project: EngineeringProjectModel): EngineeringProjectModel {
  const priorFeatures = (project.featureHistory || []).filter(feature => Boolean(feature.parameters?.sourceHydraulicRouteId));
  const priorOutputIds = new Set(priorFeatures.map(feature => feature.outputPartId).filter((id): id is string => Boolean(id)));
  const priorSketchIds = new Set((project.sketches || []).filter(sketch => sketch.id.startsWith("hydraulic-hose-profile-")).map(sketch => sketch.id));
  const isHydraulicElevator = project.equipmentType === "elevator" && (project.parameters as LiftDesignInput).drive === "hydraulic";
  if (!isHydraulicElevator && !priorFeatures.length && !priorSketchIds.size) return project;

  const parameters = isHydraulicElevator ? resolveProjectParameterValues(project) as LiftDesignInput : null;
  const currentConfigurationKey = parameters ? hydraulicConfigurationKey(parameters) : "";
  const generatedJackPorts = parameters ? buildHydronicMini80x5Geometry(parameters)?.ports || [] : [];
  const ports = new Map<string, HydraulicPortReference>();
  for (const port of [...generatedJackPorts, ...(project.hydraulicPortReferences || [])]) ports.set(port.id, port);
  const generatedSketches: CadSketch[] = [];
  const generatedFeatures: EngineeringFeatureRecord[] = [];
  const generatedParts: EngineeringPart[] = [];
  const now = new Date().toISOString();

  if (isHydraulicElevator) {
    for (const route of project.hydraulicPipeRoutes || []) {
      if (route.sourceConfigurationKey !== currentConfigurationKey) continue;
      if (validateHydraulicPipeRoute(route, ports).some(issue => issue.severity === "error")) continue;
      const radius = route.outerDiameterMm / 2;
      const profileSketchId = "hydraulic-hose-profile-" + route.id;
      const profileEntityId = "hydraulic-hose-section-" + route.id;
      const outputPartId = "hydraulic-hose-" + route.id;
      const featureId = "hydraulic-hose-sweep-" + route.id;
      const sectionProfile2D = Array.from({ length: 32 }, (_, index) => {
        const angle = (Math.PI * 2 * index) / 32;
        return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
      });
      generatedSketches.push({
        id: profileSketchId,
        name: "Hydraulic hose " + route.id + " · circular outer-envelope section",
        plane: "XY",
        offsetMm: 0,
        entities: [{ id: profileEntityId, kind: "circle", points: [{ x: 0, y: 0 }], radius, closed: true }],
        constraints: [],
      });
      const xs = route.centerline.map(point => point.x), ys = route.centerline.map(point => point.y), zs = route.centerline.map(point => point.z);
      const snapshot: EngineeringPart = {
        id: outputPartId,
        kind: "hydraulic-hose-envelope",
        name: "Hydraulic hose · " + route.id,
        x: Math.min(...xs) - radius,
        y: Math.min(...ys) - radius,
        z: Math.min(...zs) - radius,
        width: Math.max(...xs) - Math.min(...xs) + 2 * radius,
        depth: Math.max(...ys) - Math.min(...ys) + 2 * radius,
        height: Math.max(...zs) - Math.min(...zs) + 2 * radius,
        material: route.hoseManufacturer + " " + route.hosePartNumber + " · outer-envelope B-Rep",
        manufacturer: route.hoseManufacturer,
        manufacturerPartNumber: route.hosePartNumber,
        sourceReference: route.specificationReference + " " + route.specificationRevision,
        description: "OCCT solid outer envelope swept along the verified 3D hose centerline. The fluid bore is not modeled in this collision solid.",
        editable: false,
        assemblyPath: ["elevator", "hydraulic", "hose-routes", route.id],
        featureOperation: "sweep-solid",
        geometryStatus: "stale",
      };
      const priorFeature = priorFeatures.find(feature => feature.id === featureId);
      generatedFeatures.push({
        id: featureId,
        operation: "sweep-solid",
        label: "Hydraulic hose " + route.id + " · 3D OCCT sweep",
        outputPartId,
        inputPartIds: [],
        sourceSketchIds: [profileSketchId],
        sourceSketchRevisions: {},
        parameters: {
          recordVersion: 1,
          workerType: "sweep-solid",
          sourceSketchId: profileSketchId,
          sourceHydraulicRouteId: route.id,
          sourceHydraulicRouteRevision: Math.max(1, Number(route.revision) || 1),
          sourceConfigurationKey: route.sourceConfigurationKey,
          operationParameters: {
            profile: { id: profileEntityId },
            profileEntityId,
            sourceSketchId: profileSketchId,
            path: route.centerline.map(point => ({ ...point })),
            sectionProfile2D,
            sectionFrameSign: 1,
            ruled: false,
            sourceHydraulicRouteId: route.id,
            sourceHydraulicRouteRevision: Math.max(1, Number(route.revision) || 1),
            sourceConfigurationKey: route.sourceConfigurationKey,
          },
          partSnapshot: snapshot,
        },
        createdAt: priorFeature?.createdAt || now,
        status: "active",
      });
      generatedParts.push(snapshot);
    }
  }

  if (!priorFeatures.length && !priorSketchIds.size && !generatedFeatures.length) return project;
  const retainedSketches = (project.sketches || []).filter(sketch => !priorSketchIds.has(sketch.id));
  const retainedFeatures = (project.featureHistory || []).filter(feature => !priorFeatures.some(prior => prior.id === feature.id));
  const retainedParts = project.additionalParts.map(part => priorOutputIds.has(part.id)
    ? { ...part, occtMesh: undefined, geometryStatus: "stale" as const, geometryProvenance: undefined }
    : part).filter(part => !priorOutputIds.has(part.id));
  const baseProject = { ...project, featureHistory: retainedFeatures, additionalParts: retainedParts };
  const withSketches = updateEngineeringSketches(baseProject, [...retainedSketches, ...generatedSketches]);
  const featuresWithCurrentRevisions = generatedFeatures.map(feature => ({
    ...feature,
    sourceSketchRevisions: Object.fromEntries((feature.sourceSketchIds || []).map(id => [
      id,
      Math.max(1, Number(withSketches.sketches?.find(sketch => sketch.id === id)?.revision) || 1),
    ])),
  }));
  return {
    ...withSketches,
    featureHistory: [...(withSketches.featureHistory || []), ...featuresWithCurrentRevisions],
    additionalParts: [...withSketches.additionalParts, ...generatedParts],
  };
}

function synchronizeEscalatorGuideRailSweepFeatures(
  project: EngineeringProjectModel,
  definition: EscalatorTrackDefinition,
): EngineeringProjectModel {
  const profile = definition.guideRailProfileMm;
  const rollerDiameter = definition.rollerDiameterMm;
  const clearance = definition.rollerRailClearanceMm;
  if (!definition.generateFromSprocketCenters || !profile || rollerDiameter === undefined || clearance === undefined) return project;
  const pose = solveEscalatorChainPose(definition, 0);
  const track = pose.sprocketTrackGeometry;
  if (!track) return project;
  const sides = ["left", "right"] as const;
  const generatedSketchIds = sides.flatMap(side => [
    "escalator-guide-rail-profile-" + side,
    "escalator-guide-rail-main-path-" + side,
    "escalator-guide-rail-bridge-profile-" + side,
    "escalator-guide-rail-bridge-path-" + side,
  ]);
  const generatedFeatureIds = sides.flatMap(side => [
    "escalator-guide-rail-main-sweep-" + side,
    "escalator-guide-rail-bridge-sweep-" + side,
    "escalator-guide-rail-fuse-" + side,
  ]);
  const generatedSketches: CadSketch[] = [];
  const generatedFeatures: EngineeringFeatureRecord[] = [];
  const now = new Date().toISOString();
  for (const side of sides) {
    const path = track.guideRailCenterlines[side];
    if (path.length < 4 || Math.hypot(path[0].x - path[path.length - 1].x, path[0].y - path[path.length - 1].y, path[0].z - path[path.length - 1].z) > 1e-6) {
      throw new Error("The " + side + " guide-rail source path must be a closed, explicitly repeated polyline.");
    }
    const centerY = path[0].y;
    const runningSurfaceZ = path[0].z - rollerDiameter / 2 - clearance;
    const bottomZ = runningSurfaceZ - profile.webHeightMm;
    const profilePoints = [
      { x: centerY - profile.baseWidthMm / 2, y: bottomZ },
      { x: centerY + profile.baseWidthMm / 2, y: bottomZ },
      { x: centerY + profile.baseWidthMm / 2, y: bottomZ + profile.baseThicknessMm },
      { x: centerY + profile.webWidthMm / 2, y: bottomZ + profile.baseThicknessMm },
      { x: centerY + profile.webWidthMm / 2, y: runningSurfaceZ },
      { x: centerY - profile.webWidthMm / 2, y: runningSurfaceZ },
      { x: centerY - profile.webWidthMm / 2, y: bottomZ + profile.baseThicknessMm },
      { x: centerY - profile.baseWidthMm / 2, y: bottomZ + profile.baseThicknessMm },
    ];
    const spineOffsetMm = rollerDiameter / 2 + clearance + profile.webHeightMm / 2;
    const spineCenterZ = runningSurfaceZ - profile.webHeightMm / 2;
    const sectionProfile2D = profilePoints.map(point => ({ x: point.x - centerY, y: point.y - spineCenterZ }));
    const bridgeSectionProfile2D = [...sectionProfile2D].reverse();
    const bridgeProfilePoints = [...profilePoints].reverse();
    const firstDx = path[1].x - path[0].x, firstDz = path[1].z - path[0].z;
    const firstLength = Math.hypot(firstDx, firstDz);
    if (firstLength <= 1e-8 || Math.abs(firstDz / firstLength) > 1e-6) {
      throw new Error("The current YZ sweep section requires the guide-rail upper straight to start parallel to the X axis.");
    }
    const tangentX = firstDx / firstLength, tangentZ = firstDz / firstLength;
    const gapMm = Math.min(5, Math.max(2, definition.chainPitchMm * 0.05));
    const overlapMm = 0.25;
    const mainPathBase = [
      { ...path[0], x: path[0].x + tangentX * gapMm, z: path[0].z + tangentZ * gapMm },
      ...path.slice(1),
    ];
    const mainSpinePath = mainPathBase.map((point, index) => {
      const previous = index === 0 ? point : mainPathBase[index - 1];
      const next = index === mainPathBase.length - 1 ? point : mainPathBase[index + 1];
      const tx = index === 0 ? next.x - point.x : index === mainPathBase.length - 1 ? point.x - previous.x : next.x - previous.x;
      const tz = index === 0 ? next.z - point.z : index === mainPathBase.length - 1 ? point.z - previous.z : next.z - previous.z;
      const length = Math.hypot(tx, tz);
      if (length <= 1e-8) throw new Error("The guide-rail main sweep path contains a degenerate tangent.");
      return { ...point, x: point.x + (tz / length) * spineOffsetMm, z: point.z - (tx / length) * spineOffsetMm };
    });
    const mainProfileSketchId = "escalator-guide-rail-profile-" + side;
    const mainProfileEntityId = "escalator-guide-rail-profile-contour-" + side;
    const mainPathSketchId = "escalator-guide-rail-main-path-" + side;
    const mainPathEntityId = "escalator-guide-rail-main-centerline-" + side;
    const bridgeProfileSketchId = "escalator-guide-rail-bridge-profile-" + side;
    const bridgeProfileEntityId = "escalator-guide-rail-bridge-contour-" + side;
    const bridgePathSketchId = "escalator-guide-rail-bridge-path-" + side;
    const bridgePathEntityId = "escalator-guide-rail-bridge-centerline-" + side;
    const bridgeStart = {
      x: path[0].x - tangentX * overlapMm,
      y: centerY,
      z: path[0].z - tangentZ * overlapMm - tangentX * spineOffsetMm,
    };
    const bridgeEnd = {
      x: path[0].x + tangentX * (gapMm + overlapMm),
      y: centerY,
      z: path[0].z + tangentZ * (gapMm + overlapMm) - tangentX * spineOffsetMm,
    };
    generatedSketches.push(
      {
        id: mainProfileSketchId,
        name: "Continuous " + side + " guide rail · main T-section profile",
        plane: "YZ",
        offsetMm: mainSpinePath[0].x,
        entities: [{ id: mainProfileEntityId, kind: "polyline", points: profilePoints, closed: true }],
        constraints: [],
      },
      {
        id: mainPathSketchId,
        name: "Continuous " + side + " guide rail · open main sweep path",
        plane: "XZ",
        offsetMm: centerY,
        entities: [{ id: mainPathEntityId, kind: "polyline", points: mainSpinePath.map(point => ({ x: point.x, y: point.z })), closed: false }],
        constraints: [],
      },
      {
        id: bridgeProfileSketchId,
        name: "Continuous " + side + " guide rail · seam bridge T-section profile",
        plane: "YZ",
        offsetMm: bridgeEnd.x,
        entities: [{ id: bridgeProfileEntityId, kind: "polyline", points: bridgeProfilePoints, closed: true }],
        constraints: [],
      },
      {
        id: bridgePathSketchId,
        name: "Continuous " + side + " guide rail · overlapping seam bridge path",
        plane: "XZ",
        offsetMm: centerY,
        entities: [{ id: bridgePathEntityId, kind: "polyline", points: [{ x: bridgeEnd.x, y: bridgeEnd.z }, { x: bridgeStart.x, y: bridgeStart.z }], closed: false }],
        constraints: [],
      },
    );
    const xs = path.map(point => point.x), zs = path.map(point => point.z);
    const bounds = {
      x: Math.min(...xs) - profile.webHeightMm,
      y: centerY - profile.baseWidthMm / 2,
      z: Math.min(...zs) - profile.webHeightMm,
      width: Math.max(...xs) - Math.min(...xs) + 2 * profile.webHeightMm,
      depth: profile.baseWidthMm,
      height: Math.max(...zs) - Math.min(...zs) + 2 * profile.webHeightMm,
    };
    const mainOutputId = "step-guide-rail-" + side + "-main-raw";
    const bridgeOutputId = "step-guide-rail-" + side + "-bridge-raw";
    const finalOutputId = "step-guide-rail-" + side + "-continuous";
    const snapshot = (id: string, name: string): EngineeringPart => ({
      id,
      kind: "track-rail",
      name,
      ...bounds,
      material: "internal parametric T-section construction BREP; not a released manufacturer rail",
      editable: false,
      assemblyPath: ["escalator", "step-chain", "guide-rails", side],
    });
    const mainSnapshot = snapshot(mainOutputId, "Internal " + side + " guide rail · main open sweep");
    const bridgeSnapshot = snapshot(bridgeOutputId, "Internal " + side + " guide rail · seam bridge sweep");
    const finalSnapshot: EngineeringPart = {
      ...snapshot(finalOutputId, "Continuous " + side + " guide rail · fused OCCT T-section"),
      material: "parametric T-section; manufacturer-specific rail profile not yet sourced",
    };
    const priorFeature = (id: string) => (project.featureHistory || []).find(feature => feature.id === id);
    const revisions = (ids: string[]) => Object.fromEntries(ids.map(id => [
      id,
      Math.max(1, Number(project.sketches?.find(sketch => sketch.id === id)?.revision) || 1),
    ]));
    const sweepFeature = (
      id: string,
      outputPartId: string,
      label: string,
      profileEntityId: string,
      profileSketchId: string,
      pathSketchId: string,
      pathEntityId: string,
      partSnapshot: EngineeringPart,
      sectionProfile: Array<{ x: number; y: number }>,
      sectionFrameSign: 1 | -1,
    ): EngineeringFeatureRecord => ({
      id,
      operation: "sweep-solid",
      label,
      outputPartId,
      inputPartIds: [],
      sourceSketchIds: [profileSketchId, pathSketchId],
      sourceSketchRevisions: revisions([profileSketchId, pathSketchId]),
      parameters: {
        recordVersion: 1,
        workerType: "sweep-solid",
        sourceSketchId: profileSketchId,
        operationParameters: { profile: { id: profileEntityId }, profileEntityId, pathSketchId, pathEntityId, sectionProfile2D: sectionProfile, sectionFrameSign, ruled: true },
        partSnapshot,
      },
      createdAt: priorFeature(id)?.createdAt || now,
      status: "active",
    });
    generatedFeatures.push(
      sweepFeature("escalator-guide-rail-main-sweep-" + side, mainOutputId, "Main " + side + " guide rail · open OCCT section loft", mainProfileEntityId, mainProfileSketchId, mainPathSketchId, mainPathEntityId, mainSnapshot, sectionProfile2D, 1),
      sweepFeature("escalator-guide-rail-bridge-sweep-" + side, bridgeOutputId, "Bridge " + side + " guide rail seam · overlapping OCCT section loft", bridgeProfileEntityId, bridgeProfileSketchId, bridgePathSketchId, bridgePathEntityId, bridgeSnapshot, bridgeSectionProfile2D, -1),
      {
        id: "escalator-guide-rail-fuse-" + side,
        operation: "boolean-op",
        label: "Fuse " + side + " guide rail main sweep and seam bridge into one solid",
        outputPartId: finalOutputId,
        inputPartIds: [mainOutputId, bridgeOutputId],
        sourceSketchIds: [],
        sourceSketchRevisions: {},
        parameters: {
          recordVersion: 1,
          workerType: "boolean-op",
          operationParameters: { operation: "fuse" },
          partSnapshot: finalSnapshot,
        },
        createdAt: priorFeature("escalator-guide-rail-fuse-" + side)?.createdAt || now,
        status: "active",
      },
    );
  }
  const retainedSketches = (project.sketches || []).filter(sketch => !generatedSketchIds.includes(sketch.id));
  const withSketches = updateEngineeringSketches(project, [...retainedSketches, ...generatedSketches]);
  const featuresWithCurrentRevisions = generatedFeatures.map(feature => ({
    ...feature,
    sourceSketchRevisions: Object.fromEntries((feature.sourceSketchIds || []).map(id => [
      id,
      Math.max(1, Number(withSketches.sketches?.find(sketch => sketch.id === id)?.revision) || 1),
    ])),
  }));
  return {
    ...withSketches,
    featureHistory: [
      ...(withSketches.featureHistory || []).filter(feature => !generatedFeatureIds.includes(feature.id)),
      ...featuresWithCurrentRevisions,
    ],
  };
}

export function updateEngineeringMechanism(project: EngineeringProjectModel, definition: ElevatorTractionDefinition | EscalatorTrackDefinition, driverValue: number): EngineeringProjectModel {
  if (project.equipmentType === "elevator" && definition.kind !== "elevator-traction") throw new Error("Elevator projects require an elevator traction mechanism definition.");
  if (project.equipmentType === "escalator" && definition.kind !== "escalator-chain") throw new Error("Escalator projects require an escalator chain mechanism definition.");
  if (!Number.isFinite(driverValue)) throw new Error("Mechanism driver value must be finite.");
  if (definition.kind === "elevator-traction") solveElevatorTractionPose(definition, driverValue);
  else solveEscalatorChainPose(definition, driverValue);
  const synchronized = definition.kind === "escalator-chain"
    ? synchronizeEscalatorGuideRailSweepFeatures(project, definition)
    : project;
  return synchronizeEngineeringMechanismAssemblies({ ...synchronized, mechanismDefinition: JSON.parse(JSON.stringify(definition)), mechanismDriverValue: driverValue, revision: synchronized.revision + 1, updatedAt: new Date().toISOString() });
}

/** Rebuild generated mechanism assemblies and evidence-gated joints from canonical derived geometry. */
export function synchronizeEngineeringMechanismAssemblies(project: EngineeringProjectModel): EngineeringProjectModel {
  const generatedPrefixes = ["door-mechanism::", "hydraulic-mini80x5::"];
  const retainedJoints = (project.joints || []).filter(joint => !generatedPrefixes.some(prefix => joint.id.startsWith(prefix)));
  const geometryProject = project.equipmentType === "elevator"
    ? { ...project, joints: retainedJoints, mechanismDefinition: undefined, mechanismDriverValue: undefined }
    : { ...project, joints: retainedJoints };
  const derived = deriveEngineeringProject(geometryProject);
  const records: NonNullable<EngineeringProjectModel["mechanismAssemblyRecords"]> = [];
  const generatedJoints: CadJoint[] = [];
  const blockedReasons: string[] = [];

  if (project.equipmentType === "elevator") {
    const doorParts = derived.parts.filter(part => Boolean(part.doorAssemblyId));
    const doorGroups = [...new Set(doorParts.map(part => part.doorAssemblyId as string))];
    for (const assemblyId of doorGroups) {
      const groupParts = derived.parts.filter(part => part.doorAssemblyId === assemblyId || part.id === assemblyId);
      const result = buildDoorMechanismAssembly(groupParts.filter(part => Boolean(part.doorAssemblyId)), 0);
      const record = result.assemblies[0] || {
        id: assemblyId, name: "Door assembly " + assemblyId,
        partIds: groupParts.map(part => part.id), evidenceState: "layout-envelope-unverified" as const,
      };
      const structuralJoints: CadJoint[] = groupParts.flatMap(child => {
        // Leaves are intentionally not fixed to their door envelope; their
        // slider definitions remain in the mechanism record and are driven as a pair.
        const parent = child.kind !== "door-leaf" && child.attachmentPartId ? groupParts.find(part => part.id === child.attachmentPartId) : undefined;
        return parent ? [{
          id: "door-mechanism::" + assemblyId + "::fixed::" + child.id,
          kind: "fixed" as const, parentPartId: parent.id, childPartId: child.id,
          offset: { x: child.x - parent.x, y: child.y - parent.y, z: child.z - parent.z }, axis: "z" as const,
        }] : [];
      });
      const doorJointMap = new Map([...structuralJoints, ...result.joints].map(joint => [joint.id, joint]));
      const persistedDoorJoints = [...doorJointMap.values()];
      records.push({ ...record, partIds: groupParts.map(part => part.id), jointDefinitions: persistedDoorJoints, motionStatus: result.status === "blocked" ? "blocked" : "review", blockedReason: result.reason, sourceRevision: project.revision });
      // Structural and paired-slider constraints are persisted with this mechanism
      // record. They are not injected into the generic solver until a synchronized
      // multi-leaf door driver is available.

      if (result.status === "blocked" && result.reason) blockedReasons.push(assemblyId + ": " + result.reason);
    }
    const jack = derived.mechanismGeometry?.hydraulicJack;
    if (jack) {
      const result = buildHydraulicJackAssembly(derived.parts, jack.strokeMm, 0);
      records.push(...result.assemblies.map(assembly => ({ ...assembly, jointDefinitions: result.joints, motionStatus: result.status === "blocked" ? "blocked" as const : "review" as const, blockedReason: result.reason, sourceRevision: project.revision })));
      generatedJoints.push(...result.joints);
      if (result.status === "blocked" && result.reason) blockedReasons.push("hydraulic-jack: " + result.reason);
    }
    if (project.mechanismDefinition?.kind === "elevator-traction") {
      const tractionDerived = deriveEngineeringProject(project);
      const tractionParts = new Map([
        ...tractionDerived.parts,
        ...(tractionDerived.elevatorCadModel?.parts || []),
      ].map(part => [part.id, part]));
      const corePartIds = [
        "shaft-main", "car-main", "counterweight-main", "traction-machine-main",
        "traction-sheave-drive", "traction-sheave-car", "traction-sheave-counterweight",
      ];
      const partIds = corePartIds.filter(id => tractionParts.has(id));
      const joints: CadJoint[] = [];
      const shaft = tractionParts.get("shaft-main");
      const addSlider = (partId: string, value: number) => {
        const child = tractionParts.get(partId);
        if (!shaft || !child) return;
        joints.push({
          id: "elevator-traction::main::slider::" + partId,
          kind: "slider", parentPartId: shaft.id, childPartId: child.id,
          offset: { x: child.x - shaft.x, y: child.y - shaft.y, z: child.z - shaft.z },
          childOffset: { x: 0, y: 0, z: 0 }, axis: "z", value, motionDriven: true,
        });
      };
      addSlider("car-main", tractionDerived.mechanismPose && "carDisplacementMm" in tractionDerived.mechanismPose ? tractionDerived.mechanismPose.carDisplacementMm : 0);
      addSlider("counterweight-main", tractionDerived.mechanismPose && "counterweightDisplacementMm" in tractionDerived.mechanismPose ? tractionDerived.mechanismPose.counterweightDisplacementMm : 0);
      const addFixed = (parentId: string, childId: string) => {
        const parent = tractionParts.get(parentId), child = tractionParts.get(childId);
        if (parent && child) joints.push({
          id: "elevator-traction::main::fixed::" + childId,
          kind: "fixed", parentPartId: parent.id, childPartId: child.id,
          offset: { x: child.x - parent.x, y: child.y - parent.y, z: child.z - parent.z },
          axis: "z",
        });
      };
      addFixed("traction-machine-main", "traction-sheave-drive");
      addFixed("car-main", "traction-sheave-car");
      addFixed("counterweight-main", "traction-sheave-counterweight");
      const reason = "حرکت طولی کابین و وزنه تعادل و مسیرهای طناب از مدل مرکزی بازسازی می‌شوند؛ اتصال‌های این اسمبلی فعلاً مرجع سینماتیکی هستند. شیار فلکه، مهار طناب، ترمز و هندسه ساخت باید با نقشه سازنده تأیید شوند.";
      records.push({
        id: "elevator-traction::main",
        name: "Traction drive, suspension and moving sheaves",
        partIds,
        jointDefinitions: joints,
        evidenceState: "centerline-only",
        motionStatus: "review",
        blockedReason: reason,
        sourceRevision: project.revision,
      });
      blockedReasons.push("elevator-traction: " + reason);
    }
  } else {
    const pose = derived.mechanismGeometry?.escalatorChain?.pose;
    if (pose) {
      const result = buildEscalatorChainAssembly(pose);
      records.push(...result.assemblies.map(assembly => ({ ...assembly, jointDefinitions: [], motionStatus: "review" as const, blockedReason: "Plate profiles, bush/roller fits, pin hinge constraints, step attachments and sprocket tooth geometry/contact remain unverified; only C-13T pin maximum envelopes are present.", sourceRevision: project.revision })));
      blockedReasons.push("escalator-chain: pitch-loop motion and C-13T pin maximum envelopes are available; plate/bush/roller geometry, step attachments, pin hinge constraints and sprocket tooth contact remain blocked pending matching manufacturer drawings/CAD.");
    }
  }
  return {
    ...project,
    joints: [...retainedJoints, ...generatedJoints],
    mechanismAssemblyRecords: records,
    mechanismAssemblySourceRevision: project.revision,
    mechanismAssemblyBlockedReasons: blockedReasons,
  };
}

export function updateEngineeringMotionSettings(project: EngineeringProjectModel, settings: CadMotionDriverSettings): EngineeringProjectModel {
  if (typeof settings.driverJointId !== "string" || !Number.isFinite(settings.from) || !Number.isFinite(settings.to) || !Number.isInteger(settings.frameCount) || settings.frameCount < 2 || settings.frameCount > 180 || !["spatial","planar"].includes(settings.mode)) throw new Error("تنظیمات محرک حرکت یا تعداد فریم معتبر نیست.");
  return { ...project, assemblyMotionSettings: { ...settings }, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringToleranceStacks(project: EngineeringProjectModel, stacks: EngineeringToleranceStack[]): EngineeringProjectModel {
  const ids = stacks.map(stack => String(stack.id || "").trim());
  if (ids.some(id => !id) || new Set(ids).size !== ids.length) throw new Error("شناسه زنجیره‌های تلرانس باید یکتا و غیرخالی باشد.");
  for (const stack of stacks) {
    if (!String(stack.name || "").trim()) throw new Error("نام زنجیره تلرانس الزامی است.");
    if (!Array.isArray(stack.dimensions) || stack.dimensions.length === 0) throw new Error("هر زنجیره تلرانس باید حداقل یک بُعد داشته باشد.");
    evaluateToleranceStack(stack.dimensions);
  }
  return { ...project, toleranceStacks: stacks.map(stack => ({ ...stack, dimensions: stack.dimensions.map(dimension => ({ ...dimension })) })), revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringToleranceSettings(project: EngineeringProjectModel, settings: CadAssemblyToleranceSettings): EngineeringProjectModel {
  if (![settings.meshBroadphaseMm,settings.occtDistanceMm,settings.occtVolumeMm3].every(Number.isFinite) || settings.meshBroadphaseMm < 0 || settings.meshBroadphaseMm > 10 || settings.occtDistanceMm <= 0 || settings.occtDistanceMm > 10 || settings.occtVolumeMm3 < 0 || settings.occtVolumeMm3 > 1000000 || !Number.isInteger(settings.exactMotionSamples) || settings.exactMotionSamples < 2 || settings.exactMotionSamples > 24) throw new Error("تلرانس‌های مونتاژ یا تعداد نمونه‌های مسیر خارج از محدوده مجاز است.");
  return { ...project, assemblyToleranceSettings: { ...settings }, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringFeatureOutputs(project: EngineeringProjectModel, parts: EngineeringPart[], rebuiltFeatureIds: string[] = []): EngineeringProjectModel {
  const outputIds = new Set((project.featureHistory || []).map(feature => feature.outputPartId).filter((id): id is string => Boolean(id)));
  const rebuilt = new Set(rebuiltFeatureIds);
  const staleOutputIds = new Set((project.featureHistory || []).filter(feature => feature.outputPartId && !rebuilt.has(feature.id) && project.additionalParts.some(part => part.id === feature.outputPartId && part.geometryStatus === "stale")).map(feature => feature.outputPartId as string));
  const byId = new Map(parts.map(part => [part.id, staleOutputIds.has(part.id) ? { ...part, occtMesh: undefined, geometryStatus: "stale" as const, geometryProvenance: undefined } : part]));
  const existingIds = new Set(project.additionalParts.map(part => part.id));
  const nextRevision = project.revision + 1;
  const featureHistory = (project.featureHistory || []).map(feature => {
    if (!rebuilt.has(feature.id)) return feature;
    const stored = feature.parameters || {};
    const operationParameters = (stored.operationParameters && typeof stored.operationParameters === "object" ? stored.operationParameters : {}) as Record<string,unknown>;
    const sectionIds = Array.isArray(operationParameters.sectionSketchIds) ? operationParameters.sectionSketchIds.map(String) : [];
    const ids = [...new Set([...(feature.sourceSketchIds || []), String(stored.sourceSketchId || operationParameters.sourceSketchId || "").trim(), ...sectionIds, String(operationParameters.pathSketchId || "").trim()].filter(Boolean))];
    const sourceSketchRevisions = Object.fromEntries(ids.map(id => [id, project.sketches?.find(sketch => sketch.id === id)?.revision || 1]));
    let nextParameters = stored;
    if (feature.outputPartId) {
      const output = byId.get(feature.outputPartId);
      if (output) {
        const geometryProvenance = { featureId: feature.id, sourceProjectRevision: project.revision, committedProjectRevision: nextRevision, sourceSketchRevisions };
        const committedOutput = { ...output, geometryStatus: "current" as const, geometryProvenance };
        byId.set(feature.outputPartId, committedOutput);
        nextParameters = { ...stored, partSnapshot: JSON.parse(JSON.stringify(committedOutput)) };
      }
    }
    return { ...feature, sourceSketchIds: ids, sourceSketchRevisions, parameters: nextParameters };
  });
  const additionalParts = project.additionalParts.map(part => byId.get(part.id) || part);
  for (const [partId, part] of byId) if (outputIds.has(partId) && !existingIds.has(partId)) additionalParts.push(part);
  return { ...project, additionalParts, featureHistory, revision: nextRevision, updatedAt: new Date().toISOString() };
}
export function updateEngineeringParts(project: EngineeringProjectModel, parts: EngineeringPart[]): EngineeringProjectModel {
  const baseIds = new Set(parts.filter(part => !project.additionalParts.some(extra => extra.id === part.id)).map(part => part.id));
  const additionalIds = new Set(project.additionalParts.map(part => part.id));
  const partOverrides = { ...project.partOverrides };
  for (const part of parts) {
    if (!additionalIds.has(part.id) && baseIds.has(part.id)) {
      const { id, ...patch } = part;
      partOverrides[id] = patch;
    }
  }
  return synchronizeEngineeringMechanismAssemblies({ ...project, partOverrides, additionalParts: parts.filter(part => additionalIds.has(part.id)), revision: project.revision + 1, updatedAt: new Date().toISOString() });
}

export function updateEngineeringProjectName(project: EngineeringProjectModel, name: string): EngineeringProjectModel {
  return { ...project, name, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function touchEngineeringProject(project: EngineeringProjectModel): EngineeringProjectModel {
  return { ...project, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function updateEngineeringPart(project: EngineeringProjectModel, partId: string, patch: Partial<EngineeringPart>): EngineeringProjectModel {
  const existing = project.additionalParts.find(part => part.id === partId);
  const updated = existing
    ? { ...project, additionalParts: project.additionalParts.map(part => part.id === partId ? { ...part, ...patch } : part), revision: project.revision + 1, updatedAt: new Date().toISOString() }
    : { ...project, partOverrides: { ...project.partOverrides, [partId]: { ...project.partOverrides[partId], ...patch } }, revision: project.revision + 1, updatedAt: new Date().toISOString() };
  return synchronizeEngineeringMechanismAssemblies(updated);
}

export function addEngineeringPart(project: EngineeringProjectModel, part: EngineeringPart): EngineeringProjectModel {
  const now = new Date().toISOString();
  const featureId = makeId();
  const sourcePartMap = part.sourcePartIds?.length ? new Map(deriveEngineeringProject(project).parts.map(source => [source.id, source])) : new Map<string, EngineeringPart>();
  const topologySources = (part.sourcePartIds || []).map(sourcePartId => ({ partId: sourcePartId, identity: sourcePartMap.get(sourcePartId)?.occtMesh?.topologyIdentity }));
  const normalizedPart: EngineeringPart = part.occtMesh?.topologyIdentity ? { ...part, occtMesh: { ...part.occtMesh, topologyIdentity: reconcilePersistentTopologyNames(part.id, undefined, part.occtMesh.topologyIdentity, part.occtMesh.topologyEvolution, featureId, topologySources) } } : part;
  const workerType = normalizedPart.occtFeature?.workerType || (normalizedPart.occtMesh?.brep && normalizedPart.cadGeometry ? "build-sketch-solid" : normalizedPart.featureOperation || normalizedPart.cadGeometry?.kind || "create");
  const operationParameters = normalizedPart.occtFeature?.parameters || (normalizedPart.cadGeometry ? { operation: normalizedPart.cadGeometry.kind, depthMm: normalizedPart.cadGeometry.depthMm, revolveAngleDeg: normalizedPart.cadGeometry.revolveAngleDeg, sourceSketchId: normalizedPart.cadGeometry.sourceSketchId, sketchDefinition: normalizedPart.cadGeometry } : {});
  const sectionSketchIds = Array.isArray((operationParameters as Record<string,unknown>).sectionSketchIds) ? (operationParameters as Record<string,unknown>).sectionSketchIds as string[] : [];
  const pathSketchId = typeof (operationParameters as Record<string,unknown>).pathSketchId === "string" ? (operationParameters as Record<string,unknown>).pathSketchId as string : undefined;
  const sourceSketchIds = [...new Set([normalizedPart.occtFeature?.sourceSketchId || normalizedPart.cadGeometry?.sourceSketchId, ...sectionSketchIds, pathSketchId].filter((id): id is string => typeof id === "string" && Boolean(id)))];
  const sourceSketchRevisions = Object.fromEntries(sourceSketchIds.map(id => [id, project.sketches?.find(sketch => sketch.id === id)?.revision || 1]));
  const feature: EngineeringFeatureRecord = { id: featureId, operation: workerType, label: normalizedPart.name, outputPartId: normalizedPart.id, inputPartIds: normalizedPart.sourcePartIds || [], sourceSketchIds, sourceSketchRevisions, parameters: { recordVersion: 1, workerType, operationParameters, sourceSketchId: normalizedPart.occtFeature?.sourceSketchId || normalizedPart.cadGeometry?.sourceSketchId, partSnapshot: JSON.parse(JSON.stringify(normalizedPart)), sourcePartIds: [...(normalizedPart.sourcePartIds || [])] }, createdAt: now, status: "active" };
  return { ...project, additionalParts: [...project.additionalParts, normalizedPart], featureHistory: [...(project.featureHistory || []), feature], revision: project.revision + 1, updatedAt: now };
}

export function updateEngineeringFeatureLabel(project: EngineeringProjectModel, featureId: string, label: string): EngineeringProjectModel {
  const cleanLabel = label.trim();
  if (!cleanLabel) return project;
  return { ...project, featureHistory: (project.featureHistory || []).map(feature => feature.id === featureId ? { ...feature, label: cleanLabel } : feature), revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function toggleEngineeringFeature(project: EngineeringProjectModel, featureId: string): EngineeringProjectModel {
  const now = new Date().toISOString();
  return { ...project, featureHistory: (project.featureHistory || []).map(feature => feature.id === featureId ? { ...feature, status: feature.status === "suppressed" ? "active" as const : "suppressed" as const } : feature), revision: project.revision + 1, updatedAt: now };
}

export function removeEngineeringPart(project: EngineeringProjectModel, partId: string): EngineeringProjectModel {
  const now = new Date().toISOString();
  return { ...project, additionalParts: project.additionalParts.filter(part => part.id !== partId), featureHistory: (project.featureHistory || []).map(feature => feature.outputPartId === partId ? { ...feature, status: "removed" as const } : feature), revision: project.revision + 1, updatedAt: now };
}


export function auditEngineeringEquipmentGroup(parts: EngineeringPart[], group: EngineeringEquipmentGroup, parameters: LiftDesignInput, paths: CadPath[] = []): EngineeringEquipmentGroupAudit {
  const findings: string[] = [];
  const interferencePairs: Array<{firstPartId:string;secondPartId:string}> = [];
  if (group.count <= 1) return {status:"not-applicable",instanceCount:group.count,axis:group.axis,configuredClearSpacingMm:group.clearSpacingMm,minimumMeasuredShaftGapMm:null,minimumMeasuredCabinGapMm:null,minimumMeasuredEquipmentClearanceMm:null,movementPathEnvelopeChecks:0,movementPathPotentialInterferences:0,interferencePairs,findings:["گروه چندآسانسوره تعریف نشده است."],maintenanceAccessConfiguredInstances:0,maintenanceAccessRequiredInstances:0};
  const members = Array.from({length:group.count},(_,index)=>{
    const instance=index+1;
    const memberParts=parts.filter(part=>instance===1?!part.groupId:part.groupIndex===instance);
    return {instance,parts:memberParts,shaft:memberParts.find(part=>part.id===(instance===1?"shaft-main":"shaft-main--group-"+instance)),car:memberParts.find(part=>part.id===(instance===1?"car-main":"car-main--group-"+instance))};
  });
  const missingShafts=members.filter(member=>!member.shaft);
  if(missingShafts.length)findings.push("پاکت چاه برای دستگاه‌های گروه "+missingShafts.map(item=>item.instance).join("، ")+" موجود نیست.");
  const gaps:number[]=[];
  const cabinGaps:number[]=[];
  let minimumEquipmentClearance=Number.POSITIVE_INFINITY;
  for(let index=0;index<members.length-1;index++){
    const first=members[index].shaft,second=members[index+1].shaft;
    if(!first||!second)continue;
    const gap=group.axis==="x"?second.x-(first.x+first.width):second.y-(first.y+first.depth);
    gaps.push(gap);
    if(gap<-1e-6)findings.push("پاکت چاه آسانسورهای "+members[index].instance+" و "+members[index+1].instance+" روی محور "+group.axis.toUpperCase()+" هم‌پوشانی دارد.");
    if(Math.abs(gap-group.clearSpacingMm)>1e-4)findings.push("فاصله واقعی چاه‌های مجاور با فاصله آزاد تعریف‌شده گروه یکسان نیست.");
    const firstCar=members[index].car,secondCar=members[index+1].car;
    if(firstCar&&secondCar){const carGap=group.axis==="x"?secondCar.x-(firstCar.x+firstCar.width):secondCar.y-(firstCar.y+firstCar.depth);cabinGaps.push(carGap);if(carGap<0)findings.push("پاکت کابین‌های مجاور در گروه روی محور انتخاب‌شده هم‌پوشانی دارد.");}
  }
  for(let firstIndex=0;firstIndex<members.length;firstIndex++)for(let secondIndex=firstIndex+1;secondIndex<members.length;secondIndex++){
    for(const first of members[firstIndex].parts){
      if(first.kind==="shaft")continue;
      for(const second of members[secondIndex].parts){
        if(second.kind==="shaft")continue;
        const dx=Math.max(0,first.x-(second.x+second.width),second.x-(first.x+first.width));
        const dy=Math.max(0,first.y-(second.y+second.depth),second.y-(first.y+first.depth));
        const dz=Math.max(0,first.z-(second.z+second.height),second.z-(first.z+first.height));
        minimumEquipmentClearance=Math.min(minimumEquipmentClearance,Math.hypot(dx,dy,dz));
        const overlap=dx===0&&dy===0&&dz===0&&first.x<second.x+second.width-1e-7&&first.x+first.width>second.x+1e-7&&first.y<second.y+second.depth-1e-7&&first.y+first.depth>second.y+1e-7&&first.z<second.z+second.height-1e-7&&first.z+first.height>second.z+1e-7;
        if(overlap&&interferencePairs.length<100)interferencePairs.push({firstPartId:first.id,secondPartId:second.id});
      }
    }
  }
  if(interferencePairs.length)findings.push("تداخل حجمی بین تجهیزات دو یا چند دستگاه گروهی شناسایی شد؛ شناسه قطعات در گزارش ممیزی ثبت شده است.");

  let movementPathEnvelopeChecks=0,movementPathPotentialInterferences=0;
  for(const path of paths){
    if(path.points.length<2)continue;
    const instanceMatch=path.id.match(/--group-(\d+)$/),instance=instanceMatch?Number(instanceMatch[1]):1;
    const owner=members.find(member=>member.instance===instance);
    if(!owner)continue;
    const radius=path.diameterMm/2;
    const pathBox={x:Math.min(...path.points.map(point=>point.x))-radius,y:Math.min(...path.points.map(point=>point.y))-radius,z:Math.min(...path.points.map(point=>point.z))-radius,width:Math.max(...path.points.map(point=>point.x))-Math.min(...path.points.map(point=>point.x))+2*radius,depth:Math.max(...path.points.map(point=>point.y))-Math.min(...path.points.map(point=>point.y))+2*radius,height:Math.max(...path.points.map(point=>point.z))-Math.min(...path.points.map(point=>point.z))+2*radius};
    for(const other of members.filter(member=>member.instance!==instance))for(const part of other.parts.filter(item=>item.kind!=="shaft")){
      movementPathEnvelopeChecks++;
      const overlap=pathBox.x<part.x+part.width&&pathBox.x+pathBox.width>part.x&&pathBox.y<part.y+part.depth&&pathBox.y+pathBox.depth>part.y&&pathBox.z<part.z+part.height&&pathBox.z+pathBox.height>part.z;
      if(overlap)movementPathPotentialInterferences++;
    }
  }
  if(movementPathPotentialInterferences)findings.push("پاکت محافظه‌کارانه مسیر طناب/حرکت احتمال نزدیکی به تجهیزات دستگاه دیگر را نشان می‌دهد؛ بررسی دقیق segment-to-solid لازم است.");
  const accessConfigured=members.filter(member=>member.parts.some(part=>part.kind==="maintenance-access"||part.kind==="machine-maintenance-platform")&&member.parts.some(part=>part.kind==="machine-extraction-path"||part.kind==="machine-vertical-extraction-path")).length;
  if(accessConfigured!==group.count)findings.push("دسترسی تعمیراتی و مسیر بیرون‌آوری برای همه دستگاه‌های گروه تعریف نشده است؛ فقط "+accessConfigured+" از "+group.count+" دستگاه دارای هر دو پاکت هستند.");
  const sweptCars=members.filter(member=>member.car).map(member=>({instance:member.instance,car:member.car as EngineeringPart,box:{x:(member.car as EngineeringPart).x,y:(member.car as EngineeringPart).y,z:0,width:(member.car as EngineeringPart).width,depth:(member.car as EngineeringPart).depth,height:parameters.travelMm+(member.car as EngineeringPart).height}}));
  for(let i=0;i<sweptCars.length;i++)for(let j=i+1;j<sweptCars.length;j++){
    const a=sweptCars[i].box,b=sweptCars[j].box;
    if(a.x<b.x+b.width-1e-7&&a.x+a.width>b.x+1e-7&&a.y<b.y+b.depth-1e-7&&a.y+a.depth>b.y+1e-7&&a.z<b.z+b.height-1e-7&&a.z+a.height>b.z+1e-7)
      findings.push("پاکت جاروب‌شده کل کورس کابین‌های "+sweptCars[i].instance+" و "+sweptCars[j].instance+" هم‌پوشانی دارد.");
  }
  const blocked=missingShafts.length>0||findings.some(item=>item.includes("هم‌پوشانی")||item.includes("تداخل حجمی"));
  const review=findings.length>0;
  return {status:blocked?"blocked":review?"review-required":"clear",instanceCount:group.count,axis:group.axis,configuredClearSpacingMm:group.clearSpacingMm,minimumMeasuredShaftGapMm:gaps.length?Math.min(...gaps):null,minimumMeasuredCabinGapMm:cabinGaps.length?Math.min(...cabinGaps):null,minimumMeasuredEquipmentClearanceMm:Number.isFinite(minimumEquipmentClearance)?minimumEquipmentClearance:null,movementPathEnvelopeChecks,movementPathPotentialInterferences,interferencePairs,findings,maintenanceAccessConfiguredInstances:accessConfigured,maintenanceAccessRequiredInstances:group.count};
}

export function deriveEngineeringProject(project: EngineeringProjectModel, anchorPartId?: string): EngineeringDerivedModel {
  const suppressedPartIds = new Set((project.featureHistory || []).filter(feature => feature.status === "suppressed" && feature.outputPartId).map(feature => feature.outputPartId as string));
  const continuousRailSweepsCurrent = (["left","right"] as const).every(side =>
    project.additionalParts.some(part => part.id === "step-guide-rail-" + side + "-continuous" && part.geometryStatus === "current" && Boolean(part.occtMesh?.brep))
  );
  const internalRailSweepOutputIds = new Set((["left","right"] as const).flatMap(side => [
    "step-guide-rail-" + side + "-main-raw",
    "step-guide-rail-" + side + "-bridge-raw",
  ]));
  const activeAdditionalParts = project.additionalParts.filter(part =>
    part.geometryStatus !== "stale" && !suppressedPartIds.has(part.id) && !(continuousRailSweepsCurrent && internalRailSweepOutputIds.has(part.id))
  );
  if (project.equipmentType === "elevator") {
    const parameters = resolveProjectParameterValues(project) as LiftDesignInput;
    const calculation = liftDesignEngine(parameters, project.analysisInputs?.accelerationMs2 ?? DEFAULT_TRACTION_ACCELERATION_MS2);
    const mechanismPose = project.mechanismDefinition?.kind === "elevator-traction" && Number.isFinite(project.mechanismDriverValue)
      ? solveElevatorTractionPose(project.mechanismDefinition, project.mechanismDriverValue as number)
      : undefined;
    // Rebuild every rope tangent/contact from the actual current moving-pulley
    // centers. Translating an old sampled arc would leave its tangent legs stale.
    const baseCadModel = buildLiftCadModel(parameters, project.revision, mechanismPose);
    // Door components are already generated from the same resolved parameter set by
    // buildLiftCadModel. Keep their assembly membership explicit in the central result.
    const doorAssemblyIds = [...new Set(baseCadModel.parts
      .filter(part => part.kind === "door" || part.kind === "landing-door")
      .map(part => part.doorAssemblyId || part.id))];
    const doorAssemblies = doorAssemblyIds.map(assemblyId => ({
      assemblyId,
      partIds: baseCadModel.parts.filter(part => part.doorAssemblyId === assemblyId || part.id === assemblyId).map(part => part.id),
      geometryStatus: "layout-envelope-unverified" as const,
    }));
    // Hydronic geometry is rebuilt from the central resolved parameters on every
    // derive. Only the documented plunger family is reconstructed; unresolved
    // ports remain unresolved and no hose geometry is fabricated.
    const hydraulicJack = parameters.drive === "hydraulic" && parameters.hydraulicCylinderConstruction === "plunger"
      ? buildHydronicMini80x5Geometry(parameters) : null;
    const hydraulicJackParts: EngineeringPart[] = hydraulicJack ? hydraulicJack.features
      .filter(feature => feature.kind !== "mounting-hole" && feature.kind !== "center-hole")
      .map(feature => {
        const d = feature.dimensions;
        const diameter = d.outerDiameterMm ?? d.diameterMm ?? d.outerDiameterMm;
        const width = feature.kind === "foot-plate" ? d.lengthMm : diameter;
        const depth = feature.kind === "foot-plate" ? d.widthMm : diameter;
        const height = feature.kind === "cylinder" ? d.drawingOverallLengthMm : feature.kind === "ram" ? d.strokeMm : feature.kind === "head" ? d.heightMm : d.thicknessMm;
        return {
          id: "hydraulic-" + feature.id, kind: feature.kind === "foot-plate" ? "hydraulic-footplate" : "hydraulic-" + feature.kind,
          name: "Hydronic MINI 80x5 · " + feature.kind,
          x: feature.origin.x - width / 2, y: feature.origin.y - depth / 2, z: feature.origin.z,
          width, depth, height, material: "manufacturer-dimensioned-reconstruction-envelope",
          editable: false, manufacturer: hydraulicJack.manufacturer, manufacturerPartNumber: hydraulicJack.designation,
          sourceReference: hydraulicJack.sourceDocument + " " + hydraulicJack.sourceRevision + " · " + hydraulicJack.sourceDate,
          description: "بازسازی اندازه‌گذاری‌شده؛ بدون B-rep ساخت و با پورت فشار حل‌نشده.",
          attachmentPartId: feature.kind === "ram" ? "hydraulic-mini80x5-cylinder-shell" : feature.kind === "head" ? "hydraulic-mini80x5-ram" : feature.kind === "foot-plate" ? "hydraulic-mini80x5-cylinder-shell" : "shaft-main", assemblyPath: ["elevator", "hydraulic-jack", feature.kind],
          geometryStatus: "layout-envelope-unverified" as const,
        };
      }) : [];
    const unconstrainedParts: EngineeringPart[] = [
      ...baseCadModel.parts.map((part: CadPart) => ({ ...part, ...project.partOverrides[part.id] })),
      ...hydraulicJackParts,
      ...activeAdditionalParts,
    ];
    const solvedParts = solveAssemblyKinematics(refreshSketchDrivenParts(solveCadConstraints(unconstrainedParts, project.constraints || []), project.sketches || []), project.joints || [], anchorPartId).parts;
    const baseSolvedParts = mechanismPose ? solvedParts.map(part =>
      part.id === "car-main" || part.id === "door-main" ? { ...part, z: mechanismPose.carZMm } :
      part.id === "counterweight-main" ? { ...part, z: mechanismPose.counterweightZMm } : part
    ) : solvedParts;
    const group = project.equipmentGroup || { count: 1, clearSpacingMm: 0, axis: "x" as const };
    const groupPitch = (group.axis === "x" ? parameters.shaftWidthMm : parameters.shaftDepthMm) + group.clearSpacingMm;
    const groupClones: EngineeringPart[] = [];
    const clonedPaths = (baseCadModel.paths || []).flatMap(path => Array.from({ length: Math.max(0, group.count - 1) }, (_, index) => {
      const instance = index + 2, offset = groupPitch * (instance - 1);
      const shift = (point: {x:number;y:number;z:number}) => ({ ...point, [group.axis]: point[group.axis] + offset });
      return {
        ...path,
        id: path.id + "--group-" + instance,
        points: path.points.map(shift),
        startAnchorId: path.startAnchorId ? path.startAnchorId + "--group-" + instance : undefined,
        endAnchorId: path.endAnchorId ? path.endAnchorId + "--group-" + instance : undefined,
        movingPulleyPartIds: path.movingPulleyPartIds?.map(id => id + "--group-" + instance),
        pulleyContactZones: path.pulleyContactZones?.map(zone => ({ ...zone, bodyPartId: zone.bodyPartId + "--group-" + instance, center: shift(zone.center) })),
      };
    }));
    for (let instance = 2; instance <= group.count; instance++) {
      const offset = groupPitch * (instance - 1);
      for (const part of baseSolvedParts) {
        groupClones.push({
          ...part,
          id: part.id + "--group-" + instance,
          name: "آسانسور " + instance + " · " + part.name,
          [group.axis]: part[group.axis] + offset,
          featureOperation: "equipment-group-instance",
          sourcePartIds: [part.id],
          attachmentPartId: part.attachmentPartId ? part.attachmentPartId + "--group-" + instance : undefined,
          doorAssemblyId: part.doorAssemblyId ? part.doorAssemblyId + "--group-" + instance : undefined,
          groupId: "elevator-group",
          groupIndex: instance,
          assemblyPath: [...(part.assemblyPath || []), "group-" + instance],
        });
      }
    }
    const parts = [...baseSolvedParts, ...groupClones];
    // buildLiftCadModel has already solved the current anchor, tangent contacts,
    // pulley wraps and rope legs at this pose; never translate stale samples.
    const mechanismPaths = [...(baseCadModel.paths || []), ...clonedPaths];
    const mechanismMotionValidation = project.mechanismDefinition?.kind === "elevator-traction"
      ? (() => {
          const maximumStepMm = 50;
          const definition = project.mechanismDefinition as ElevatorTractionDefinition;
          const grouped = new Map<string, CadAssemblyIssue & { firstCarZMm: number; occurrences: number }>();
          const clearanceMinimums = new Map<string, CadClearanceMeasurement>();
          let samples: ElevatorTractionPose[] = [];
          let sweepFailure: string | undefined;
          try {
            samples = sampleElevatorTractionSweep(definition, maximumStepMm, 1000);
          } catch (error) {
            sweepFailure = error instanceof Error ? error.message : String(error);
            grouped.set("full-travel-kinematic-limit", {
              severity: "error", partId: "counterweight-main", category: "part-interference",
              message: "کورس کامل کابین با حدود سخت حرکت وزنه تعادل سازگار نیست؛ پویش کامل اجرا نشد: " + sweepFailure,
              firstCarZMm: definition.carTravelMinZMm, occurrences: 0,
            });
          }
          const sampledCarZ = samples.map(pose => pose.carZMm);
          const sampledMinCarZMm = sampledCarZ.length ? Math.min(...sampledCarZ) : null;
          const sampledMaxCarZMm = sampledCarZ.length ? Math.max(...sampledCarZ) : null;
          const maximumObservedStepMm = sampledCarZ.length > 1
            ? Math.max(...sampledCarZ.slice(1).map((value, index) => Math.abs(value - sampledCarZ[index])))
            : null;
          const endpointsCovered = sampledCarZ.length >= 2 &&
            Math.abs((sampledMinCarZMm as number) - definition.carTravelMinZMm) <= 1e-6 &&
            Math.abs((sampledMaxCarZMm as number) - definition.carTravelMaxZMm) <= 1e-6 &&
            maximumObservedStepMm !== null && maximumObservedStepMm <= maximumStepMm + 1e-6;
          if (samples.length > 0 && !endpointsCovered) grouped.set("full-travel-endpoint-coverage", {
            severity: "error", partId: "car-main", category: "part-interference",
            message: "پویش حرکت، دو انتهای کورس درخواستی یا حد گام نمونه‌برداری را پوشش نداده است؛ نتیجهٔ فاصله‌های حدی قابل اتکا نیست.",
            firstCarZMm: sampledMinCarZMm ?? definition.carTravelMinZMm, occurrences: 1,
          });
          for (const pose of samples) {
            // Rebuild every rope tangent, moving-pulley wrap and termination at
            // this pose; never translate a stale rope polyline from another pose.
            const poseModel = buildLiftCadModel(parameters, project.revision, pose);
            const poseClearances = auditLiftClearances(poseModel).measurements;
            for (const measurement of poseClearances) {
              const existing = clearanceMinimums.get(measurement.id);
              if (measurement.clearanceMm === null) {
                if (!existing) clearanceMinimums.set(measurement.id, measurement);
                continue;
              }
              if (!existing || existing.clearanceMm === null || measurement.clearanceMm < existing.clearanceMm) clearanceMinimums.set(measurement.id, measurement);
              if (measurement.id.includes("terminal-approach") && measurement.status === "interference") {
                const key = "terminal-approach:" + measurement.id;
                if (!grouped.has(key)) grouped.set(key, {
                  severity: "error", partId: measurement.partId, category: "part-interference",
                  message: measurement.note + " فاصله توقف عادی تا تماس بافر صفر یا منفی است.",
                  firstCarZMm: pose.carZMm, occurrences: 1,
                });
                else grouped.get(key)!.occurrences += 1;
              }
            }
            for (const issue of validateCadAssembly(poseModel)) {
              const key = [issue.severity, issue.category ?? "", issue.partId, issue.otherPartId ?? "", issue.message].join("|");
              const existing = grouped.get(key);
              if (existing) existing.occurrences += 1;
              else grouped.set(key, { ...issue, firstCarZMm: pose.carZMm, occurrences: 1 });
            }
          }
          if (parameters.tractionSuspensionRatio !== undefined &&
              parameters.tractionSuspensionRatio !== (definition.reeving === "1:1" ? 1 : 2)) {
            grouped.set("mechanism-reeving-mismatch", {
              severity: "error", partId: "traction-rope-layout", category: "rope-interference",
              message: "نسبت تعلیق مدل مرکزی با نسبت تعلیق هندسهٔ CAD یکسان نیست.",
              firstCarZMm: samples[0]?.carZMm ?? 0, occurrences: samples.length,
            });
          }
          const issues = [...grouped.values()];
          const hasErrors = issues.some(issue => issue.severity === "error");
          const hasWarnings = issues.some(issue => issue.severity === "warning");
          return {
            status: hasErrors ? "blocked" as const : hasWarnings ? "review" as const : "clear" as const,
            sampleCount: samples.length, maximumStepMm, issues, minimumClearances: [...clearanceMinimums.values()],
            travelCoverage: { requestedMinCarZMm: definition.carTravelMinZMm, requestedMaxCarZMm: definition.carTravelMaxZMm, sampledMinCarZMm, sampledMaxCarZMm, maximumObservedStepMm, endpointsCovered },
            note: sweepFailure ? "حدود سخت وزنه تعادل اجازهٔ پیمایش کامل کورس کابین را نمی‌دهند؛ تا اصلاح حدود یا هندسه، نتیجه مسدود است." : "پویش کل کورس با بازسازی هندسه در گام‌های حداکثر ۵۰ میلی‌متر انجام شده است؛ این کنترل جاروب نمونه‌برداری‌شده است، نه اثبات پیوستهٔ ریاضی یا تأیید ایمنی سازنده.",
          };
        })()
      : {
          status: "not-configured" as const, sampleCount: 0, maximumStepMm: 50, issues: [], minimumClearances: [], travelCoverage: { requestedMinCarZMm: 0, requestedMaxCarZMm: 0, sampledMinCarZMm: null, sampledMaxCarZMm: null, maximumObservedStepMm: null, endpointsCovered: false },
          note: "تعریف مکانیزم کششی معتبر برای پویش تمام کورس ثبت نشده است؛ نتیجهٔ حرکت قابل تأیید نیست.",
        };
    const minX = parts.reduce((value, part) => Math.min(value, part.x), 0), minY = parts.reduce((value, part) => Math.min(value, part.y), 0), minZ = parts.reduce((value, part) => Math.min(value, part.z), 0);
    const maxX = parts.reduce((value, part) => Math.max(value, part.x + part.width), baseCadModel.bounds.width), maxY = parts.reduce((value, part) => Math.max(value, part.y + part.depth), baseCadModel.bounds.depth), maxZ = parts.reduce((value, part) => Math.max(value, part.z + part.height), baseCadModel.bounds.height);
    const currentHydraulicKey = hydraulicConfigurationKey(parameters);
    const hydraulicPortReferences = parameters.drive === "hydraulic" ? (project.hydraulicPortReferences || []).map(port => {
      const sourceMatches = port.sourceConfigurationKey === currentHydraulicKey;
      const evidenceComplete = port.status !== "verified-manufacturer-detail" || Boolean(port.sourceDocument?.trim() && port.sourceRevision?.trim());
      return sourceMatches && evidenceComplete
        ? { ...port, position: port.position ? { ...port.position } : null }
        : { ...port, position: null, connector: null, status: "unresolved-manufacturer-detail" as const, evidence: "unverified" as const };
    }) : [];
    const hydraulicPipeRoutes = parameters.drive === "hydraulic" ? (project.hydraulicPipeRoutes || []).map(route => {
      const sourceMatches = route.sourceConfigurationKey === currentHydraulicKey;
      const evidenceComplete = route.specificationEvidence === "unverified" ||
        Boolean(route.hoseManufacturer?.trim() && route.hosePartNumber?.trim() && route.specificationReference?.trim() &&
          route.specificationRevision?.trim() && Number.isFinite(route.ratedWorkingPressureBar) &&
          (route.ratedWorkingPressureBar ?? 0) >= route.workingPressureBar &&
          Number.isFinite(route.designFlowLMin) && Number.isFinite(route.ratedFlowMinLMin) && Number.isFinite(route.ratedFlowMaxLMin) &&
          (route.designFlowLMin ?? 0) >= (route.ratedFlowMinLMin ?? Number.POSITIVE_INFINITY) &&
          (route.designFlowLMin ?? Number.POSITIVE_INFINITY) <= (route.ratedFlowMaxLMin ?? 0));
      return sourceMatches && evidenceComplete
        ? { ...route, centerline: route.centerline.map(point => ({ ...point })) }
        : { ...route, specificationEvidence: "unverified" as const, centerline: route.centerline.map(point => ({ ...point })) };
    }) : [];
    const elevatorCadModel: LiftCadModel = { ...baseCadModel, parts: parts as CadPart[], paths: mechanismPaths, hydraulicPipeRoutes, hydraulicPortReferences, bounds: { width: maxX - minX, depth: maxY - minY, height: maxZ - minZ } };
    const clearanceAudit = auditLiftClearances(elevatorCadModel);
    const { renderCadPlan, renderCadElevation, renderCadIsometric } = requireLiftCadRenderers();
    return {
      project, sourceRevision: project.revision, parameterIssues: getProjectParameterIssues(project), calculation, parts,
      bounds: { ...elevatorCadModel.bounds },
      drawings: {
        plan: renderCadPlan({ ...elevatorCadModel, parts: elevatorCadModel.parts.filter(part => (part as EngineeringPart).geometryStatus !== "stale") }),
        elevation: renderCadElevation({ ...elevatorCadModel, parts: elevatorCadModel.parts.filter(part => (part as EngineeringPart).geometryStatus !== "stale") }),
        isometric: renderCadIsometric({ ...elevatorCadModel, parts: elevatorCadModel.parts.filter(part => (part as EngineeringPart).geometryStatus !== "stale") }),
      },
      elevatorCadModel,
      mechanismPose,
      mechanismGeometry: { sourceRevision: project.revision, doorAssemblies, hydraulicJack },
      mechanismMotionValidation,
      clearanceAudit,
      equipmentGroupAudit: auditEngineeringEquipmentGroup(parts, group, parameters, mechanismPaths),
    };
  }
  const parameters = resolveProjectParameterValues(project) as EscalatorInput;
  const calculation = calculateEscalator(parameters);
  const report = calculation;
  const width = Math.max(1, parameters.stepWidthMm);
  const baseParts: EngineeringPart[] = [
    { id: "truss-main", kind: "truss", name: "Inclined truss envelope", x: 0, y: 0, z: 0, width: report.horizontalProjectionMm, depth: width, height: parameters.riseMm, material: "manufacturer-defined steel structure", editable: false },
    { id: "landing-bottom", kind: "landing", name: "Lower landing envelope", x: 0, y: 0, z: 0, width: parameters.horizontalStepsBottom * parameters.stepPitchMm, depth: width, height: 250, material: "manufacturer-defined", editable: false },
    { id: "landing-top", kind: "landing", name: "Upper landing envelope", x: report.horizontalProjectionMm, y: 0, z: parameters.riseMm, width: parameters.horizontalStepsTop * parameters.stepPitchMm, depth: width, height: 250, material: "manufacturer-defined", editable: false },
    { id: "step-run", kind: "steps", name: "Step-chain path (conceptual count)", x: 0, y: 0, z: 0, width: report.inclinedTrussLengthMm, depth: width, height: parameters.stepPitchMm, material: "manufacturer-defined step assembly", editable: false },
    { id: "handrail-left", kind: "handrail", name: "Left handrail envelope", x: 0, y: -90, z: 900, width: report.horizontalProjectionMm, depth: 90, height: parameters.riseMm, material: "manufacturer-defined", editable: false },
    { id: "handrail-right", kind: "handrail", name: "Right handrail envelope", x: 0, y: width, z: 900, width: report.horizontalProjectionMm, depth: 90, height: parameters.riseMm, material: "manufacturer-defined", editable: false },
  ];
  const mechanismPose = project.mechanismDefinition?.kind === "escalator-chain" && Number.isFinite(project.mechanismDriverValue)
    ? solveEscalatorChainPose(project.mechanismDefinition, project.mechanismDriverValue as number) : undefined;
  const trackGeometry = mechanismPose?.sprocketTrackGeometry;
  const chainDefinition = project.mechanismDefinition?.kind === "escalator-chain" ? project.mechanismDefinition : undefined;
  const chainManufacturerProfile = chainDefinition?.manufacturerProfileId
    ? ESCALATOR_CHAIN_MANUFACTURER_PROFILES.find(profile => profile.id === chainDefinition.manufacturerProfileId) : undefined;
  const boundsOf = (points: Array<{x:number;y:number;z:number}>) => {
    const minX=Math.min(...points.map(point=>point.x)),maxX=Math.max(...points.map(point=>point.x));
    const minY=Math.min(...points.map(point=>point.y)),maxY=Math.max(...points.map(point=>point.y));
    const minZ=Math.min(...points.map(point=>point.z)),maxZ=Math.max(...points.map(point=>point.z));
    return {x:minX,y:minY,z:minZ,width:Math.max(1,maxX-minX),depth:Math.max(1,maxY-minY),height:Math.max(1,maxZ-minZ)};
  };
  const railProfile=project.mechanismDefinition?.kind==="escalator-chain" ? project.mechanismDefinition.guideRailProfileMm : undefined;
  const railRollerDiameter = project.mechanismDefinition?.kind === "escalator-chain" ? project.mechanismDefinition.rollerDiameterMm : undefined;
  const railRollerRadius = railRollerDiameter === undefined ? undefined : railRollerDiameter / 2;
  const railRollerClearance = project.mechanismDefinition?.kind === "escalator-chain" ? project.mechanismDefinition.rollerRailClearanceMm : undefined;
  const generatedTrackParts: EngineeringPart[] = trackGeometry && !continuousRailSweepsCurrent ? (["left","right"] as const).flatMap(side => {
    const centerline=trackGeometry.guideRailCenterlines[side];
    if(!railProfile || railRollerRadius === undefined || railRollerClearance === undefined){
      const envelope=boundsOf(centerline);
      return [{id:`step-guide-rail-${side}`,kind:"track-rail",name:`Generated ${side} guide-rail centerline envelope · section or roller clearance not configured`,...envelope,material:"centerline-only-rail-profile-and-roller-clearance-unverified",editable:false,assemblyPath:["escalator","step-chain","guide-rails"]}];
    }
    const {baseWidthMm,baseThicknessMm,webWidthMm,webHeightMm}=railProfile;
    // In the viewport's engineering-to-scene axis mapping, YZ profile X is lateral
    // and profile Y is vertical. The flange is below the roller running surface.
    const profile=[
      {x:-baseWidthMm/2,y:0},{x:baseWidthMm/2,y:0},
      {x:baseWidthMm/2,y:baseThicknessMm},{x:webWidthMm/2,y:baseThicknessMm},
      {x:webWidthMm/2,y:webHeightMm},{x:-webWidthMm/2,y:webHeightMm},
      {x:-webWidthMm/2,y:baseThicknessMm},{x:-baseWidthMm/2,y:baseThicknessMm},
    ];
    return centerline.slice(0,-1).flatMap((start,index)=>{
      const end=centerline[index+1],dx=end.x-start.x,dz=end.z-start.z,length=Math.hypot(dx,dz);
      if(length<=1e-6)return [];
      const centerY=(start.y+end.y)/2;
      const runningSurfaceZ=(start.z+end.z)/2-railRollerRadius-railRollerClearance;
      return [{
        id:`step-guide-rail-${side}-segment-${index+1}`,kind:"track-rail",
        name:`Generated ${side} guide rail T-profile segment ${index+1} · roller running surface`,
        // CAD geometry is centered in its local bounds before rotation. Place its
        // center at the segment midpoint so the tangent-oriented ends meet exactly.
        x:(start.x+end.x)/2-length/2,y:centerY-baseWidthMm/2,z:runningSurfaceZ-webHeightMm,
        width:length,depth:baseWidthMm,height:webHeightMm,rotationY:-Math.atan2(dz,dx),
        cadGeometry:{kind:"extrude" as const,plane:"YZ" as const,depthMm:length,profile},
        material:"parametric-T-section-swept-segment-manufacturer-profile-unverified",editable:false,
        assemblyPath:["escalator","step-chain","guide-rails",side],
      }];
    });
  }) : [];
  const rollerDiameter=mechanismPose?.rollerDiameterMm;
  const rollerWidth=mechanismPose?.rollerWidthMm;
  const generatedRollerParts: EngineeringPart[] = rollerDiameter && rollerWidth && mechanismPose?.rollerEnvelopeCenters
    ? mechanismPose.rollerEnvelopeCenters.map((center,index) => ({
        id:`step-chain-roller-${index+1}`,kind:"step-roller",name:`Step-chain cylindrical roller ${index+1} · parametric profile`,
        x:center.x-rollerDiameter/2,y:center.y-rollerWidth/2,z:center.z-rollerDiameter/2,
        width:rollerDiameter,depth:rollerWidth,height:rollerDiameter,
        cadGeometry:{
          // XZ plane rotates the lathe axis into the lateral (model Y) direction
          // before local dimensions are scaled, preserving the true roller width.
          kind:"revolve",plane:"XZ",segments:48,
          profile:[
            {x:0,y:-rollerWidth/2},{x:rollerDiameter/2,y:-rollerWidth/2},
            {x:rollerDiameter/2,y:rollerWidth/2},{x:0,y:rollerWidth/2},{x:0,y:-rollerWidth/2},
          ],
        },
        material:"parametric-cylinder-bearing-and-tread-details-unverified",editable:false,
        assemblyPath:["escalator","step-chain","rollers"],
      }))
    : [];
  const unconstrainedParts: EngineeringPart[] = [
    ...baseParts.map(part => ({ ...part, ...project.partOverrides[part.id] })),
    ...generatedTrackParts,
    ...generatedRollerParts,
    ...activeAdditionalParts,
  ];
  const solvedEscalatorParts = solveAssemblyKinematics(refreshSketchDrivenParts(solveCadConstraints(unconstrainedParts, project.constraints || []), project.sketches || []), project.joints || [], anchorPartId).parts;
  const chainAssembly = mechanismPose ? buildEscalatorChainAssembly(mechanismPose) : undefined;
  const parts = [...solvedEscalatorParts, ...(chainAssembly?.parts || [])];
  const baseBounds = { width: report.overallEnvelopeLengthMm, depth: width + 180, height: parameters.riseMm + parameters.pitDepthMm };
  const bounds = { width: parts.reduce((value, part) => Math.max(value, part.x + part.width), baseBounds.width), depth: parts.reduce((value, part) => Math.max(value, part.y + part.depth), baseBounds.depth), height: parts.reduce((value, part) => Math.max(value, part.z + part.height), baseBounds.height) };
  return {
    project, sourceRevision: project.revision, parameterIssues: getProjectParameterIssues(project), calculation, parts,
    bounds,
    drawings: {
      plan: renderEscalatorSvg(parameters, "plan"),
      elevation: renderEscalatorSvg(parameters, "elevation"),
      isometric: renderEscalatorSvg(parameters, "iso"),
      chainReference: chainManufacturerProfile ? renderEscalatorChainReferenceDrawing(chainManufacturerProfile) : undefined,
      chainLoop: mechanismPose && "linkCount" in mechanismPose ? renderEscalatorChainLoopDrawing(mechanismPose) : undefined,
    },
    mechanismPose,
    mechanismGeometry: chainDefinition && mechanismPose ? {
      sourceRevision: project.revision,
      doorAssemblies: [],
      escalatorChain: {
        pose: mechanismPose,
        manufacturerProfile: chainManufacturerProfile,
        sprocketToothProfileStatus: chainManufacturerProfile?.sprocketToothProfileStatus ?? "not-selected",
      },
    } : undefined,
  };
}

function requireLiftCadRenderers() {
  return {
    renderCadPlan: (model: LiftCadModel) => renderLiftPlan(model),
    renderCadElevation: (model: LiftCadModel) => renderLiftElevation(model),
    renderCadIsometric: (model: LiftCadModel) => renderLiftIsometric(model),
  };
}

// Re-exported wrappers keep the central project model as the single derivation entry point.
import { renderCadPlan as renderLiftPlan, renderCadElevation as renderLiftElevation, renderCadIsometric as renderLiftIsometric } from "./liftCadCore";

export function serializeEngineeringProject(project: EngineeringProjectModel): string {
  return JSON.stringify({ ...project, derived: deriveEngineeringProject(project) }, null, 2);
}

export function parseEngineeringProjectModel(value: unknown, expectedType?: EngineeringEquipmentType): EngineeringProjectModel {
  if (!value || typeof value !== "object") throw new Error("ساختار پروژه معتبر نیست.");
  const project = value as Partial<EngineeringProjectModel>;
  if (project.schemaVersion !== 2 || !project.id || !project.name || !project.revision || project.units !== "mm") throw new Error("نسخه یا مشخصات مدل پروژه پشتیبانی نمی‌شود.");
  if (project.equipmentType !== "elevator" && project.equipmentType !== "escalator") throw new Error("نوع دستگاه در مدل پروژه معتبر نیست.");
  if (expectedType && project.equipmentType !== expectedType) throw new Error("این پروژه متعلق به نوع دستگاه دیگری است.");
  if (!project.parameters || typeof project.parameters !== "object" || !Array.isArray(project.additionalParts) || !project.partOverrides || typeof project.partOverrides !== "object") throw new Error("پارامترها یا اسمبلی پروژه ناقص است.");
  const migratedLegacyParameters = project.equipmentType === "elevator" && project.legacyDesign && project.legacyDesign.category !== "escalator"
    ? legacySpecsToLiftParameters(project.legacyDesign.category, project.legacyDesign.specs)
    : {};
  return { ...project, parameters: { ...project.parameters, ...migratedLegacyParameters } as EngineeringParameters, equipmentGroup: project.equipmentGroup || { count: 1, clearSpacingMm: 0, axis: "x" }, legacyDesign: undefined, constraints: Array.isArray(project.constraints) ? project.constraints : [], assemblies: Array.isArray(project.assemblies) ? project.assemblies : [], sketches: Array.isArray(project.sketches) ? project.sketches : [], joints: Array.isArray(project.joints) ? project.joints : [], featureHistory: Array.isArray(project.featureHistory) ? project.featureHistory : [], mechanismAssemblyRecords: Array.isArray(project.mechanismAssemblyRecords) ? project.mechanismAssemblyRecords : [], mechanismAssemblyBlockedReasons: Array.isArray(project.mechanismAssemblyBlockedReasons) ? project.mechanismAssemblyBlockedReasons : [], hydraulicPipeRoutes: Array.isArray(project.hydraulicPipeRoutes) ? project.hydraulicPipeRoutes : [], hydraulicPortReferences: Array.isArray(project.hydraulicPortReferences) ? project.hydraulicPortReferences : [] } as EngineeringProjectModel;
}