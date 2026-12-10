import { useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { loadOrCreateProfile, type Profile } from '@/lib/profiles';
import { AuthContext, type AuthContextValue } from '@/auth/AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);

  useEffect(() => {
    let active = true;

    const applySession = async (session: Session | null) => {
      if (!active) return;

      if (!session) {
        setUser(null);
        setProfile(null);
        setProfileError(false);
        setIsLoading(false);
        return;
      }

      setUser(session.user);
      try {
        const loaded = await loadOrCreateProfile(session.user);
        if (!active) return;
        setProfile(loaded);
        setProfileError(false);
      } catch (err) {
        console.error('Profile load failed:', err);
        if (!active) return;
        setProfile(null);
        setProfileError(true);
      }
      setIsLoading(false);
    };

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        await applySession(session);
      })();
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const value: AuthContextValue = { user, profile, isAdmin: profile?.is_admin ?? false, isLoading, profileError };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
