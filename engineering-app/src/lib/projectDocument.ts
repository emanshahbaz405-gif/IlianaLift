import { isElevatorCategory, type ElevatorCategory, type Specs } from '@/lib/elevatorCatalog';

export const CURRENT_PROJECT_SCHEMA_VERSION = 1 as const;

export interface ProjectDocumentV1 {
  schemaVersion: typeof CURRENT_PROJECT_SCHEMA_VERSION;
  equipmentType: 'elevator' | 'escalator';
  category: ElevatorCategory;
  units: {
    length: 'mm';
    mass: 'kg';
    speed: 'm/s';
    angle: 'deg';
  };
  parameters: Specs;
}

export interface ValidProjectInput {
  name: string;
  category: ElevatorCategory;
  specs: Specs;
  schemaVersion: typeof CURRENT_PROJECT_SCHEMA_VERSION;
}

export function createProjectDocument(category: ElevatorCategory, specs: Specs): ProjectDocumentV1 {
  return {
    schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
    equipmentType: category === 'escalator' ? 'escalator' : 'elevator',
    category,
    units: { length: 'mm', mass: 'kg', speed: 'm/s', angle: 'deg' },
    parameters: { ...specs },
  };
}

export function isValidProjectSpecs(value: unknown): value is Specs {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > 80) return false;
  return entries.every(([key, item]) =>
    /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key) &&
    ((typeof item === 'number' && Number.isFinite(item)) ||
      (typeof item === 'string' && item.length <= 128)),
  );
}

export function validateProjectInput(value: unknown): ValidProjectInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 120 || typeof input.category !== 'string' || !isElevatorCategory(input.category)) return null;
  const schemaVersion = input.schemaVersion === undefined ? CURRENT_PROJECT_SCHEMA_VERSION : input.schemaVersion;
  if (schemaVersion !== CURRENT_PROJECT_SCHEMA_VERSION || !isValidProjectSpecs(input.specs)) return null;
  return {
    name,
    category: input.category,
    specs: { ...input.specs },
    schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
  };
}

export function isProjectDocumentV1(value: unknown): value is ProjectDocumentV1 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const document = value as Record<string, unknown>;
  if (document.schemaVersion !== CURRENT_PROJECT_SCHEMA_VERSION ||
      typeof document.category !== 'string' || !isElevatorCategory(document.category) ||
      document.equipmentType !== (document.category === 'escalator' ? 'escalator' : 'elevator') ||
      !isValidProjectSpecs(document.parameters)) return false;
  const units = document.units as Record<string, unknown> | null;
  return Boolean(units && units.length === 'mm' && units.mass === 'kg' && units.speed === 'm/s' && units.angle === 'deg');
}
