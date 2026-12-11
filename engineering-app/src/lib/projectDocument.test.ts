declare function describe(name: string, fn: () => void): void;
declare function it(name: string, fn: () => void): void;
declare function expect(actual: unknown): {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
};

/* global describe, expect, it */
import {
  createProjectDocument,
  isProjectDocumentV1,
  validateProjectInput,
} from './projectDocument';

describe('versioned project document', () => {
  it('creates an elevator document with explicit units and schema version', () => {
    const document = createProjectDocument('passenger', { stops: 6, cabinWidthMm: 1100 });
    expect(document.schemaVersion).toBe(1);
    expect(document.equipmentType).toBe('elevator');
    expect(document.units.length).toBe('mm');
    expect(isProjectDocumentV1(document)).toBe(true);
  });

  it('identifies escalator projects without duplicating their parameters', () => {
    const document = createProjectDocument('escalator', { riseMm: 4500 });
    expect(document.equipmentType).toBe('escalator');
    expect(document.parameters.riseMm).toBe(4500);
    expect(isProjectDocumentV1(document)).toBe(true);
  });

  it('rejects unsupported schema versions and nested/non-finite parameters', () => {
    expect(validateProjectInput({ name: 'Test', category: 'passenger', schemaVersion: 2, specs: { stops: 6 } })).toBeNull();
    expect(validateProjectInput({ name: 'Test', category: 'passenger', specs: { nested: { value: 1 } } })).toBeNull();
    expect(validateProjectInput({ name: 'Test', category: 'passenger', specs: { stops: Number.NaN } })).toBeNull();
  });

  it('normalizes names and supplies schema version 1 for legacy-shaped payloads', () => {
    expect(validateProjectInput({ name: '  Lift A  ', category: 'passenger', specs: { stops: 6 } })).toEqual({
      name: 'Lift A',
      category: 'passenger',
      specs: { stops: 6 },
      schemaVersion: 1,
    });
  });
});
