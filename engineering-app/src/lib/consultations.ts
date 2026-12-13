import { apiUrl } from '@/lib/api';

export type ConsultationStatus = 'new' | 'contacted' | 'quoted' | 'closed' | 'spam';

export interface ConsultationRequest {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  service_type: string;
  message: string;
  status: ConsultationStatus;
  created_at: string;
  updated_at: string;
}

export async function listConsultations(): Promise<ConsultationRequest[]> {
  const response = await fetch(apiUrl('/api/admin/consultations'), { credentials: 'include' });
  if (!response.ok) throw new Error(response.status === 403 ? 'Admin access required' : 'Consultations could not be loaded');
  const data = await response.json() as { consultations: ConsultationRequest[] };
  return data.consultations;
}

export async function updateConsultationStatus(id: string, status: ConsultationStatus): Promise<void> {
  const response = await fetch(apiUrl(`/api/admin/consultations/${encodeURIComponent(id)}/status`), {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(data.error || 'Consultation status could not be updated');
  }
}
