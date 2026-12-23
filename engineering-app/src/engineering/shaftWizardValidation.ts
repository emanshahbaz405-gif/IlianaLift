import { isPersonRatedLiftSystem, liftDesignEngine, type LiftDesignInput } from "./liftDesignEngine";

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

  for (const key of GEOMETRY_KEYS) {
    if (!Number.isFinite(input[key]) || input[key] <= 0) add(1, "تمام ابعاد چاه، کابین و درب باید عددی مثبت و متناهی باشند.");
  }
  if (input.shaftWidthMm <= input.carWidthMm) add(1, "عرض کابین باید از عرض چاه کمتر باشد.");
  if (input.shaftDepthMm <= input.carDepthMm) add(1, "عمق کابین باید از عمق چاه کمتر باشد.");
  if (input.doorWidthMm >= input.carWidthMm) add(1, "عرض درب باید از عرض کابین کمتر باشد.");

  if (!(input.travelMm > 0) || !Number.isFinite(input.travelMm)) add(2, "طول مسیر باید عددی مثبت باشد.");
  if (!(input.pitMm > 0) || !Number.isFinite(input.pitMm)) add(2, "عمق چاهک باید عددی مثبت باشد.");
  if (!(input.overheadMm > 0) || !Number.isFinite(input.overheadMm)) add(2, "ارتفاع بالاسری باید عددی مثبت باشد.");

  const errors = [...new Set([...stepErrors.flat(), ...calculation.errors])];
  const warnings = [...new Set([
    ...calculation.warnings,
    ...(input.shaftWidthMm - input.carWidthMm < 100 ? ["فاصله اسمی عرضی کمتر از ۱۰۰ میلی‌متر است؛ این فقط هشدار غربالگری است و معیار ایمنی یا استاندارد محسوب نمی‌شود."] : []),
    ...(input.shaftDepthMm - input.carDepthMm < 100 ? ["فاصله اسمی عمقی کمتر از ۱۰۰ میلی‌متر است؛ جانمایی ریل، وزنه و لقی‌های نصب باید جداگانه بررسی شود."] : []),
  ])];

  return { errors, stepErrors, warnings, calculation };
}
