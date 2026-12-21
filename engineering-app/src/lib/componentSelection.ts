import type { Specs } from '@/lib/elevatorCatalog';
import type { CheckStatus } from '@/lib/standardsCheck';

export const RAIL_PROFILES = ['T70', 'T89', 'T90', 'T114'] as const;
export const COMPONENT_INPUTS = {
  railProfile: ['auto', ...RAIL_PROFILES],
  safetyGear: ['auto', 'instantaneous', 'progressive'],
  bufferType: ['auto', 'spring', 'oil'],
} as const;

export interface ComponentContext { totalHeightMm: number; travelMm: number; ratedLoadKg: number; ropes?: number; ropeSafetyFactor?: number }
export interface ComponentRow { id: string; label: { fa: string; en: string }; value: string; note: { fa: string; en: string } }
export interface ComponentIssue { id: string; status: CheckStatus; title: { fa: string; en: string }; detail: { fa: string; en: string } }

const num = (value: unknown, fallback = 0) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? n : fallback; };
const pick = <T extends string>(value: unknown, allowed: readonly T[]): T => (allowed.includes(value as T) ? (value as T) : allowed[0]);

/** Indicative rail profile from total supported mass (car + rated load). A real project needs the buckling calculation. */
export function recommendRail(loadKg: number, carMassKg: number): (typeof RAIL_PROFILES)[number] {
  const total = loadKg + carMassKg;
  if (total <= 1200) return 'T70';
  if (total <= 2200) return 'T89';
  if (total <= 3500) return 'T90';
  return 'T114';
}

export function selectComponents(specs: Specs, ctx: ComponentContext) {
  const speed = num(specs.speedMps, 1);
  const load = num(ctx.ratedLoadKg, num(specs.loadKg));
  const hydraulic = specs.driveType === 'hydraulic';
  const rows: ComponentRow[] = [];
  const issues: ComponentIssue[] = [];

  const recommended = recommendRail(load, num(specs.carMassKg, 900));
  const railChoice = pick(specs.railProfile, COMPONENT_INPUTS.railProfile);
  const rail = railChoice === 'auto' ? recommended : railChoice;
  const spacing = num(specs.bracketSpacingMm, 2500);
  const lengths = Math.ceil(ctx.totalHeightMm / 5000);
  const brackets = Math.ceil(ctx.totalHeightMm / spacing) + 1;
  const lines = hydraulic ? 2 : 4;
  rows.push(
    { id: 'rail', label: { fa: 'ریل راهنما', en: 'Guide rails' }, value: `${rail} × ${lines}`, note: { fa: `${hydraulic ? 'دو خط ریل کابین' : 'دو خط کابین و دو خط وزنه'}؛ هر خط حدود ${lengths} شاخه ۵ متری`, en: `${hydraulic ? 'Two car lines' : 'Two car and two counterweight lines'}; about ${lengths} five-metre lengths per line` } },
    { id: 'brackets', label: { fa: 'براکت ریل (هر خط)', en: 'Rail brackets (per line)' }, value: `${brackets}`, note: { fa: `با فاصله‌ی ${spacing} میلی‌متر`, en: `at ${spacing} mm spacing` } },
  );
  const order = (profile: string) => RAIL_PROFILES.indexOf(profile as (typeof RAIL_PROFILES)[number]);
  if (railChoice !== 'auto' && order(railChoice) < order(recommended)) {
    issues.push({ id: 'railLight', status: 'warn', title: { fa: 'ریل سبک‌تر از پیشنهاد', en: 'Rail lighter than suggested' }, detail: { fa: `پروفیل ${railChoice} انتخاب شده ولی برای جرم کل (کابین و بار) معمولاً ${recommended} یا سنگین‌تر پیشنهاد می‌شود. محاسبه‌ی کمانش لازم است.`, en: `${railChoice} is selected but ${recommended} or heavier is usually suggested for this total mass. A buckling calculation is needed.` } });
  }
  if (spacing > 2500) issues.push({ id: 'spacing', status: 'warn', title: { fa: 'فاصله‌ی براکت زیاد', en: 'Wide bracket spacing' }, detail: { fa: `فاصله‌ی ${spacing} میلی‌متر از مقدار رایج ۲۵۰۰ بیشتر است؛ با محاسبه‌ی خیز و کمانش ریل باید اثبات شود.`, en: `${spacing} mm exceeds the common 2500 mm; it must be proven by rail deflection and buckling calculations.` } });

  const gearChoice = pick(specs.safetyGear, COMPONENT_INPUTS.safetyGear);
  const gear = gearChoice === 'auto' ? (speed > 0.63 ? 'progressive' : 'instantaneous') : gearChoice;
  rows.push(
    { id: 'safetyGear', label: { fa: 'ترمز ایمنی (ضدوزنه)', en: 'Safety gear' }, value: gear === 'progressive' ? 'Progressive' : 'Instantaneous', note: { fa: 'ترمز آنی فقط تا ۰٫۶۳ متر بر ثانیه مجاز است', en: 'Instantaneous type is permitted only up to 0.63 m/s' } },
    { id: 'governor', label: { fa: 'سرعت تریپ گاورنر (حداقل)', en: 'Governor tripping speed (min.)' }, value: `${(speed * 1.15).toFixed(2)} m/s`, note: { fa: '۱۱۵٪ سرعت نامی', en: '115% of rated speed' } },
  );
  if (gearChoice === 'instantaneous' && speed > 0.63) {
    issues.push({ id: 'gearSpeed', status: 'fail', title: { fa: 'ترمز آنی برای این سرعت مجاز نیست', en: 'Instantaneous gear not allowed at this speed' }, detail: { fa: `سرعت ${speed} متر بر ثانیه بیش از ۰٫۶۳ است؛ ترمز تدریجی (Progressive) لازم است.`, en: `Speed ${speed} m/s exceeds 0.63; a progressive safety gear is required.` } });
  }

  const bufferChoice = pick(specs.bufferType, COMPONENT_INPUTS.bufferType);
  const buffer = bufferChoice === 'auto' ? (speed <= 1 ? 'spring' : 'oil') : bufferChoice;
  const stroke = buffer === 'spring' ? Math.max(65, Math.round(134.8 * speed * speed)) : Math.round(67.4 * speed * speed);
  rows.push({ id: 'buffer', label: { fa: 'ضربه‌گیر', en: 'Buffers' }, value: `${buffer === 'spring' ? 'Spring' : 'Oil'} · ≥ ${stroke} mm`, note: { fa: 'حداقل کورس بر اساس سرعت نامی؛ فنری تا ۱ متر بر ثانیه', en: 'Minimum stroke from rated speed; spring up to 1 m/s' } });
  if (bufferChoice === 'spring' && speed > 1) {
    issues.push({ id: 'bufferSpeed', status: 'fail', title: { fa: 'ضربه‌گیر فنری برای این سرعت مجاز نیست', en: 'Spring buffer not allowed at this speed' }, detail: { fa: `سرعت ${speed} متر بر ثانیه بیش از ۱ است؛ ضربه‌گیر روغنی لازم است.`, en: `Speed ${speed} m/s exceeds 1; oil buffers are required.` } });
  }

  if (hydraulic) {
    rows.push(
      { id: 'jack', label: { fa: 'کورس جک', en: 'Jack stroke' }, value: `${Math.round(ctx.travelMm)} mm`, note: { fa: 'برابر ارتفاع حرکت (جک مستقیم)', en: 'Equal to travel (direct acting)' } },
      { id: 'valve', label: { fa: 'شیر ایمنی لوله (Rupture valve)', en: 'Rupture valve' }, value: 'Required', note: { fa: 'روی جک نصب می‌شود', en: 'Fitted on the jack' } },
    );
  } else {
    if (ctx.ropes && ctx.ropes > 0 && ctx.ropeSafetyFactor && ctx.ropeSafetyFactor > 0) rows.push({ id: 'ropes', label: { fa: 'طناب‌ها', en: 'Ropes' }, value: `${ctx.ropes} · MBL ratio ${ctx.ropeSafetyFactor}`, note: { fa: 'مقادیر واردشده و MBL سازنده؛ این شاخص تأیید استاندارد نیست.', en: 'Supplied rope count and manufacturer MBL; this ratio is not code approval.' } });
    else rows.push({ id: 'ropes', label: { fa: 'طناب‌ها', en: 'Ropes' }, value: 'نیازمند دیتاشیت', note: { fa: 'برای انتخاب تعداد و ظرفیت طناب، تعداد واقعی و حداقل نیروی گسیختگی هر طناب از دیتاشیت سازنده لازم است.', en: 'Rope count and each rope’s manufacturer minimum breaking load are required before selection.' } });
  }
  rows.push({ id: 'door', label: { fa: 'درب', en: 'Doors' }, value: `${String(specs.doorType ?? '—')} · ${num(specs.doorWidthMm)} mm`, note: { fa: 'درب کابین و درب‌های طبقات هم‌نوع و هم‌عرض', en: 'Car and landing doors of the same type and width' } });
  return { rows, issues, recommendedRail: recommended };
}
