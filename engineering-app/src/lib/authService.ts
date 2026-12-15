import type { TranslationKey } from '@/i18n/translations';
import { apiUrl } from '@/lib/api';

interface AuthResponse { error?: string; }
async function request(path: string, payload?: Record<string, string>): Promise<TranslationKey | null> {
  try {
    const response = await fetch(apiUrl(path), {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload ?? {}),
    });
    const data = await response.json() as AuthResponse;
    if (!response.ok) {
      if (data.error === 'email_in_use') return 'auth.emailInUse';
      if (data.error === 'rate_limited') return 'auth.rateLimited';
      if (data.error === 'invalid_credentials') return 'auth.invalidCredentials';
      if (data.error === 'partner_pending_approval') return 'auth.partnerPending';
      if (data.error === 'partner_application_rejected') return 'auth.partnerRejected';
      return 'common.genericError';
    }
    window.dispatchEvent(new Event('iliana:auth-changed'));
    return null;
  } catch {
    return 'auth.networkError';
  }
}

export function signUpWithEmail(params: { fullName: string; email: string; phone: string; password: string; turnstileToken: string }): Promise<TranslationKey | null> {
  return request('/api/auth/signup', { fullName: params.fullName, email: params.email, phone: params.phone, password: params.password, turnstileToken: params.turnstileToken });
}

export function signInWithIdentifier(identifier: string, password: string): Promise<TranslationKey | null> {
  return request('/api/auth/login', { identifier, password });
}

export async function signOutUser(): Promise<void> {
  await fetch(apiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' });
  window.dispatchEvent(new Event('iliana:auth-changed'));
}

export function mapAuthError(error: unknown): TranslationKey {
  return error instanceof Error ? 'auth.networkError' : 'common.genericError';
}
