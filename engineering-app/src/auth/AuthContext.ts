import { createContext } from 'react';
import type { Profile } from '@/lib/profiles';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  is_admin: boolean;
  role: "customer" | "partner" | "admin";
  public_id: string;
  is_private: boolean;
}

export interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  isAdmin: boolean;
  isLoading: boolean;
  profileError: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
