import type { AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { TranslationKey } from '@/i18n/translations';

export function mapAuthError(error: AuthError): TranslationKey {
  const code = error.code ?? '';
  const message = error.message.toLowerCase();

  if (code === 'invalid_credentials' || message.includes('invalid login')) {
    return 'auth.errorInvalidCredentials';
  }
  if (code === 'user_already_exists' || message.includes('already registered')) {
    return 'auth.errorExists';
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'auth.errorUnverified';
  }
  if (code.includes('rate_limit') || error.status === 429) {
    return 'auth.errorRate';
  }
  if (error.name === 'AuthRetryableFetchError') {
    return 'auth.errorNetwork';
  }
  return 'common.genericError';
}

export async function signUpWithEmail(params: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<TranslationKey | null> {
  const { error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: { data: { full_name: params.fullName, phone: params.phone } },
  });
  return error ? mapAuthError(error) : null;
}

export async function signInWithEmail(email: string, password: string): Promise<TranslationKey | null> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? mapAuthError(error) : null;
}

export async function signOutUser(): Promise<void> {
  await supabase.auth.signOut();
}
