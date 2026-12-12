export type EscalatorInput = {
  riseMm: number;
  inclinationDeg: number;
  stepWidthMm: number;
  speedMs: number;
  stepPitchMm: number;
  horizontalStepsTop: number;
  horizontalStepsBottom: number;
  pitDepthMm: number;
};

export type EscalatorReport = {
  valid: boolean;
  errors: string[];
  warnings: string[];
  inclinedTrussLengthMm: number;
  horizontalProjectionMm: number;
  overallEnvelopeLengthMm: number;
  estimatedStepCount: number;
  stepFrequencyPerMinute: number;
};

export const DEFAULT_ESCALATOR_INPUT: EscalatorInput = {
  riseMm: 5000,
  inclinationDeg: 30,
  stepWidthMm: 1000,
  speedMs: 0.5,
  stepPitchMm: 400,
  horizontalStepsTop: 3,
  horizontalStepsBottom: 3,
  pitDepthMm: 1000,
};

export function calculateEscalator(input: EscalatorInput): EscalatorReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const values = Object.entries(input) as [keyof EscalatorInput, number][];
  if (values.some(([, value]) => !Number.isFinite(value))) errors.push("همه پارامترها باید عدد معتبر باشند.");
  if (Number.isFinite(input.riseMm) && input.riseMm <= 0) errors.push("ارتفاع جابه‌جایی باید بیشتر از صفر باشد.");
  if (Number.isFinite(input.inclinationDeg) && (input.inclinationDeg <= 0 || input.inclinationDeg >= 45)) errors.push("زاویه شیب باید بین صفر و ۴۵ درجه باشد.");
  if (Number.isFinite(input.stepWidthMm) && input.stepWidthMm <= 0) errors.push("عرض مفید پله باید بیشتر از صفر باشد.");
  if (Number.isFinite(input.speedMs) && input.speedMs <= 0) errors.push("سرعت نامی باید بیشتر از صفر باشد.");
  if (Number.isFinite(input.stepPitchMm) && input.stepPitchMm <= 0) errors.push("گام پله باید بیشتر از صفر باشد.");
  if ([input.horizontalStepsTop, input.horizontalStepsBottom].some(value => Number.isFinite(value) && (!Number.isInteger(value) || value < 0))) errors.push("تعداد پله‌های افقی باید عدد صحیح و نامنفی باشد.");
  if (Number.isFinite(input.pitDepthMm) && input.pitDepthMm < 0) errors.push("عمق فضای انتهایی نمی‌تواند منفی باشد.");

  const finite = (value: number) => Number.isFinite(value) ? value : 0;
  const rise = Math.max(0, finite(input.riseMm));
  const inclination = Math.min(44.999, Math.max(0.001, finite(input.inclinationDeg)));
  const width = Math.max(0, finite(input.stepWidthMm));
  const speed = Math.max(0, finite(input.speedMs));
  const pitch = Math.max(0, finite(input.stepPitchMm));
  const topSteps = Math.max(0, finite(input.horizontalStepsTop));
  const bottomSteps = Math.max(0, finite(input.horizontalStepsBottom));
  const angle = inclination * Math.PI / 180;
  const inclined = rise / Math.sin(angle);
  const horizontal = rise / Math.tan(angle);
  const landingLength = (topSteps + bottomSteps) * pitch;
  const envelope = horizontal + landingLength;
  const stepRatio = pitch > 0 ? inclined / pitch : 0;
  const stepCount = pitch > 0 ? Math.ceil(stepRatio - Number.EPSILON * Math.max(1, Math.abs(stepRatio)) * 8) : 0;
  const frequency = pitch > 0 ? speed / (pitch / 1000) * 60 : 0;
  const metrics = [inclined, horizontal, envelope, stepCount, frequency];
  if (metrics.some(value => !Number.isFinite(value))) errors.push("مقیاس ورودی‌ها از محدوده محاسبه عددی خارج است؛ مقادیر را بازبینی کنید.");

  if (inclination < 27 || inclination > 35) warnings.push("زاویه خارج از بازه متداول طراحی مفهومی است؛ هندسه و محدودیت‌های سازنده باید بررسی شوند.");
  if (speed < 0.3 || speed > 0.75) warnings.push("سرعت خارج از بازه مقدماتی متداول است؛ انتخاب نهایی به نوع کاربری و مشخصات سازنده وابسته است.");
  if (![600, 800, 1000].includes(width)) warnings.push("عرض انتخابی با اندازه‌های رایج کاتالوگی یکسان نیست؛ فضای مفید و الزامات دسترسی بررسی شود.");
  if (topSteps < 2 || bottomSteps < 2) warnings.push("طول ناحیه تخت ورودی/خروجی باید با طرح سازنده و الزامات ایمنی تطبیق داده شود.");
  warnings.push("گام پله و تعداد پله‌ها فرض مفهومی هستند؛ ظرفیت عبور نفرات از این گزارش قابل تأیید نیست.");
  warnings.push("طول خرپا و پاکت کلی، برآورد هندسی اولیه‌اند و جایگزین نقشه سازنده، تحلیل سازه، محاسبات زنجیر/ریل، موتور، ترمز و کنترل ایمنی نیستند.");

  const safeResult = (value: number) => Number.isFinite(value) ? value : 0;
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    inclinedTrussLengthMm: safeResult(inclined),
    horizontalProjectionMm: safeResult(horizontal),
    overallEnvelopeLengthMm: safeResult(envelope),
    estimatedStepCount: safeResult(stepCount),
    stepFrequencyPerMinute: safeResult(frequency),
  };
}

export function renderEscalatorSvg(input: EscalatorInput, view: "plan" | "elevation" | "iso"): string {
  const report = calculateEscalator(input);
  const width = 900, height = 600;
  const frame = (body: string, label: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="900" height="600" fill="#101d2c"/><defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#34475d" stroke-width=".7"/></pattern></defs><rect width="900" height="600" fill="url(#grid)"/><g font-family="Arial,sans-serif">${body}<text x="28" y="34" fill="#d7b76b" font-size="14" letter-spacing="2">ILIANA LIFT · ESCALATOR ${label}</text><text x="28" y="578" fill="#9cabb9" font-size="10">CONCEPTUAL PARAMETRIC MODEL · mm · NOT FOR CONSTRUCTION</text></g></svg>`;
  if (view === "plan") {
    const scale = Math.min(650 / Math.max(report.overallEnvelopeLengthMm, 1), 250 / Math.max(input.stepWidthMm, 1));
    const x = 120, y = 245, length = report.overallEnvelopeLengthMm * scale, w = input.stepWidthMm * scale;
    return frame(`<rect x="${x}" y="${y}" width="${length}" height="${w}" rx="8" fill="#263e55" stroke="#d7b76b" stroke-width="4"/><rect x="${x+input.horizontalStepsBottom*input.stepPitchMm*scale}" y="${y+8}" width="${Math.max(0,report.horizontalProjectionMm*scale)}" height="${Math.max(1,w-16)}" fill="#31516b" stroke="#e8d39b" stroke-width="2"/><path d="M${x+12} ${y+w/2}H${x+length-12}" stroke="#f1c96e" stroke-width="3" stroke-dasharray="8 7"/><text x="${x}" y="${y-22}" fill="#e8d39b" font-size="13">PLAN · ${input.stepWidthMm} mm clear step width</text><text x="${x+length/2}" y="${y+w+28}" fill="#d7b76b" font-size="12" text-anchor="middle">OVERALL ENVELOPE ≈ ${Math.round(report.overallEnvelopeLengthMm)} mm</text>`, "PLAN VIEW");
  }
  if (view === "elevation") {
    const scale = Math.min(600 / Math.max(report.overallEnvelopeLengthMm, 1), 330 / Math.max(input.riseMm, 1));
    const startX = 120, baseY = 455, run = report.horizontalProjectionMm * scale, rise = input.riseMm * scale;
    const endX = startX + run, endY = baseY - rise, pad = Math.max(10, input.stepPitchMm * scale);
    const steps = Array.from({ length: Math.min(report.estimatedStepCount, 90) }, (_, i) => { const t = (i + .5) / Math.max(1, Math.min(report.estimatedStepCount, 90)); const sx = startX + t * run; const sy = baseY - t * rise; return `<path d="M${sx-pad/2} ${sy-4}h${pad*.72}v-9" fill="none" stroke="#e8d39b" stroke-width="3"/>`; }).join("");
    return frame(`<path d="M${startX} ${baseY}L${endX} ${endY}L${endX} ${endY+34}L${startX} ${baseY+34}Z" fill="#263e55" stroke="#d7b76b" stroke-width="3"/><path d="M${startX} ${baseY-14}L${endX} ${endY-14}" stroke="#d7b76b" stroke-width="5"/><path d="M${startX} ${baseY-28}L${endX} ${endY-28}" stroke="#e8d39b" stroke-width="3"/>${steps}<path d="M${startX-20} ${baseY}H${startX+run+70} M${startX} ${baseY+40}H${startX+run+70}" stroke="#8296aa" stroke-width="2"/><text x="${startX}" y="${baseY+72}" fill="#d7b76b" font-size="12">LOWER LANDING</text><text x="${endX-12}" y="${endY-45}" fill="#d7b76b" font-size="12" text-anchor="end">UPPER LANDING</text><text x="${endX+22}" y="${baseY-rise/2}" fill="#e8d39b" font-size="12">RISE ${input.riseMm} mm</text><text x="${startX+run/2}" y="${baseY+105}" fill="#e8d39b" font-size="12" text-anchor="middle">INCLINED TRUSS ≈ ${Math.round(report.inclinedTrussLengthMm)} mm</text>`, "SIDE ELEVATION");
  }
  const sx = Math.min(360 / Math.max(report.overallEnvelopeLengthMm, input.stepWidthMm, 1), .6);
  const x = 210, y = 430, run = report.horizontalProjectionMm * sx, rise = input.riseMm * sx, depth = input.stepWidthMm * sx * .45;
  return frame(`<path d="M${x} ${y}L${x+run} ${y-rise}L${x+run+depth} ${y-rise-depth}L${x+depth} ${y-depth}Z" fill="#31516b" stroke="#d7b76b" stroke-width="3"/><path d="M${x} ${y}L${x+run} ${y-rise}L${x+run} ${y-rise+28}L${x} ${y+28}Z" fill="#263e55" stroke="#e8d39b" stroke-width="2"/><path d="M${x+18} ${y-22}L${x+run+18} ${y-rise-22}L${x+run+18+depth} ${y-rise-depth-22}" fill="none" stroke="#e8d39b" stroke-width="4"/><text x="${x}" y="${y+72}" fill="#e8d39b" font-size="13">${input.stepWidthMm} mm · ${input.inclinationDeg}°</text><text x="${x+run/2}" y="${y-rise/2-35}" fill="#d7b76b" font-size="12">CONCEPTUAL TRUSS</text>`, "ISOMETRIC");
}