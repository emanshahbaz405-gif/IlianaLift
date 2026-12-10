import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export interface Profile {
  user_id: string;
  full_name: string;
  phone: string;
  is_admin: boolean;
}

const PROFILE_COLUMNS = 'user_id, full_name, phone, is_admin';

export async function loadOrCreateProfile(user: User): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) throw error;
  if (data) return { ...data, is_admin: Boolean(data.is_admin) } as Profile;

  const fullName = (String(user.user_metadata?.full_name ?? '').trim() || user.email || 'User');
  const phone = String(user.user_metadata?.phone ?? '').trim();

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert({ full_name: fullName, phone })
    .select(PROFILE_COLUMNS)
    .single();

  if (insertError) throw insertError;
  return { ...created, is_admin: Boolean(created.is_admin) } as Profile;
}

export async function listProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as Profile[]).map((row) => ({
    ...row,
    is_admin: Boolean(row.is_admin),
  }));
}

export async function listProfilesForUsers(userIds: string[]): Promise<Map<string, Profile>> {
  if (userIds.length === 0) return new Map();
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .in('user_id', userIds);

  if (error) throw error;
  const map = new Map<string, Profile>();
  for (const row of data as Profile[]) {
    map.set(row.user_id, { ...row, is_admin: Boolean(row.is_admin) });
  }
  return map;
}
