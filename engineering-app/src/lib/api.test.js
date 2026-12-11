import { describe, expect, it } from 'vitest';
import { API_BASE, apiUrl } from './api';

describe('API URL configuration', () => {
  it('does not fall back to Production during local development', () => {
    if (!import.meta.env.VITE_API_BASE_URL && import.meta.env.DEV) {
      expect(API_BASE).toBe('http://127.0.0.1:8787');
    }
  });

  it('joins API paths without duplicate or missing slashes', () => {
    expect(apiUrl('/api/projects')).toBe(`${'${API_BASE}'}/api/projects`);
    expect(apiUrl('api/projects')).toBe(`${'${API_BASE}'}/api/projects`);
  });
});
