import { calculateEscalator, type EscalatorInput, type EscalatorReport } from "./escalatorDesignEngine";

export type EscalatorWizardStep = 0 | 1 | 2;
export type EscalatorWizardValidation = {
  calculation: EscalatorReport;
  errors: string[];
  warnings: string[];
  stepErrors: Record<EscalatorWizardStep, string[]>;
};

export function validateEscalatorWizard(input: EscalatorInput): EscalatorWizardValidation {
  const stepErrors: Record<EscalatorWizardStep, string[]> = { 0: [], 1: [], 2: [] };
  const errors: string[] = [];
  const add = (step: EscalatorWizardStep, message: string) => {
    if (!stepErrors[step].includes(message)) stepErrors[step].push(message);
    if (!errors.includes(message)) errors.push(message);
  };

  const fields: { key: keyof EscalatorInput; step: EscalatorWizardStep }[] = [
    { key: "riseMm", step: 0 },
    { key: "inclinationDeg", step: 0 },
    { key: "stepWidthMm", step: 0 },
    { key: "speedMs", step: 1 },
    { key: "stepPitchMm", step: 1 },
    { key: "horizontalStepsTop", step: 1 },
    { key: "horizontalStepsBottom", step: 1 },
    { key: "pitDepthMm", step: 1 },
  ];

  for (const field of fields) {
    if (!Number.isFinite(input[field.key])) add(field.step, "همه پارامترها باید عدد معتبر و محدود باشند.");
  }
  if (Number.isFinite(input.riseMm) && input.riseMm <= 0) add(0, "ارتفاع قائم باید بیشتر از صفر باشد.");
  if (Number.isFinite(input.inclinationDeg) && (input.inclinationDeg <= 0 || input.inclinationDeg >= 45)) add(0, "زاویه شیب باید بیشتر از صفر و کمتر از ۴۵ درجه باشد.");
  if (Number.isFinite(input.stepWidthMm) && input.stepWidthMm <= 0) add(0, "عرض مفید پله باید بیشتر از صفر باشد.");
  if (Number.isFinite(input.speedMs) && input.speedMs <= 0) add(1, "سرعت نامی باید بیشتر از صفر باشد.");
  if (Number.isFinite(input.stepPitchMm) && input.stepPitchMm <= 0) add(1, "گام پله باید بیشتر از صفر باشد.");
  for (const key of ["horizontalStepsTop", "horizontalStepsBottom"] as const) {
    const value = input[key];
    if (Number.isFinite(value) && (!Number.isInteger(value) || value < 0)) add(1, "تعداد پله‌های تخت باید عدد صحیح و نامنفی باشد.");
  }
  if (Number.isFinite(input.pitDepthMm) && input.pitDepthMm < 0) add(1, "عمق فضای انتهایی نمی‌تواند منفی باشد.");

  const calculation = calculateEscalator(input);
  for (const message of calculation.errors) {
    if (!errors.includes(message)) errors.push(message);
    if (!stepErrors[0].includes(message) && !stepErrors[1].includes(message)) stepErrors[2].push(message);
  }
  return { calculation, errors, warnings: calculation.warnings, stepErrors };
}
