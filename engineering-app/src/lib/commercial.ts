import { apiUrl } from '@/lib/api';

export type InquiryStatus = 'new' | 'quoted' | 'closed';
export type QuoteStatus = 'sent' | 'accepted' | 'rejected' | 'expired' | 'cancelled';
export type OrderStatus = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
export type AfterSalesStatus = 'new' | 'scheduled' | 'in_progress' | 'completed' | 'closed';

export interface PriceInquiry {
  id: string; user_id: string; full_name?: string; email?: string;
  category: string; specs: Record<string, unknown>; message: string;
  status: InquiryStatus; created_at: string; updated_at: string;
}
export interface QuoteItem { description: string; quantity: number; unitPrice: number; lineTotal: number }
export interface Quotation {
  id: string; inquiry_id: string | null; customer_id: string; quote_number: string; revision: number;
  customer_name?: string | null; customer_phone?: string | null; customer_email?: string | null;
  items: QuoteItem[]; total_amount: number; currency: string; valid_until: string | null;
  notes: string; status: QuoteStatus; created_at: string;
}
export interface CustomerOrder {
  id: string; quotation_id: string; customer_id: string; order_number: string;
  total_amount: number; currency: string; status: OrderStatus; created_at: string; updated_at: string;
}
export interface AfterSalesService {
  id: string; project_id: string; customer_id: string; full_name?: string;
  service_type: string; description: string; status: AfterSalesStatus;
  scheduled_at: string | null; created_at: string; updated_at: string;
}
async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init.headers || {}) },
  });
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || 'Commercial request failed');
  return data;
}
export async function listPriceInquiries(): Promise<PriceInquiry[]> {
  return (await api<{ inquiries: PriceInquiry[] }>('/api/price-inquiries')).inquiries;
}
export interface EquipmentQuoteRequest { id:string; customer_note:string; items:Array<{id:string;name_fa:string;quantity:number;category:string;brand?:string|null;model?:string|null;detail_fa?:string}>; status:'new'|'reviewing'|'quoted'|'closed'; created_at:string; updated_at:string; quote_number?:string|null; quotation_id?:string|null }
export async function listEquipmentQuoteRequests():Promise<EquipmentQuoteRequest[]> { return (await api<{requests:EquipmentQuoteRequest[]}>('/api/equipment/quote-requests')).requests; }
export async function createPriceInquiry(input: { category: string; specs: Record<string, string | number>; message: string }): Promise<void> {
  await api('/api/price-inquiries', { method: 'POST', body: JSON.stringify(input) });
}
export async function updatePriceInquiryStatus(id: string, status: InquiryStatus): Promise<void> {
  await api(`/api/admin/price-inquiries/${encodeURIComponent(id)}/status`, { method: 'POST', body: JSON.stringify({ status }) });
}
export async function createQuotation(inquiryId: string, input: { items: Array<{ description: string; quantity: number; unitPrice: number }>; currency: string; validUntil?: string; notes: string }): Promise<void> {
  await api(`/api/admin/price-inquiries/${encodeURIComponent(inquiryId)}/quotation`, { method: 'POST', body: JSON.stringify(input) });
}
export interface QuotationCustomer { user_id:string; full_name:string|null; email:string|null; phone:string|null; created_at:string }
export async function listQuotationCustomers():Promise<QuotationCustomer[]> {
  return (await api<{customers:QuotationCustomer[]}>('/api/admin/customers')).customers;
}
export async function createStandaloneQuotation(customerId:string,input:{items:Array<{description:string;quantity:number;unitPrice:number}>;currency:string;validUntil?:string;notes:string}):Promise<void>{
  await api('/api/admin/quotations',{method:'POST',body:JSON.stringify({customerId,...input})});
}
export async function listQuotations(): Promise<Quotation[]> {
  return (await api<{ quotations: Quotation[] }>('/api/quotations')).quotations;
}
export async function respondToQuotation(id: string, action: 'accept' | 'reject'): Promise<void> {
  await api(`/api/quotations/${encodeURIComponent(id)}/${action}`, { method: 'POST', body: '{}' });
}
export async function listOrders(): Promise<CustomerOrder[]> {
  return (await api<{ orders: CustomerOrder[] }>('/api/orders')).orders;
}
export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await api(`/api/admin/orders/${encodeURIComponent(id)}/status`, { method: 'POST', body: JSON.stringify({ status }) });
}
export async function createAfterSalesService(input: { projectId: string; serviceType: string; description: string }): Promise<void> {
  await api('/api/after-sales-services', { method: 'POST', body: JSON.stringify(input) });
}
export async function listAfterSalesServices(): Promise<AfterSalesService[]> {
  return (await api<{ services: AfterSalesService[] }>('/api/after-sales-services')).services;
}
export async function updateAfterSalesStatus(id: string, status: AfterSalesStatus): Promise<void> {
  await api(`/api/admin/after-sales-services/${encodeURIComponent(id)}/status`, { method: 'POST', body: JSON.stringify({ status }) });
}
