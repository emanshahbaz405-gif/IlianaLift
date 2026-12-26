import { isPersonRatedLiftSystem, liftDesignEngine, validateElevatorEntranceConfiguration, type LiftDesignInput } from "./liftDesignEngine";
import { YARAN_DOOR_REFERENCE_CATALOG } from "./yaranDoorReferenceCatalog";

export type ShaftWizardStep = 0 | 1 | 2;

export interface ShaftWizardValidation {
  errors: string[];
  stepErrors: [string[], string[], string[]];
  warnings: string[];
  calculation: ReturnType<typeof liftDesignEngine>;
}

const GEOMETRY_KEYS = ["shaftWidthMm", "shaftDepthMm", "carWidthMm", "carDepthMm", "doorWidthMm"] as const;

export function validateShaftWizard(input: LiftDesignInput): ShaftWizardValidation {
  const calculation = liftDesignEngine(input);
  const stepErrors: [string[], string[], string[]] = [[], [], []];
  const add = (step: ShaftWizardStep, message: string) => stepErrors[step].push(message);

  if (!Number.isInteger(input.floors) || input.floors < 2) add(0, "تعداد توقف باید عدد صحیح و حداقل ۲ باشد.");
  if (isPersonRatedLiftSystem(input.system)) {
    if (!Number.isInteger(input.ratedPersons) || input.ratedPersons < 1) add(0, "ظرفیت نفر باید عدد صحیح و مثبت باشد.");
  } else if (!(Number.isFinite(input.ratedLoadKg) && (input.ratedLoadKg || 0) > 0)) {
    add(0, "برای آسانسورهای غیرنفر‌بر، ظرفیت بار اسمی باید به‌صورت کیلوگرم و صریح وارد شود.");
  }
  if (!(input.speedMs > 0) || !Number.isFinite(input.speedMs)) add(0, "سرعت نامی باید عددی مثبت باشد.");
  if (!(input.carMassKg >= 0) || !Number.isFinite(input.carMassKg)) add(0, "جرم کابین باید صفر یا مثبت باشد.");
  if (!(input.balanceFactor >= 0 && input.balanceFactor <= 1)) add(0, "ضریب تعادل باید بین صفر و یک باشد.");
  if (!(input.efficiency > 0 && input.efficiency <= 1)) add(0, "بازده باید بزرگ‌تر از صفر و حداکثر یک باشد.");
  if (input.drive === "traction") {
    const arrangement = input.machineRoomArrangement ?? "mrl";
    if (arrangement !== "mr" && arrangement !== "mrl") add(0, "آرایش موتورخانه باید MR یا MRL باشد.");
    const roomDimensions = [input.machineRoomWidthMm, input.machineRoomDepthMm, input.machineRoomHeightMm];
    if (arrangement === "mr" && roomDimensions.some(value => value === undefined)) add(2, "برای آرایش MR، عرض، عمق و ارتفاع موتورخانه باید صریح وارد شوند.");
    if (arrangement === "mr" && roomDimensions.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) add(2, "ابعاد موتورخانه MR باید مقادیر مثبت و متناهی باشند.");
    const machineDimensions = [input.tractionMachineWidthMm, input.tractionMachineDepthMm, input.tractionMachineHeightMm];
    if (machineDimensions.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) add(2, "ابعاد پاکت ماشین کششی باید مقادیر مثبت و متناهی باشند.");
    if (input.tractionMachineXmm !== undefined && (!Number.isFinite(input.tractionMachineXmm) || input.tractionMachineXmm < 0)) add(2, "مختصات X ماشین کششی باید صفر یا مثبت باشد.");
    if (input.tractionMachineYmm !== undefined && (!Number.isFinite(input.tractionMachineYmm) || input.tractionMachineYmm < 0)) add(2, "مختصات Y ماشین کششی باید صفر یا مثبت باشد.");
    const roomW = arrangement === "mr" ? (input.machineRoomWidthMm ?? input.shaftWidthMm) : input.shaftWidthMm;
    const roomD = arrangement === "mr" ? (input.machineRoomDepthMm ?? input.shaftDepthMm) : input.shaftDepthMm;
    const machineW = input.tractionMachineWidthMm ?? 600;
    const machineD = input.tractionMachineDepthMm ?? 700;
    const machineX = input.tractionMachineXmm ?? (arrangement === "mr" ? (roomW-machineW)/2 : roomW-machineW-100);
    const machineY = input.tractionMachineYmm ?? (arrangement === "mr" ? (roomD-machineD)/2 : 100);
    if (machineX < 0 || machineY < 0 || machineX+machineW > roomW || machineY+machineD > roomD) add(2, "پاکت ماشین کششی در محدوده موتورخانه یا فضای بالاسری قابل جانمایی نیست.");
    if (arrangement === "mrl" && input.tractionMachineHeightMm !== undefined && input.tractionMachineHeightMm > input.overheadMm) add(2, "ارتفاع پاکت ماشین MRL از فضای بالاسری واردشده بیشتر است.");
  }

  for (const key of GEOMETRY_KEYS) {
    if (!Number.isFinite(input[key]) || input[key] <= 0) add(1, "تمام ابعاد چاه، کابین و درب باید عددی مثبت و متناهی باشند.");
  }
  if (input.shaftWidthMm <= input.carWidthMm) add(1, "عرض کابین باید از عرض چاه کمتر باشد.");
  if (input.shaftDepthMm <= input.carDepthMm) add(1, "عمق کابین باید از عمق چاه کمتر باشد.");
  if (input.doorWidthMm >= input.carWidthMm) add(1, "عرض درب باید از عرض کابین کمتر باشد.");
  for (const message of validateElevatorEntranceConfiguration(input)) add(1, message);
  for (const [field, location] of [["yaranCabinDoorModelId", "cabin"], ["yaranLandingDoorModelId", "landing"]] as const) {
    const modelId = input[field];
    if (!modelId) continue;
    const model = YARAN_DOOR_REFERENCE_CATALOG.find(item => item.id === modelId);
    if (!model || model.location !== location) {
      add(1, location === "cabin" ? "مدل درب کابین یاران معتبر نیست." : "مدل درب طبقه یاران معتبر نیست.");
      continue;
    }
    if (input.doorWidthMm < model.openingWidthMm.min || input.doorWidthMm > model.openingWidthMm.max) {
      add(1, "عرض ورودی با بازه مجاز مدل درب یاران انتخاب‌شده سازگار نیست.");
    }
    if (input.doorHeightMm !== undefined && (input.doorHeightMm < model.openingHeightMm.min || input.doorHeightMm > model.openingHeightMm.max)) {
      add(1, "ارتفاع ورودی با بازه منتشرشده مدل درب یاران سازگار نیست؛ علامت ستاره ارتفاع نیز باید بررسی شود.");
    }
  }

  if (!(input.travelMm > 0) || !Number.isFinite(input.travelMm)) add(2, "طول مسیر باید عددی مثبت باشد.");
  if (!(input.pitMm > 0) || !Number.isFinite(input.pitMm)) add(2, "عمق چاهک باید عددی مثبت باشد.");
  if (!(input.overheadMm > 0) || !Number.isFinite(input.overheadMm)) add(2, "ارتفاع بالاسری باید عددی مثبت باشد.");
  const counterweightDimensions = [input.counterweightWidthMm,input.counterweightDepthMm,input.counterweightHeightMm];
  if (input.drive === "traction" && counterweightDimensions.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) add(1, "ابعاد واردشده وزنه تعادل باید عددی مثبت و متناهی باشند.");
  if (input.drive === "traction" && input.counterweightWidthMm !== undefined && input.counterweightWidthMm >= input.shaftWidthMm) add(1, "عرض پاکت وزنه تعادل باید از عرض چاه کمتر باشد.");
  if (input.drive === "traction" && input.counterweightDepthMm !== undefined && input.counterweightDepthMm >= input.shaftDepthMm) add(1, "عمق پاکت وزنه تعادل باید از عمق چاه کمتر باشد.");
  const bufferDimensions = [input.bufferWidthMm,input.bufferDepthMm,input.bufferHeightMm];
  if (bufferDimensions.some(value => value !== undefined && (!Number.isFinite(value) || value <= 0))) add(2, "ابعاد واردشده بافر باید عددی مثبت و متناهی باشند.");
  if (input.bufferWidthMm !== undefined && input.bufferWidthMm > input.shaftWidthMm) add(2, "عرض پاکت بافر نمی‌تواند از عرض چاه بیشتر باشد.");
  if (input.bufferDepthMm !== undefined && input.bufferDepthMm > input.shaftDepthMm) add(2, "عمق پاکت بافر نمی‌تواند از عمق چاه بیشتر باشد.");

  const errors = [...new Set([...stepErrors.flat(), ...calculation.errors])];
  const warnings = [...new Set([
    ...calculation.warnings,
    ...(input.shaftWidthMm - input.carWidthMm < 100 ? ["فاصله اسمی عرضی کمتر از ۱۰۰ میلی‌متر است؛ این فقط هشدار غربالگری است و معیار ایمنی یا استاندارد محسوب نمی‌شود."] : []),
    ...(input.shaftDepthMm - input.carDepthMm < 100 ? ["فاصله اسمی عمقی کمتر از ۱۰۰ میلی‌متر است؛ جانمایی ریل، وزنه و لقی‌های نصب باید جداگانه بررسی شود."] : []),
    ...(input.drive==="hydraulic"&&input.hydraulicCylinderPlacement!=="center"&&(input.hydraulicCylinderXmm===undefined||input.hydraulicCylinderYmm===undefined)?["برای آرایش جانبی جک، مختصات X و Y باید در مدل مرکزی ثبت شوند."]:[]),
    ...(input.drive==="hydraulic"&&(input.hydraulicCylinderCount??0)>1&&input.hydraulicCylinderSpacingMm===undefined?["برای چند سیلندر، فاصله محورهای نصب باید از نقشه آرایش ثبت شود."]:[]),
    ...(input.drive==="hydraulic"&&input.hydraulicPowerUnitCatalogId!==undefined&&(input.hydraulicPowerUnitXmm===undefined||input.hydraulicPowerUnitYmm===undefined)?["برای جانمایی پاوریونیت انتخاب‌شده، مختصات X و Y لازم است."]:[]),
  ])];

  return { errors, stepErrors, warnings, calculation };
}
