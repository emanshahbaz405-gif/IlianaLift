import { CATEGORY_FIELDS, type ElevatorCategory, type FieldKey, type Specs } from '@/lib/elevatorCatalog';
import type { TranslationKey } from '@/i18n/translations';

export type SpecIssue =
  | { key: FieldKey; reason: 'required' }
  | { key: FieldKey; reason: 'range'; min: number; max: number };

export type EstimateId =
  | 'travelHeight'
  | 'shaftWidth'
  | 'shaftDepth'
  | 'pitDepth'
  | 'overheadHeight'
  | 'travelTime'
  | 'motorPower'
  | 'peakPower'
  | 'capacityPerHour'
  | 'cabinArea'
  | 'platformArea'
  | 'escalatorLength'
  | 'escalatorRise'
  | 'escalatorWidth'
  | 'counterweightMass'
  | 'accelTime'
  | 'suggestedRopes'
  | 'ropeSafetyFactor';

export type EstimateUnit = 'mm' | 'm2' | 's' | 'kW' | 'perHour' | 'kg' | 'count' | '-';

export interface Estimate {
  id: EstimateId;
  value: number;
  unit: EstimateUnit;
}

export interface EngineeringReport {
  estimates: Estimate[];
  assumptions: string[];
  calculationSteps: string[];
  limitations: string[];
  calculationLevel: 'conceptual' | 'not_applicable';
}

// ---------------------------------------------------------------------------
// Physical & planning constants (transparent defaults for concept stage)
// ---------------------------------------------------------------------------
const G = 9.80665; // m/s²
const DEFAULT_ACCEL = 0.8; // m/s² – typical comfortable passenger value
const ESCALATOR_REFERENCE_FLOW = 4500;
const ESCALATOR_REFERENCE_WIDTH_MM = 800;
const ESCALATOR_REFERENCE_SPEED = 0.5;
const DOOR_DWELL_SECONDS_PER_STOP = 4;
const PASSENGER_UTILIZATION = 0.8;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function n(specs: Specs, key: FieldKey, fallback = 0): number {
  const value = Number(specs[key]);
  return Number.isFinite(value) ? value : fallback;
}

function optionalN(specs: Specs, key: string, fallback = 0): number {
  const value = Number((specs as Record<string, unknown>)[key]);
  return Number.isFinite(value) ? value : fallback;
}

function s(specs: Specs, key: FieldKey, fallback = ''): string {
  return String(specs[key] ?? fallback);
}

function round(value: number, decimals = 1): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function getEstimate(estimates: Estimate[], id: EstimateId): number {
  return estimates.find((item) => item.id === id)?.value ?? 0;
}

export function validateSpecs(category: ElevatorCategory, specs: Specs): SpecIssue[] {
  const issues: SpecIssue[] = [];
  for (const field of CATEGORY_FIELDS[category]) {
    const value = specs[field.key];
    if (field.kind === 'select') {
      if (typeof value !== 'string' || !field.options.includes(value)) {
        issues.push({ key: field.key, reason: 'required' });
      }
      continue;
    }
    if (value === '' || value === undefined || value === null) {
      issues.push({ key: field.key, reason: 'required' });
      continue;
    }
    const valueNumber = Number(value);
    if (!Number.isFinite(valueNumber)) {
      issues.push({ key: field.key, reason: 'required' });
    } else if (valueNumber < field.min || valueNumber > field.max) {
      issues.push({ key: field.key, reason: 'range', min: field.min, max: field.max });
    }
  }
  return issues;
}

// ---------------------------------------------------------------------------
// Kinematics helper – constant accel / constant speed / constant decel
// ---------------------------------------------------------------------------
function computeTripKinematics(travelM: number, speedMps: number, accel = DEFAULT_ACCEL) {
  if (speedMps <= 0 || travelM <= 0) {
    return {
      accelTime: 0,
      accelDistance: 0,
      constantTime: 0,
      constantDistance: 0,
      totalTime: 0,
      reachesRatedSpeed: false,
    };
  }

  const accelDistance = (speedMps * speedMps) / (2 * accel);
  const reachesRatedSpeed = travelM >= 2 * accelDistance;

  if (reachesRatedSpeed) {
    const accelTime = speedMps / accel;
    const constantDistance = travelM - 2 * accelDistance;
    const constantTime = constantDistance / speedMps;
    const totalTime = 2 * accelTime + constantTime;
    return {
      accelTime,
      accelDistance,
      constantTime,
      constantDistance,
      totalTime,
      reachesRatedSpeed: true,
    };
  }

  // Triangular profile – never reaches rated speed
  const peakSpeed = Math.sqrt(accel * travelM);
  const accelTime = peakSpeed / accel;
  const totalTime = 2 * accelTime;
  return {
    accelTime,
    accelDistance: travelM / 2,
    constantTime: 0,
    constantDistance: 0,
    totalTime,
    reachesRatedSpeed: false,
  };
}

// ---------------------------------------------------------------------------
// Main engineering report
// ---------------------------------------------------------------------------
/**
 * Produces transparent concept-stage estimates with improved kinematics and
 * power modelling. Does not claim code compliance or equipment suitability.
 */
export function computeEngineeringReport(
  category: ElevatorCategory,
  specs: Specs,
  language: 'fa' | 'en' = 'en',
): EngineeringReport {
  const fa = language === 'fa';
  const estimates: Estimate[] = [];
  const assumptions: string[] = [];
  const calculationSteps: string[] = [];
  const limitations: string[] = [];

  // -----------------------------------------------------------------------
  // Escalator branch
  // -----------------------------------------------------------------------
  if (category === 'escalator') {
    const riseMm = n(specs, 'riseMm');
    const angleDeg = n(specs, 'angleDeg', 30);
    const stepWidthMm = n(specs, 'stepWidthMm', 800);
    const speedMps = n(specs, 'speedMps', 0.5);
    const angleRad = (angleDeg * Math.PI) / 180;
    const sinAngle = Math.sin(angleRad);
    const trussLengthMm = sinAngle > 0 ? riseMm / sinAngle : 0;
    const theoreticalFlow =
      (stepWidthMm / ESCALATOR_REFERENCE_WIDTH_MM) *
      ESCALATOR_REFERENCE_FLOW *
      (speedMps / ESCALATOR_REFERENCE_SPEED);

    estimates.push(
      { id: 'escalatorLength', value: round(trussLengthMm, 0), unit: 'mm' },
      { id: 'escalatorRise', value: round(riseMm, 0), unit: 'mm' },
      { id: 'escalatorWidth', value: round(stepWidthMm + 400, 0), unit: 'mm' },
      { id: 'capacityPerHour', value: Math.round(theoreticalFlow), unit: 'perHour' },
    );

    assumptions.push(
      ...(fa
        ? [
            `زاویه شیب ${angleDeg} درجه و ارتفاع قائم ${riseMm} میلی‌متر فرض شده است.`,
            `عرض پله ${stepWidthMm} میلی‌متر و سرعت نامی ${speedMps} متر بر ثانیه است.`,
            'عرض کلی صرفاً برابر عرض پله به‌علاوه ۴۰۰ میلی‌متر فضای افزوده فرضی است.',
          ]
        : [
            `Incline angle is ${angleDeg}° and vertical rise is ${riseMm} mm.`,
            `Step width is ${stepWidthMm} mm and nominal speed is ${speedMps} m/s.`,
            'Overall width is only step width plus a provisional 400 mm allowance.',
          ]),
    );

    calculationSteps.push(
      ...(fa
        ? [
            `طول هندسی تقریبی خرپا = ارتفاع قائم ÷ sin(زاویه) = ${riseMm} ÷ sin(${angleDeg}°) = ${round(trussLengthMm, 0)} میلی‌متر.`,
            `ظرفیت نظری نسبی = ${ESCALATOR_REFERENCE_FLOW} × (${stepWidthMm}/${ESCALATOR_REFERENCE_WIDTH_MM}) × (${speedMps}/${ESCALATOR_REFERENCE_SPEED}) = ${Math.round(theoreticalFlow)} نفر در ساعت.`,
          ]
        : [
            `Approximate truss geometry = rise / sin(angle) = ${riseMm} / sin(${angleDeg}°) = ${round(trussLengthMm, 0)} mm.`,
            `Reference flow estimate = ${ESCALATOR_REFERENCE_FLOW} × (${stepWidthMm}/${ESCALATOR_REFERENCE_WIDTH_MM}) × (${speedMps}/${ESCALATOR_REFERENCE_SPEED}) = ${Math.round(theoreticalFlow)} persons/hour.`,
          ]),
    );

    limitations.push(
      ...(fa
        ? [
            'ظرفیت نمایش‌داده‌شده یک شاخص نظری مقایسه‌ای است، نه ظرفیت عملیاتی تضمین‌شده.',
            'هندسه واقعی خرپا، پاگردها، نرده، دستگیره، محرکه، ترمز، سازه و الزامات استاندارد محاسبه نشده‌اند.',
            'ابعاد نهایی باید از نقشه تأییدشده سازنده و ضوابط محل پروژه استخراج شوند.',
          ]
        : [
            'Displayed flow is a theoretical comparison indicator, not guaranteed operating capacity.',
            'Actual truss, landing, balustrade, handrail, drive, brake, structural and code calculations are not included.',
            'Final dimensions must come from approved manufacturer drawings and applicable local requirements.',
          ]),
    );

    return { calculationLevel: 'conceptual', estimates, assumptions, calculationSteps, limitations };
  }

  // -----------------------------------------------------------------------
  // Common lift parameters
  // -----------------------------------------------------------------------
  const stops = n(specs, 'stops');
  const floorHeightMm = n(specs, 'floorHeightMm');
  const speedMps = n(specs, 'speedMps');
  const travelHeightMm = Math.max(0, (stops - 1) * floorHeightMm);
  const travelHeightM = travelHeightMm / 1000;

  const kinematics = computeTripKinematics(travelHeightM, speedMps, DEFAULT_ACCEL);
  const intermediateStops = Math.max(0, stops - 1);
  const dwellTimeSeconds = intermediateStops * DOOR_DWELL_SECONDS_PER_STOP;
  const oneWayTimeSeconds = kinematics.totalTime + dwellTimeSeconds;

  const ratedPersons = n(specs, 'persons');
  const ratedLoadKg = category === 'passenger' || category === 'home' ? ratedPersons * 75 : n(specs, 'loadKg');
  const carMassKg = n(specs, 'carMassKg');
  if (category === 'passenger' || category === 'home') assumptions.push(fa ? `بار نامی از ${ratedPersons} نفر × ۷۵ کیلوگرم = ${ratedLoadKg} کیلوگرم محاسبه شد.` : `Passenger rated load = ${ratedPersons} persons × 75 kg/person = ${ratedLoadKg} kg.`);
  const efficiencyPercent = n(specs, 'efficiencyPercent', 80);
  const efficiency = Math.max(0.01, Math.min(1, efficiencyPercent / 100));
  const planningAllowance = n(specs, 'serviceFactor', 1.25);
  const driveType = s(specs, 'driveType', 'gearless');
  const arrangement = s(specs, 'arrangement', 'mrl');
  const balanceRatio = n(specs, 'balanceRatio', 0.5);
  const counterweightMassKg = carMassKg + ratedLoadKg * balanceRatio;

  // Traction imbalance (worst of full-up and empty-down)
  const fullLoadUpImbalanceKg = ratedLoadKg * (1 - balanceRatio);
  const emptyCarDownImbalanceKg = ratedLoadKg * balanceRatio;
  const tractionDesignImbalanceKg = Math.max(fullLoadUpImbalanceKg, emptyCarDownImbalanceKg);

  // Hydraulic moving mass
  const hydraulicMovingMassKg = carMassKg + ratedLoadKg;

  const effectiveMovingMassKg =
    driveType === 'hydraulic' ? hydraulicMovingMassKg : tractionDesignImbalanceKg;

  // Steady-state mechanical power at rated speed
  const idealMechanicalPowerKw = (effectiveMovingMassKg * G * speedMps) / 1000;

  // Acceleration force & peak power (concept stage)
  // F_accel ≈ m_eff * a + (for traction the imbalance already includes gravity component)
  const accelForceN = effectiveMovingMassKg * DEFAULT_ACCEL;
  // At the instant of reaching rated speed the power is F * v
  const peakMechanicalPowerKw =
    ((effectiveMovingMassKg * G + accelForceN) * speedMps) / 1000;
  // For hydraulic we keep the same model (conservative)

  const estimatedInputPowerKw = (idealMechanicalPowerKw / efficiency) * planningAllowance;
  const estimatedPeakInputPowerKw = (peakMechanicalPowerKw / efficiency) * planningAllowance;

  // Cabin / platform geometry
  const cabinWidthMm = category === 'car_lift' ? n(specs, 'platformWidthMm') : n(specs, 'cabinWidthMm');
  const cabinDepthMm = category === 'car_lift' ? n(specs, 'platformLengthMm') : n(specs, 'cabinDepthMm');
  const widthAllowanceMm = n(specs, 'shaftClearanceWidthMm');
  const depthAllowanceMm = n(specs, 'shaftClearanceDepthMm');
  const shaftWidthMm = cabinWidthMm + widthAllowanceMm;
  const shaftDepthMm = cabinDepthMm + depthAllowanceMm;
  const pitDepthMm = n(specs, 'pitDepthMm');
  const overheadHeightMm = n(specs, 'overheadHeightMm');
  const cabinAreaM2 = (cabinWidthMm * cabinDepthMm) / 1_000_000;

  // Rope MBL ratio is shown only when the project supplies the actual rope count and manufacturer MBL.
  const ropeCountProvided = optionalN(specs, 'ropeCount');
  const ropeMblKN = optionalN(specs, 'ropeMinBreakingLoadKN');
  const suspensionRatio = optionalN(specs, 'suspensionRatio', 1);
  let ropeSafetyFactor: number | undefined;
  if (driveType !== 'hydraulic' && ropeCountProvided > 0 && ropeMblKN > 0 && (suspensionRatio === 1 || suspensionRatio === 2)) {
    const tensionPerRopeN = (tractionDesignImbalanceKg * G) / (ropeCountProvided * suspensionRatio);
    ropeSafetyFactor = (ropeMblKN * 1000) / Math.max(tensionPerRopeN, 1);
  } else if (driveType !== 'hydraulic') {
    assumptions.push(fa ? 'تعداد طناب و حداقل نیروی گسیختگی واقعی از دیتاشیت سازنده وارد نشده‌اند؛ پیشنهاد تعداد طناب و ضریب MBL تولید نمی‌شود.' : 'Actual rope count and manufacturer minimum breaking load are missing; no rope-count recommendation or MBL ratio is generated.');
  }
  if (category === 'passenger' || category === 'home') {
    assumptions.push(fa ? 'بار نامی آسانسور نفرمحور از تعداد نفرات × ۷۵ کیلوگرم محاسبه شده است.' : 'Passenger rated load is calculated as rated persons × 75 kg/person.');
  }

  // -----------------------------------------------------------------------
  // Populate estimates
  // -----------------------------------------------------------------------
  estimates.push(
    { id: 'travelHeight', value: round(travelHeightMm, 0), unit: 'mm' },
    { id: 'shaftWidth', value: round(shaftWidthMm, 0), unit: 'mm' },
    { id: 'shaftDepth', value: round(shaftDepthMm, 0), unit: 'mm' },
    { id: 'pitDepth', value: round(pitDepthMm, 0), unit: 'mm' },
    { id: 'overheadHeight', value: round(overheadHeightMm, 0), unit: 'mm' },
    { id: 'travelTime', value: round(oneWayTimeSeconds, 1), unit: 's' },
    { id: 'motorPower', value: round(estimatedInputPowerKw, 2), unit: 'kW' },
    { id: 'peakPower', value: round(estimatedPeakInputPowerKw, 2), unit: 'kW' },
    { id: 'accelTime', value: round(kinematics.accelTime, 2), unit: 's' },
  );

  if (driveType !== 'hydraulic') {
    estimates.push({ id: 'counterweightMass', value: round(counterweightMassKg, 0), unit: 'kg' });
    if (ropeSafetyFactor !== undefined) estimates.push({ id: 'ropeSafetyFactor', value: round(ropeSafetyFactor, 2), unit: '-' });
  }

  estimates.push({
    id: category === 'car_lift' ? 'platformArea' : 'cabinArea',
    value: round(cabinAreaM2, 2),
    unit: 'm2',
  });

  if (category === 'passenger' || category === 'home') {
    const persons = n(specs, 'persons');
    const nominalRoundTripSeconds = 2 * oneWayTimeSeconds + 10; // +10 s terminal dwell allowance
    const theoreticalCapacity =
      nominalRoundTripSeconds > 0
        ? (persons * PASSENGER_UTILIZATION * 3600) / nominalRoundTripSeconds
        : 0;
    estimates.push({ id: 'capacityPerHour', value: Math.round(theoreticalCapacity), unit: 'perHour' });
  }

  // -----------------------------------------------------------------------
  // Assumptions (bilingual)
  // -----------------------------------------------------------------------
  assumptions.push(
    ...(fa
      ? [
          `نوع محرکه: ${driveType === 'hydraulic' ? 'هیدرولیک' : driveType === 'geared' ? 'کششی گیربکس‌دار' : 'کششی گیرلس'}؛ آرایش: ${arrangement === 'mrl' ? 'MRL' : 'موتورخانه‌دار'}.`,
          `بار نامی ${ratedLoadKg} kg، جرم کابین ${carMassKg} kg، نسبت تعادل ${balanceRatio}، راندمان کل فرضی ${efficiencyPercent}% و ضریب برنامه‌ریزی ${planningAllowance}.`,
          `شتاب/کاهش سرعت مفهومی ${DEFAULT_ACCEL} m/s² برای محاسبه زمان و توان قله استفاده شده است.`,
          `فضای افزوده چاه ${widthAllowanceMm} mm در عرض و ${depthAllowanceMm} mm در عمق ورودی کاربر است.`,
          `چاهک ${pitDepthMm} mm و بالاسری ${overheadHeightMm} mm ورودی کاربر هستند و از جدول استاندارد استخراج نشده‌اند.`,
        ]
      : [
          `Drive: ${driveType}; arrangement: ${arrangement}.`,
          `Rated load ${ratedLoadKg} kg, car mass ${carMassKg} kg, balance ratio ${balanceRatio}, assumed overall efficiency ${efficiencyPercent}%, planning allowance ${planningAllowance}.`,
          `Conceptual acceleration/deceleration of ${DEFAULT_ACCEL} m/s² used for trip time and peak power.`,
          `Shaft allowances are user inputs: ${widthAllowanceMm} mm width and ${depthAllowanceMm} mm depth.`,
          `Pit (${pitDepthMm} mm) and overhead (${overheadHeightMm} mm) are user-entered values, not code-derived.`,
        ]),
  );

  // -----------------------------------------------------------------------
  // Calculation steps (transparent)
  // -----------------------------------------------------------------------
  calculationSteps.push(
    ...(fa
      ? [
          `ارتفاع کورس = (تعداد توقف − ۱) × ارتفاع طبقه = (${stops} − ۱) × ${floorHeightMm} = ${travelHeightMm} mm.`,
          kinematics.reachesRatedSpeed
            ? `کینماتیک: فاصله شتاب = v²/(2a) = ${round(kinematics.accelDistance, 3)} m؛ زمان شتاب = ${round(kinematics.accelTime, 2)} s؛ زمان سرعت ثابت = ${round(kinematics.constantTime, 2)} s.`
            : `کینماتیک مثلثی (سرعت نامی حاصل نمی‌شود): زمان شتاب/کاهش = ${round(kinematics.accelTime, 2)} s.`,
          `زمان توقف میانی فرضی = ${intermediateStops} × ${DOOR_DWELL_SECONDS_PER_STOP} = ${dwellTimeSeconds} s؛ زمان یک‌طرفه مدل = ${round(oneWayTimeSeconds, 2)} s.`,
          driveType === 'hydraulic'
            ? `هیدرولیک – توان مکانیکی ایده‌آل سرعت ثابت = (جرم کابین + بار) × g × v / 1000 = ${round(idealMechanicalPowerKw, 3)} kW.`
            : `کششی – جرم نامتعادل مبنا = max[بار×(۱−نسبت)، بار×نسبت] = ${round(tractionDesignImbalanceKg, 1)} kg؛ توان مکانیکی سرعت ثابت = ${round(idealMechanicalPowerKw, 3)} kW.`,
          `توان ورودی تخمینی سرعت ثابت پس از راندمان و ضریب افزوده = ${round(estimatedInputPowerKw, 2)} kW.`,
          `توان قله مفهومی (شتاب + گرانش) ≈ ${round(estimatedPeakInputPowerKw, 2)} kW.`,
          driveType !== 'hydraulic'
            ? `جرم استاتیکی اولیه وزنه تعادل = جرم کابین + نسبت تعادل × بار = ${round(counterweightMassKg, 1)} kg.`
            : '',
          `پاکت اولیه چاه = ابعاد کابین + فضای افزوده: ${cabinWidthMm} + ${widthAllowanceMm} = ${shaftWidthMm} mm و ${cabinDepthMm} + ${depthAllowanceMm} = ${shaftDepthMm} mm.`,
          driveType !== 'hydraulic'
            ? `پیشنهاد مفهومی تعداد طناب (ضریب ایمنی ≥ ${MIN_ROPE_SAFETY_FACTOR}): ≈ ${suggestedRopes} رشته؛ ضریب ایمنی تقریبی ${round(ropeSafetyFactor, 1)}.`
            : '',
        ].filter(Boolean)
      : [
          `Travel = (stops − 1) × floor height = (${stops} − 1) × ${floorHeightMm} = ${travelHeightMm} mm.`,
          kinematics.reachesRatedSpeed
            ? `Kinematics: accel distance = v²/(2a) = ${round(kinematics.accelDistance, 3)} m; accel time = ${round(kinematics.accelTime, 2)} s; constant-speed time = ${round(kinematics.constantTime, 2)} s.`
            : `Triangular profile (rated speed not reached): accel/decel time = ${round(kinematics.accelTime, 2)} s.`,
          `Assumed intermediate dwell = ${intermediateStops} × ${DOOR_DWELL_SECONDS_PER_STOP} = ${dwellTimeSeconds} s; modelled one-way time = ${round(oneWayTimeSeconds, 2)} s.`,
          driveType === 'hydraulic'
            ? `Hydraulic – ideal constant-speed mechanical power = (car + load) × g × v / 1000 = ${round(idealMechanicalPowerKw, 3)} kW.`
            : `Traction – design imbalance = max[load×(1−ratio), load×ratio] = ${round(tractionDesignImbalanceKg, 1)} kg; constant-speed mechanical power = ${round(idealMechanicalPowerKw, 3)} kW.`,
          `Estimated constant-speed input after efficiency & planning allowance = ${round(estimatedInputPowerKw, 2)} kW.`,
          `Conceptual peak input (accel + gravity component) ≈ ${round(estimatedPeakInputPowerKw, 2)} kW.`,
          driveType !== 'hydraulic'
            ? `Preliminary static counterweight = car mass + balance ratio × rated load = ${round(counterweightMassKg, 1)} kg.`
            : '',
          `Preliminary shaft envelope = cabin + allowances: ${cabinWidthMm} + ${widthAllowanceMm} = ${shaftWidthMm} mm; ${cabinDepthMm} + ${depthAllowanceMm} = ${shaftDepthMm} mm.`,
          driveType !== 'hydraulic'
            ? `Conceptual rope suggestion (safety factor ≥ ${MIN_ROPE_SAFETY_FACTOR}): ≈ ${suggestedRopes} ropes; approximate safety factor ${round(ropeSafetyFactor, 1)}.`
            : '',
        ].filter(Boolean)),
  );

  // -----------------------------------------------------------------------
  // Limitations
  // -----------------------------------------------------------------------
  if (category === 'passenger' || category === 'home') {
    limitations.push(
      fa
        ? 'ظرفیت نفر بر ساعت با مدل ساده رفت‌وبرگشت و ضریب بهره‌برداری ثابت محاسبه شده و جایگزین تحلیل ترافیک آسانسور نیست.'
        : 'Persons/hour uses a simplified round-trip model and fixed utilization; it is not a traffic analysis.',
    );
  }

  limitations.push(
    ...(fa
      ? [
          'این خروجی فقط ابزار برآورد مرحله مفهومی است؛ انتخاب موتور، درایو، جک، پاوریونیت، سیم‌بکسل، فلکه، ریل یا تجهیزات ایمنی را تأیید نمی‌کند.',
          'مدل توان شتاب و گشتاور راه‌اندازی، اینرسی دورانی، جرم و کشش سیم‌بکسل کامل، نسبت تعلیق واقعی، قطر فلکه، افت فشار، دبی پمپ، سطح و تعداد جک، چرخه کاری، تعداد استارت در ساعت، محدودیت حرارتی و اطلاعات سازنده را پوشش کامل نمی‌دهد.',
          'برای هیدرولیک، توان محاسبه‌شده برآورد ایده‌آل بالابری است؛ فشار، دبی، قطر جک، آرایش مستقیم/غیرمستقیم و تلفات مدار محاسبه نشده‌اند.',
          'ابعاد چاه، چاهک و بالاسری بر اساس فواصل واقعی اجزا و الزامات استاندارد محاسبه نشده‌اند؛ آن‌ها صرفاً ورودی/پاکت مفهومی هستند.',
          'پیشنهاد تعداد طناب و ضریب ایمنی بسیار تقریبی و صرفاً برای آگاهی اولیه است و باید با محاسبات سازنده و استاندارد جایگزین شود.',
          'پیش از خرید، ساخت یا نصب، مهندس آسانسور دارای صلاحیت و سازنده باید محاسبات مستقل، نقشه‌های تأییدشده، بارهای سازه‌ای، الزامات الکتریکی و استاندارد لازم‌الاجرا را بررسی و تأیید کنند.',
        ]
      : [
          'This is a concept-stage estimation aid; it does not approve motor, drive, jack, power unit, ropes, sheaves, guide rails or safety equipment selection.',
          'The power model is simplified: full starting torque, rotational inertia, complete rope mass & traction, actual reeving ratio, sheave diameter, pressure drop, pump flow, cylinder area/count, duty cycle, starts/hour, thermal limits and manufacturer data are not fully covered.',
          'For hydraulic systems, calculated power is an ideal lifting estimate; pressure, flow, jack diameter, direct/indirect arrangement and circuit losses are not calculated.',
          'Shaft, pit and overhead dimensions are not derived from actual component clearances or applicable code; they are conceptual inputs/envelopes only.',
          'Rope count and safety-factor suggestion is highly approximate and for early awareness only; it must be replaced by manufacturer and code calculations.',
          'Before procurement, construction or installation, a qualified lift engineer and manufacturer must independently verify calculations, approved drawings, structural loads, electrical requirements and applicable standards.',
        ]),
  );

  return { calculationLevel: 'conceptual', estimates, assumptions, calculationSteps, limitations };
}

export function computeEstimates(category: ElevatorCategory, specs: Specs): Estimate[] {
  return computeEngineeringReport(category, specs).estimates;
}

export function getWarnings(category: ElevatorCategory, specs: Specs): TranslationKey[] {
  if (category === 'escalator') return [];

  const warnings: TranslationKey[] = [];
  const speed = n(specs, 'speedMps');
  const stops = n(specs, 'stops');

  if (speed > 1) warnings.push('designer.warnSpeed');
  if (stops > 10) warnings.push('designer.warnStops');

  const driveType = s(specs, 'driveType');
  if (driveType === 'hydraulic' && speed > 0.63) warnings.push('designer.warnHydraulicSpeed');
  if (driveType !== 'hydraulic' && n(specs, 'balanceRatio') < 0.4) warnings.push('designer.warnBalance');
  if (n(specs, 'efficiencyPercent') < 65) warnings.push('designer.warnEfficiency');

  if (category === 'passenger' || category === 'home') {
    const persons = n(specs, 'persons');
    const area = (n(specs, 'cabinWidthMm') * n(specs, 'cabinDepthMm')) / 1e6;
    if (area < persons * 0.2) warnings.push('designer.warnCapacity');
  }

  return warnings;
}
