import { API_BASE, apiUrl } from './api';

describe('API URL configuration', () => {
  it('uses the local Worker by default during development when no base URL is configured', () => {
    if (!import.meta.env.VITE_API_BASE_URL && import.meta.env.DEV) {
      expect(API_BASE).toBe('http://127.0.0.1:8787');
    }
  });
  it('joins a relative API path to the configured base URL', () => {
    expect(apiUrl('api/auth/me')).toBe(`${API_BASE}/api/auth/me`);
  });

  it('does not duplicate the slash for an absolute API path', () => {
    expect(apiUrl('/api/projects')).toBe(`${API_BASE}/api/projects`);
  });
});
