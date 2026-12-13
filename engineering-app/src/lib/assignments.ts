import { apiUrl } from '@/lib/api';

export interface AssignableProject {
  id: string;
  name: string;
  user_id: string;
  partner_ids: string[];
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
  });
  if (!response.ok) throw new Error('Assignment request failed');
  return response.json() as Promise<T>;
}

export async function listAssignableProjects(): Promise<AssignableProject[]> {
  return (await api<{ projects: AssignableProject[] }>('/api/admin/projects')).projects;
}

export async function assignPartner(projectId: string, partnerId: string): Promise<void> {
  await api(`/api/admin/projects/${encodeURIComponent(projectId)}/partners`, { method: 'POST', body: JSON.stringify({ partnerId }) });
}

export async function unassignPartner(projectId: string, partnerId: string): Promise<void> {
  await api(`/api/admin/projects/${encodeURIComponent(projectId)}/partners/${encodeURIComponent(partnerId)}`, { method: 'DELETE' });
}
