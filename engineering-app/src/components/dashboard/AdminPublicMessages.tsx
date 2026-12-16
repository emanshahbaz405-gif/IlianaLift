import { useCallback, useEffect, useState } from 'react';
import { Inbox, Loader2, Mail, Phone, RefreshCw } from 'lucide-react';
import { apiUrl } from '@/lib/api';

type MessageStatus = 'new' | 'read' | 'replied' | 'closed' | 'spam';
type PublicMessage = {
  id: string; name: string; phone: string | null; email: string | null;
  subject: string; message: string; status: MessageStatus; created_at: string; updated_at: string;
};
const statuses: MessageStatus[] = ['new', 'read', 'replied', 'closed', 'spam'];
const labels: Record<MessageStatus, string> = { new: 'جدید', read: 'خوانده‌شده', replied: 'پاسخ‌داده‌شده', closed: 'بسته‌شده', spam: 'هرزنامه' };
const dateLabel = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('fa-IR');
};

export function AdminPublicMessages() {
  const [messages, setMessages] = useState<PublicMessage[]>([]);
  const [filter, setFilter] = useState<'all' | MessageStatus>('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/public-messages'), { credentials: 'include', headers: { accept: 'application/json' } });
      const data = await response.json().catch(() => ({})) as { messages?: PublicMessage[]; error?: string };
      if (!response.ok) throw new Error(response.status === 403 ? 'دسترسی مالک لازم است.' : data.error || 'دریافت پیام‌ها ناموفق بود.');
      setMessages(data.messages || []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خطای دریافت پیام‌ها');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const updateStatus = async (message: PublicMessage, status: MessageStatus) => {
    setBusyId(message.id);
    setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/public-messages/' + encodeURIComponent(message.id) + '/status'), {
        method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error || 'تغییر وضعیت پیام انجام نشد.');
      setMessages(current => current.map(item => item.id === message.id ? { ...item, status } : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خطای نامشخص');
    } finally {
      setBusyId(null);
    }
  };

  const visible = filter === 'all' ? messages : messages.filter(message => message.status === filter);
  const unread = messages.filter(message => message.status === 'new').length;

  return (
    <section className="card mb-8 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-5 sm:px-6">
        <div>
          <div className="flex items-center gap-2 text-primary-950"><Inbox className="h-5 w-5 text-accent-600" /><h2 className="text-lg font-bold">صندوق پیام‌های عمومی مشتریان</h2></div>
          <p className="mt-1 text-sm text-slate-500">پیام‌های بدون نیاز به حساب کاربری؛ فقط مالک می‌تواند آن‌ها را مشاهده و مدیریت کند.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800">{unread} پیام جدید</span>
          <button type="button" onClick={() => void reload()} disabled={loading} className="btn-ghost inline-flex min-h-10 items-center gap-2"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> تازه‌سازی</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3 sm:px-6">
        <button type="button" onClick={() => setFilter('all')} className={`rounded-lg px-3 py-2 text-sm ${filter === 'all' ? 'bg-primary-900 text-white' : 'bg-slate-100 text-slate-700'}`}>همه ({messages.length})</button>
        {statuses.map(status => <button key={status} type="button" onClick={() => setFilter(status)} className={`rounded-lg px-3 py-2 text-sm ${filter === status ? 'bg-primary-900 text-white' : 'bg-slate-100 text-slate-700'}`}>{labels[status]}</button>)}
      </div>
      {error && <p role="alert" className="mx-5 mt-4 rounded-lg bg-error-50 p-3 text-sm text-error-700 sm:mx-6">{error}</p>}
      {loading ? <div className="flex justify-center p-10 text-slate-500"><Loader2 className="h-6 w-6 animate-spin" /></div> :
        visible.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">در این بخش پیامی وجود ندارد.</div> :
        <div className="divide-y divide-slate-100">
          {visible.map(message => <article key={message.id} className="grid gap-4 p-5 sm:grid-cols-[minmax(0,1fr)_190px] sm:px-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-primary-950">{message.subject}</h3>{message.status === 'new' && <span className="rounded-full bg-sky-50 px-2 py-1 text-[11px] text-sky-800">جدید</span>}</div>
              <p className="mt-1 text-xs text-slate-500">{message.name} · {dateLabel(message.created_at)}</p>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{message.message}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                {message.phone && <a className="inline-flex items-center gap-1 text-primary-800 hover:underline" href={`tel:${message.phone}`} dir="ltr"><Phone className="h-3.5 w-3.5" />{message.phone}</a>}
                {message.email && <a className="inline-flex items-center gap-1 text-primary-800 hover:underline" href={`mailto:${message.email}`} dir="ltr"><Mail className="h-3.5 w-3.5" />{message.email}</a>}
              </div>
            </div>
            <div className="flex flex-col justify-center gap-2">
              <label className="text-xs text-slate-500">وضعیت پیگیری</label>
              <select value={message.status} disabled={busyId === message.id} onChange={event => void updateStatus(message, event.target.value as MessageStatus)} className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:opacity-60">
                {statuses.map(status => <option key={status} value={status}>{labels[status]}</option>)}
              </select>
              {busyId === message.id && <span className="inline-flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> در حال ذخیره</span>}
            </div>
          </article>)}
        </div>}
    </section>
  );
}
