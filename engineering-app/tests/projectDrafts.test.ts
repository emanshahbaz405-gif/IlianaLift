/* global describe, expect, it, beforeEach, afterEach */
import { clearProjectDraft, readProjectDraft, saveProjectDraft } from '../src/lib/projectDrafts';

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
  removeItem: (key: string) => { values.delete(key); },
};

describe('account-scoped project drafts', () => {
  beforeEach(() => {
    values.clear();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { localStorage: storage },
    });
  });

  afterEach(() => {
    values.clear();
  });

  it('does not expose one account draft to another account', () => {
    expect(saveProjectDraft({
      schemaVersion: 1,
      userId: 'account-a',
      projectId: null,
      name: 'Private draft A',
      category: 'passenger',
      specs: { stops: 6 },
      savedAt: 100,
    })).toBe(true);

    expect(readProjectDraft(null, 'account-a')?.name).toBe('Private draft A');
    expect(readProjectDraft(null, 'account-b')).toBeNull();
  });

  it('clears only the requested account draft', () => {
    saveProjectDraft({ schemaVersion: 1, userId: 'account-a', projectId: null, name: 'A', category: 'passenger', specs: {}, savedAt: 100 });
    saveProjectDraft({ schemaVersion: 1, userId: 'account-b', projectId: null, name: 'B', category: 'passenger', specs: {}, savedAt: 100 });
    clearProjectDraft(null, 'account-a');
    expect(readProjectDraft(null, 'account-a')).toBeNull();
    expect(readProjectDraft(null, 'account-b')?.name).toBe('B');
  });
});
