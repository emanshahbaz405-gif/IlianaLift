import { createContext } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/lib/profiles';

export interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  isLoading: boolean;
  profileError: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
