export const CATEGORIES = [
  'passenger',
  'freight',
  'hospital',
  'home',
  'car_lift',
  'industrial',
  'escalator',
] as const;

export type ElevatorCategory = (typeof CATEGORIES)[number];

export type SpecValue = number | string;
export type Specs = Record<string, SpecValue>;

export type FieldKey =
  | 'persons'
  | 'loadKg'
  | 'stops'
  | 'floorHeightMm'
  | 'speedMps'
  | 'cabinWidthMm'
  | 'cabinDepthMm'
  | 'cabinHeightMm'
  | 'doorType'
  | 'doorWidthMm'
  | 'finish'
  | 'platformLengthMm'
  | 'platformWidthMm'
  | 'riseMm'
  | 'angleDeg'
  | 'stepWidthMm'
  | 'driveType'
  | 'arrangement'
  | 'carMassKg'
  | 'balanceRatio'
  | 'efficiencyPercent'
  | 'serviceFactor'
  | 'shaftClearanceWidthMm'
  | 'shaftClearanceDepthMm'
  | 'pitDepthMm'
  | 'overheadHeightMm';

export interface NumberField {
  key: FieldKey;
  kind: 'number';
  min: number;
  max: number;
  step: number;
  unit?: 'kg' | 'mm' | 'm/s' | 'deg';
  default: number;
}

export interface SelectField {
  key: FieldKey;
  kind: 'select';
  options: readonly string[];
  default: string;
}

export type FieldDef = NumberField | SelectField;

const DOOR_OPTIONS = ['side_slide', 'center_open', 'telescopic'] as const;
const FINISH_OPTIONS = ['stainless', 'painted', 'mirror', 'glass'] as const;
const DRIVE_OPTIONS = ['gearless', 'geared', 'hydraulic'] as const;
const ARRANGEMENT_OPTIONS = ['mrl', 'machine_room'] as const;

const f = {
  persons: (min: number, max: number, def: number): NumberField => ({
    key: 'persons', kind: 'number', min, max, step: 1, default: def,
  }),
  loadKg: (min: number, max: number, step: number, def: number): NumberField => ({
    key: 'loadKg', kind: 'number', min, max, step, unit: 'kg', default: def,
  }),
  stops: (min: number, max: number, def: number): NumberField => ({
    key: 'stops', kind: 'number', min, max, step: 1, default: def,
  }),
  floorHeightMm: (min: number, max: number, def: number): NumberField => ({
    key: 'floorHeightMm', kind: 'number', min, max, step: 50, unit: 'mm', default: def,
  }),
  speedMps: (min: number, max: number, step: number, def: number): NumberField => ({
    key: 'speedMps', kind: 'number', min, max, step, unit: 'm/s', default: def,
  }),
  cabinWidthMm: (min: number, max: number, def: number): NumberField => ({
    key: 'cabinWidthMm', kind: 'number', min, max, step: 50, unit: 'mm', default: def,
  }),
  cabinDepthMm: (min: number, max: number, def: number): NumberField => ({
    key: 'cabinDepthMm', kind: 'number', min, max, step: 50, unit: 'mm', default: def,
  }),
  cabinHeightMm: (min: number, max: number, def: number): NumberField => ({
    key: 'cabinHeightMm', kind: 'number', min, max, step: 50, unit: 'mm', default: def,
  }),
  doorWidthMm: (min: number, max: number, def: number): NumberField => ({
    key: 'doorWidthMm', kind: 'number', min, max, step: 50, unit: 'mm', default: def,
  }),
  doorType: (options: readonly string[], def: string): SelectField => ({
    key: 'doorType', kind: 'select', options, default: def,
  }),
  finish: (options: readonly string[], def: string): SelectField => ({
    key: 'finish', kind: 'select', options, default: def,
  }),
  driveType: (def = 'gearless'): SelectField => ({ key: 'driveType', kind: 'select', options: DRIVE_OPTIONS, default: def }),
  arrangement: (def = 'mrl'): SelectField => ({ key: 'arrangement', kind: 'select', options: ARRANGEMENT_OPTIONS, default: def }),
  carMassKg: (def = 900): NumberField => ({ key: 'carMassKg', kind: 'number', min: 150, max: 12000, step: 10, unit: 'kg', default: def }),
  balanceRatio: (def = 0.5): NumberField => ({ key: 'balanceRatio', kind: 'number', min: 0.35, max: 0.55, step: 0.01, default: def }),
  efficiencyPercent: (def = 80): NumberField => ({ key: 'efficiencyPercent', kind: 'number', min: 50, max: 95, step: 1, default: def }),
  serviceFactor: (def = 1.25): NumberField => ({ key: 'serviceFactor', kind: 'number', min: 1, max: 2, step: 0.05, default: def }),
  shaftClearanceWidthMm: (def = 350): NumberField => ({ key: 'shaftClearanceWidthMm', kind: 'number', min: 100, max: 1500, step: 10, unit: 'mm', default: def }),
  shaftClearanceDepthMm: (def = 950): NumberField => ({ key: 'shaftClearanceDepthMm', kind: 'number', min: 100, max: 1800, step: 10, unit: 'mm', default: def }),
  pitDepthMm: (def = 1500): NumberField => ({ key: 'pitDepthMm', kind: 'number', min: 300, max: 4000, step: 50, unit: 'mm', default: def }),
  overheadHeightMm: (def = 3600): NumberField => ({ key: 'overheadHeightMm', kind: 'number', min: 1800, max: 6000, step: 50, unit: 'mm', default: def }),
};

export const CATEGORY_FIELDS: Record<ElevatorCategory, FieldDef[]> = {
  passenger: [
    f.persons(2, 50, 8),
    f.loadKg(320, 4000, 10, 630),
    f.stops(2, 60, 10),
    f.floorHeightMm(2500, 5000, 3200),
    f.speedMps(0.5, 4, 0.1, 1),
    f.cabinWidthMm(900, 2200, 1200),
    f.cabinDepthMm(900, 2200, 1500),
    f.doorType(DOOR_OPTIONS, 'side_slide'),
    f.doorWidthMm(700, 1400, 900),
    f.finish(FINISH_OPTIONS, 'stainless'),
    f.driveType(), f.arrangement(), f.carMassKg(900), f.balanceRatio(), f.efficiencyPercent(), f.serviceFactor(),
    f.shaftClearanceWidthMm(), f.shaftClearanceDepthMm(), f.pitDepthMm(), f.overheadHeightMm(),
  ],
  freight: [
    f.loadKg(500, 10000, 50, 2000),
    f.stops(2, 20, 4),
    f.floorHeightMm(2500, 6000, 3500),
    f.speedMps(0.25, 1.6, 0.05, 0.5),
    f.cabinWidthMm(1200, 3000, 1800),
    f.cabinDepthMm(1500, 4000, 2400),
    f.cabinHeightMm(2200, 3500, 2500),
    f.doorType(['side_slide', 'center_open'], 'side_slide'),
    f.doorWidthMm(1000, 2600, 1500),
    f.finish(['painted', 'stainless'], 'painted'),
    f.driveType('geared'), f.arrangement('machine_room'), f.carMassKg(1800), f.balanceRatio(), f.efficiencyPercent(), f.serviceFactor(),
    f.shaftClearanceWidthMm(450), f.shaftClearanceDepthMm(1100), f.pitDepthMm(1600), f.overheadHeightMm(3800),
  ],
  hospital: [
    f.loadKg(1600, 2500, 50, 1600),
    f.stops(2, 30, 6),
    f.floorHeightMm(3000, 5000, 3600),
    f.speedMps(0.5, 1.75, 0.05, 1),
    f.cabinWidthMm(1100, 1600, 1100),
    f.cabinDepthMm(2100, 2700, 2300),
    f.doorType(['center_open', 'telescopic'], 'center_open'),
    f.doorWidthMm(1000, 1400, 1100),
    f.finish(['stainless', 'painted'], 'stainless'),
    f.driveType(), f.arrangement(), f.carMassKg(1400), f.balanceRatio(), f.efficiencyPercent(), f.serviceFactor(),
    f.shaftClearanceWidthMm(400), f.shaftClearanceDepthMm(1100), f.pitDepthMm(1600), f.overheadHeightMm(3800),
  ],
  home: [
    f.persons(1, 6, 4),
    f.loadKg(225, 630, 5, 320),
    f.stops(2, 5, 3),
    f.floorHeightMm(2500, 4000, 3000),
    f.speedMps(0.15, 0.4, 0.05, 0.3),
    f.cabinWidthMm(800, 1100, 900),
    f.cabinDepthMm(900, 1400, 1100),
    f.doorType(['side_slide'], 'side_slide'),
    f.doorWidthMm(700, 900, 800),
    f.finish(FINISH_OPTIONS, 'painted'),
    f.driveType('hydraulic'), f.arrangement('machine_room'), f.carMassKg(650), f.balanceRatio(), f.efficiencyPercent(75), f.serviceFactor(),
    f.shaftClearanceWidthMm(300), f.shaftClearanceDepthMm(700), f.pitDepthMm(900), f.overheadHeightMm(2800),
  ],
  car_lift: [
    f.loadKg(2000, 5000, 50, 3000),
    f.stops(2, 8, 3),
    f.floorHeightMm(2600, 4000, 3000),
    f.speedMps(0.1, 0.3, 0.01, 0.15),
    {
      key: 'platformLengthMm', kind: 'number', min: 4500, max: 7000, step: 50, unit: 'mm', default: 5500,
    },
    {
      key: 'platformWidthMm', kind: 'number', min: 2000, max: 3000, step: 50, unit: 'mm', default: 2500,
    },
    f.driveType('hydraulic'), f.arrangement('machine_room'), f.carMassKg(1800), f.balanceRatio(), f.efficiencyPercent(75), f.serviceFactor(),
    f.shaftClearanceWidthMm(500), f.shaftClearanceDepthMm(900), f.pitDepthMm(1000), f.overheadHeightMm(3000),
  ],
  industrial: [
    f.loadKg(1000, 20000, 100, 5000),
    f.stops(2, 12, 3),
    f.floorHeightMm(3000, 8000, 4500),
    f.speedMps(0.1, 1, 0.05, 0.4),
    f.cabinWidthMm(1500, 4000, 2400),
    f.cabinDepthMm(1500, 5000, 3000),
    f.cabinHeightMm(2400, 4500, 3000),
    f.doorType(['side_slide', 'center_open'], 'center_open'),
    f.doorWidthMm(1200, 3500, 2000),
    f.finish(['painted', 'stainless'], 'painted'),
    f.driveType('geared'), f.arrangement('machine_room'), f.carMassKg(3000), f.balanceRatio(), f.efficiencyPercent(75), f.serviceFactor(1.4),
    f.shaftClearanceWidthMm(500), f.shaftClearanceDepthMm(1200), f.pitDepthMm(1800), f.overheadHeightMm(4000),
  ],
  escalator: [
    {
      key: 'riseMm', kind: 'number', min: 1500, max: 15000, step: 100, unit: 'mm', default: 4500,
    },
    { key: 'angleDeg', kind: 'select', options: ['30', '35'], default: '30' },
    { key: 'stepWidthMm', kind: 'select', options: ['600', '800', '1000'], default: '800' },
    { key: 'speedMps', kind: 'select', options: ['0.5', '0.65', '0.75'], default: '0.5' },
  ],
};

export function buildDefaultSpecs(category: ElevatorCategory): Specs {
  const specs: Specs = {};
  for (const field of CATEGORY_FIELDS[category]) {
    specs[field.key] = field.default;
  }
  return specs;
}

export function isElevatorCategory(value: string): value is ElevatorCategory {
  return (CATEGORIES as readonly string[]).includes(value);
}
