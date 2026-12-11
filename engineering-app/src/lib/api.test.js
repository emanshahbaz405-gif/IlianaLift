import { API_BASE, apiUrl } from './api';

describe('API URL configuration', () => {
  it('joins a relative API path to the configured base URL', () => {
    expect(apiUrl('api/auth/me')).toBe(`${API_BASE}/api/auth/me`);
  });

  it('does not duplicate the slash for an absolute API path', () => {
    expect(apiUrl('/api/projects')).toBe(`${API_BASE}/api/projects`);
  });
});
