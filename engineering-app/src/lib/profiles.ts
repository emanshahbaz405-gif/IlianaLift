import { apiUrl } from '@/lib/api';

export interface Profile {
  user_id: string;
  email?: string;
  full_name: string;
  phone: string;
  is_admin: boolean;
  is_owner: boolean;
  role: "customer" | "partner" | "admin";
  public_id: string;
  is_private: boolean;
}

export async function loadCurrentProfile(): Promise<Profile | null> {
  const response = await fetch(apiUrl('/api/auth/me'), { credentials: 'include' });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Profile could not be loaded');
  const data = await response.json() as { profile: Profile };
  return data.profile;
}

export async function listProfiles(): Promise<Profile[]> {
  const response = await fetch(apiUrl('/api/admin/users'), { credentials: 'include' });
  if (!response.ok) throw new Error(response.status === 403 ? 'Admin access required' : 'Users could not be loaded');
  const data = await response.json() as { users: Profile[] };
  return data.users;
}


export async function updateProfileRole(userId: string, role: Profile["role"]): Promise<void> {
  const response = await fetch(apiUrl(`/api/admin/users/${encodeURIComponent(userId)}/role`), {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ role }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(data.error || 'Role could not be updated');
  }
}

export async function listProfilesForUsers(userIds: string[]): Promise<Map<string, Profile>> {
  if (!userIds.length) return new Map();
  const profiles = await listProfiles();
  return new Map(profiles.filter((item) => userIds.includes(item.user_id)).map((item) => [item.user_id, item]));
}
