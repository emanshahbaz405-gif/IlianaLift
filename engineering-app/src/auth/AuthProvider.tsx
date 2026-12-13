import { useEffect, useState, type ReactNode } from 'react';
import { loadCurrentProfile } from '@/lib/profiles';
import { apiUrl } from '@/lib/api';
import { AuthContext, type AuthContextValue, type AuthUser } from '@/auth/AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof loadCurrentProfile>>>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch(apiUrl('/api/auth/me'), { credentials: 'include', headers: { Accept: 'application/json' } });
        if (response.status === 401) {
          if (active) { setUser(null); setProfile(null); setProfileError(false); }
          return;
        }
        if (!response.ok) throw new Error('Unable to load session');
        const data = await response.json() as { user: AuthUser; profile: NonNullable<Awaited<ReturnType<typeof loadCurrentProfile>>> };
        if (active) { setUser(data.user); setProfile(data.profile); setProfileError(false); }
      } catch {
        if (active) { setUser(null); setProfile(null); setProfileError(true); }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    const onAuthChange = () => { void refresh(); };
    void refresh();
    window.addEventListener('iliana:auth-changed', onAuthChange);
    return () => { active = false; window.removeEventListener('iliana:auth-changed', onAuthChange); };
  }, []);

  const value: AuthContextValue = { user, profile, isAdmin: profile?.role === "admin" || profile?.is_admin === true, isLoading, profileError };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
