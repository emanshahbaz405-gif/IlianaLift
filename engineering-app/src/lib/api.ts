const configuredBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
const defaultBase = import.meta.env.DEV
  ? 'http://127.0.0.1:8787'
  : 'https://ilianalift-api.ilia-ghasemipor.workers.dev';
export const API_BASE = (configuredBase || defaultBase).replace(/\/$/, '');
export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}
