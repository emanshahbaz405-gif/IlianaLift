import type { ElevatorCategory, Specs } from '@/lib/elevatorCatalog';

export type CheckStatus = 'pass' | 'warn' | 'fail';
export interface StandardCheck {
  id: string;
  status: CheckStatus;
  title: { fa: string; en: string };
  detail: { fa: string; en: string };
  ref: string;
}

// EN 81-20:2020 Table 6 — rated load (kg) to maximum available car area (m²).
const AREA_TABLE: Array<[number, number]> = [
  [100, 0.37], [180, 0.58], [225, 0.70], [300, 0.90], [375, 1.10], [400, 1.17], [450, 1.30], [525, 1.45],
  [600, 1.60], [630, 1.66], [675, 1.75], [750, 1.90], [800, 2.00], [825, 2.05], [900, 2.20], [975, 2.35],
  [1000, 2.40], [1050, 2.50], [1125, 2.65], [1200, 2.80], [1250, 2.90], [1275, 2.95], [1350, 3.10],
  [1425, 3.25], [1500, 3.40], [1600, 3.56],
];

export function maxCarAreaForLoad(loadKg: number): number {
  if (loadKg > 1600) return Math.round((3.56 + ((loadKg - 1600) / 100) * 0.16) * 100) / 100;
  // Intermediate loads use the next higher row of the table, as the standard requires.
  const row = AREA_TABLE.find(([load]) => load >= loadKg) ?? AREA_TABLE[AREA_TABLE.length - 1];
  return row[1];
}

const num = (value: unknown) => { const n = Number(value); return Number.isFinite(n) ? n : 0; };
const AREA_CATEGORIES: ElevatorCategory[] = ['passenger', 'hospital', 'home'];

export interface CheckContext { overheadMm: number; travelMm: number }

const REQUIRED: Record<string, [string, string]> = {
  loadKg: ['ظرفیت (کیلوگرم)', 'rated load'], stops: ['تعداد توقف', 'stops'], floorHeightMm: ['ارتفاع طبقه', 'floor height'], speedMps: ['سرعت', 'speed'],
  cabinWidthMm: ['عرض کابین', 'car width'], cabinDepthMm: ['عمق کابین', 'car depth'], cabinHeightMm: ['ارتفاع کابین', 'car height'], doorWidthMm: ['عرض درب', 'door width'],
};

export function checkStandards(category: ElevatorCategory, specs: Specs, pitDepthMm: number, ctx?: CheckContext): StandardCheck[] {
  if (category === 'escalator') return [];
  const checks: StandardCheck[] = [];
  const missing = Object.entries(REQUIRED).filter(([key]) => key in specs && !(num(specs[key]) > 0) && !(category === 'car_lift' && key.startsWith('cabin')));
  if (missing.length > 0) {
    checks.push({
      id: 'incomplete', status: 'fail', ref: 'Engine input',
      title: { fa: 'اطلاعات ناقص است', en: 'Incomplete data' },
      detail: {
        fa: `مقدار این موارد خالی یا صفر است و موتور طراحی نمی‌تواند نتیجه‌ی قابل‌اعتماد بدهد: ${missing.map(([, label]) => label[0]).join('، ')}.`,
        en: `These values are empty or zero, so the engine cannot give a reliable result: ${missing.map(([, label]) => label[1]).join(', ')}.`,
      },
    });
  }
  const speed = num(specs.speedMps);
  const stopsCount = num(specs.stops);
  const drive = String(specs.driveType ?? '');
  const mrl = String(specs.arrangement ?? '') === 'mrl' && drive !== 'hydraulic';
  const add = (id: string, status: CheckStatus, ref: string, titleFa: string, titleEn: string, fa: string, en: string) => checks.push({ id, status, ref, title: { fa: titleFa, en: titleEn }, detail: { fa, en } });
  if (drive === 'hydraulic') {
    if (speed > 1) add('hydSpeed', 'warn', 'Typical practice', 'سرعت در آسانسور هیدرولیک', 'Speed on a hydraulic lift', `سرعت ${speed} متر بر ثانیه است. آسانسور هیدرولیک معمولاً تا ۱ متر بر ثانیه ساخته می‌شود و سرعت بالاتر باعث گرمای روغن و هزینه‌ی زیاد می‌شود؛ کششی را بررسی کنید.`, `Speed is ${speed} m/s. Hydraulic lifts are usually built up to 1 m/s; higher speeds heat the oil and add cost. Consider traction.`);
    const travelM = (ctx?.travelMm ?? 0) / 1000;
    if (stopsCount > 8 || travelM > 21) add('hydRise', 'warn', 'Typical practice', 'ارتفاع حرکت در آسانسور هیدرولیک', 'Rise of a hydraulic lift', `${stopsCount} توقف و حدود ${travelM.toFixed(1)} متر حرکت است. هیدرولیک معمولاً برای حداکثر حدود ۸ توقف یا ۲۱ متر مناسب است؛ برای ارتفاع بیشتر، کششی توصیه می‌شود.`, `${stopsCount} stops and about ${travelM.toFixed(1)} m of travel. Hydraulic suits roughly up to 8 stops or 21 m; traction is advised above that.`);
  } else {
    if (drive === 'geared' && speed > 1.75) add('gearedSpeed', 'warn', 'Typical practice', 'سرعت با ماشین گیربکسی', 'Speed with a geared machine', `سرعت ${speed} متر بر ثانیه است. ماشین گیربکسی معمولاً تا ۱٫۷۵ متر بر ثانیه مناسب است؛ گیرلس را در نظر بگیرید.`, `Speed is ${speed} m/s. Geared machines are usually suited up to 1.75 m/s; consider gearless.`);
    if (mrl && speed > 2) add('mrlSpeed', 'warn', 'Manufacturer data', 'سرعت در آسانسور MRL', 'Speed on an MRL lift', `سرعت ${speed} متر بر ثانیه است. بیشتر مدل‌های MRL تا حدود ۲ متر بر ثانیه طراحی می‌شوند؛ از سازنده‌ی ماشین تأیید بگیرید.`, `Speed is ${speed} m/s. Most MRL models are designed up to about 2 m/s; confirm with the machine manufacturer.`);
    if (mrl && num(specs.loadKg) > 1600) add('mrlLoad', 'warn', 'Manufacturer data', 'ظرفیت در آسانسور MRL', 'Capacity on an MRL lift', `ظرفیت ${num(specs.loadKg)} کیلوگرم است. مدل‌های MRL معمولاً تا ۱۶۰۰ کیلوگرم عرضه می‌شوند؛ موتورخانه‌دار را بررسی کنید.`, `Capacity is ${num(specs.loadKg)} kg. MRL models are usually offered up to 1600 kg; consider a machine-room design.`);
    const overhead = ctx?.overheadMm ?? 0;
    const carHeight = num(specs.cabinHeightMm) || 2200; // standard interior height when not entered
    if (overhead > 0 && carHeight > 0 && speed > 0 && category !== 'car_lift') {
      const needed = Math.round(carHeight + 1000 + 35 * speed * speed);
      add('overhead', overhead >= needed ? 'pass' : 'fail', 'EN 81-20, 5.2.5.7 (approx.)', 'ارتفاع سربار', 'Overhead height', overhead >= needed ? `سربار ${Math.round(overhead)} میلی‌متر برای سرعت ${speed} کافی به نظر می‌رسد (حداقل تقریبی ${needed}).` : `سربار ${Math.round(overhead)} میلی‌متر است ولی برای سرعت ${speed} و کابین ${carHeight} میلی‌متری حداقل تقریبی ${needed} لازم است. سربار را افزایش دهید یا سرعت را کم کنید.`, overhead >= needed ? `Overhead of ${Math.round(overhead)} mm looks sufficient for ${speed} m/s (approx. minimum ${needed}).` : `Overhead is ${Math.round(overhead)} mm but about ${needed} mm is needed for ${speed} m/s and a ${carHeight} mm car. Increase the overhead or reduce the speed.`);
    }
    if (speed > 1.6 && pitDepthMm > 0 && pitDepthMm < 1500) add('pitSpeed', 'warn', 'Typical practice', 'عمق چاله و سرعت', 'Pit depth and speed', `برای سرعت بالاتر از ۱٫۶ متر بر ثانیه معمولاً چاله‌ی حدود ۱۵۰۰ میلی‌متر یا بیشتر لازم می‌شود؛ مقدار فعلی ${Math.round(pitDepthMm)} است.`, `Above 1.6 m/s a pit of about 1500 mm or more is usually needed; the current value is ${Math.round(pitDepthMm)} mm.`);
  }

  const width = category === 'car_lift' ? num(specs.platformWidthMm) : num(specs.cabinWidthMm);
  const depth = category === 'car_lift' ? num(specs.platformLengthMm) : num(specs.cabinDepthMm);
  const load = num(specs.loadKg);
  const area = (width * depth) / 1e6;

  if (AREA_CATEGORIES.includes(category) && load > 0 && width > 0 && depth > 0) {
    const max = maxCarAreaForLoad(load);
    const ratio = area / max;
    const status: CheckStatus = ratio > 1 ? 'fail' : ratio < 0.7 ? 'warn' : 'pass';
    checks.push({
      id: 'carArea', status, ref: 'EN 81-20, Table 6',
      title: { fa: 'مساحت کابین نسبت به ظرفیت', en: 'Car area versus rated load' },
      detail: {
        fa: `مساحت کابین ${area.toFixed(2)} مترمربع است؛ حداکثر مجاز برای ${load} کیلوگرم ${max.toFixed(2)} مترمربع است.${status === 'fail' ? ' کابین بزرگ‌تر از حد مجاز است؛ ظرفیت را افزایش یا ابعاد را کم کنید.' : status === 'warn' ? ' کابین خیلی کوچک‌تر از حد مجاز است و ظرفیت را می‌توان کمتر انتخاب کرد.' : ''}`,
        en: `Car area is ${area.toFixed(2)} m²; the maximum for ${load} kg is ${max.toFixed(2)} m².${status === 'fail' ? ' The car is larger than allowed: raise the rated load or reduce the car size.' : status === 'warn' ? ' The car is well below the maximum; a lower rated load may suffice.' : ''}`,
      },
    });
  }

  const persons = num(specs.persons);
  if (AREA_CATEGORIES.includes(category) && persons > 0 && load > 0) {
    const fromLoad = Math.floor(load / 75);
    const status: CheckStatus = persons > fromLoad ? 'fail' : persons < fromLoad - 1 ? 'warn' : 'pass';
    checks.push({
      id: 'persons', status, ref: 'EN 81-20, 5.4.2.3 (75 kg per person)',
      title: { fa: 'تعداد نفرات نسبت به ظرفیت', en: 'Passengers versus rated load' },
      detail: {
        fa: `${load} کیلوگرم با ۷۵ کیلوگرم برای هر نفر، حداکثر ${fromLoad} نفر است؛ مقدار واردشده ${persons} نفر است.`,
        en: `${load} kg at 75 kg per person allows up to ${fromLoad} persons; the entered value is ${persons}.`,
      },
    });
  }

  const height = num(specs.cabinHeightMm);
  if (height > 0 && category !== 'car_lift') {
    checks.push({
      id: 'carHeight', status: height >= 2000 ? 'pass' : 'fail', ref: 'EN 81-20, 5.4.3',
      title: { fa: 'ارتفاع داخلی کابین', en: 'Car interior height' },
      detail: {
        fa: `ارتفاع ${height} میلی‌متر است؛ حداقل ۲۰۰۰ میلی‌متر لازم است.`,
        en: `Height is ${height} mm; at least 2000 mm is required.`,
      },
    });
  }

  const door = num(specs.doorWidthMm);
  if (door > 0 && width > 0 && category !== 'car_lift') {
    const status: CheckStatus = door > width ? 'fail' : door < 800 && category !== 'freight' && category !== 'industrial' ? 'warn' : 'pass';
    checks.push({
      id: 'doorWidth', status, ref: 'EN 81-20 / EN 81-70',
      title: { fa: 'عرض درب', en: 'Door width' },
      detail: {
        fa: door > width ? `عرض درب (${door}) بیشتر از عرض کابین (${width}) است.` : status === 'warn' ? `عرض درب ${door} میلی‌متر است؛ برای دسترسی معلولان ۸۰۰ میلی‌متر یا بیشتر توصیه می‌شود.` : `عرض درب ${door} میلی‌متر و متناسب با کابین است.`,
        en: door > width ? `Door width (${door}) exceeds car width (${width}).` : status === 'warn' ? `Door width is ${door} mm; 800 mm or more is recommended for accessibility.` : `Door width of ${door} mm fits the car.`,
      },
    });
  }

  if (pitDepthMm > 0 && category !== 'car_lift') {
    checks.push({
      id: 'pit', status: pitDepthMm >= 1000 ? 'pass' : 'warn', ref: 'EN 81-20, 5.2.5 (indicative)',
      title: { fa: 'عمق چاله', en: 'Pit depth' },
      detail: {
        fa: `عمق چاله ${Math.round(pitDepthMm)} میلی‌متر است. مقدار نهایی به سرعت و فضای پناه‌گاه بستگی دارد و باید مهندس تأیید کند.`,
        en: `Pit depth is ${Math.round(pitDepthMm)} mm. The final value depends on speed and refuge space and must be confirmed by the engineer.`,
      },
    });
  }
  return checks;
}
