import { useCallback, useEffect, useState } from 'react';
import { Inbox, Loader2, Mail, Phone, RefreshCw, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { apiUrl } from '@/lib/api';

type MessageStatus = 'new' | 'read' | 'replied' | 'closed' | 'spam';
type EmailStatus = 'pending' | 'sent' | 'failed';
type PublicMessage = {
  id: string; name: string; phone: string | null; email: string | null;
  subject: string; message: string; status: MessageStatus; created_at: string; updated_at: string;
};
type PublicReply = {
  id: string; message_id: string; admin_user_id: string; body: string;
  email_status: EmailStatus; email_message_id: string | null; email_error: string | null; created_at: string;
};
const statuses: MessageStatus[] = ['new', 'read', 'replied', 'closed', 'spam'];
const labels: Record<MessageStatus, string> = { new: 'جدید', read: 'خوانده‌شده', replied: 'پاسخ‌داده‌شده', closed: 'بسته‌شده', spam: 'هرزنامه' };
const emailLabels: Record<EmailStatus, string> = { pending: 'در حال ارسال', sent: 'ایمیل ارسال شد', failed: 'ارسال ایمیل ناموفق' };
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
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, PublicReply[]>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [detailLoading, setDetailLoading] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/public-messages'), { credentials: 'include', headers: { accept: 'application/json' } });
      const data = await response.json().catch(() => ({})) as { messages?: PublicMessage[]; error?: string };
      if (!response.ok) throw new Error(response.status === 403 ? 'دسترسی مالک لازم است.' : data.error || 'دریافت پیام‌ها ناموفق بود.');
      setMessages(data.messages || []);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'خطای دریافت پیام‌ها'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const updateStatus = async (message: PublicMessage, status: MessageStatus) => {
    setBusyId(message.id); setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/public-messages/' + encodeURIComponent(message.id) + '/status'), {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error || 'تغییر وضعیت پیام انجام نشد.');
      setMessages(current => current.map(item => item.id === message.id ? { ...item, status } : item));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'خطای نامشخص'); }
    finally { setBusyId(null); }
  };

  const openMessage = async (message: PublicMessage) => {
    if (openedId === message.id) { setOpenedId(null); return; }
    setOpenedId(message.id); setDetailLoading(message.id); setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/public-messages/' + encodeURIComponent(message.id)), { credentials: 'include', headers: { accept: 'application/json' } });
      const data = await response.json().catch(() => ({})) as { replies?: PublicReply[]; error?: string };
      if (!response.ok) throw new Error(data.error || 'دریافت تاریخچه مکاتبه ناموفق بود.');
      setReplies(current => ({ ...current, [message.id]: data.replies || [] }));
      if (message.status === 'new') await updateStatus(message, 'read');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'خطای دریافت تاریخچه'); }
    finally { setDetailLoading(null); }
  };

  const sendReply = async (message: PublicMessage) => {
    const body = (drafts[message.id] || '').trim();
    if (!body) return;
    setBusyId(message.id); setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/public-messages/' + encodeURIComponent(message.id) + '/replies'), {
        method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ body }),
      });
      const data = await response.json().catch(() => ({})) as { reply?: PublicReply; error?: string };
      if (!response.ok || !data.reply) throw new Error(data.error || 'ثبت پاسخ انجام نشد.');
      setReplies(current => ({ ...current, [message.id]: [...(current[message.id] || []), data.reply!] }));
      setDrafts(current => ({ ...current, [message.id]: '' }));
      setMessages(current => current.map(item => item.id === message.id ? { ...item, status: 'replied' } : item));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'ثبت پاسخ ناموفق بود.'); }
    finally { setBusyId(null); }
  };

  const visible = filter === 'all' ? messages : messages.filter(message => message.status === filter);
  const unread = messages.filter(message => message.status === 'new').length;

  return (
    <section className="card mb-8 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-5 sm:px-6">
        <div>
          <div className="flex items-center gap-2 text-primary-950"><Inbox className="h-5 w-5 text-accent-600" /><h2 className="text-lg font-bold">صندوق پیام‌های عمومی مشتریان</h2></div>
          <p className="mt-1 text-sm text-slate-500">پیام‌های بدون نیاز به حساب کاربری؛ مشاهده و پاسخ مستقیم از همین صندوق.</p>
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
          {visible.map(message => <article key={message.id} className="p-5 sm:px-6">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_190px]">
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
                <button type="button" onClick={() => void openMessage(message)} className="btn-secondary inline-flex min-h-10 items-center justify-center gap-2 text-sm">
                  {openedId === message.id ? 'بستن مکاتبه' : 'باز کردن و پاسخ'}
                  {openedId === message.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {openedId === message.id && <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h4 className="font-bold text-primary-950">تاریخچه پاسخ‌ها</h4>
              {detailLoading === message.id ? <div className="flex justify-center p-5"><Loader2 className="h-5 w-5 animate-spin" /></div> :
                (replies[message.id] || []).length === 0 ? <p className="py-4 text-sm text-slate-500">هنوز پاسخی برای این پیام ثبت نشده است.</p> :
                <div className="mt-3 space-y-3">{(replies[message.id] || []).map(reply => <div key={reply.id} className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-800">{reply.body}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-500">
                    <span>{dateLabel(reply.created_at)}</span>
                    <span className={reply.email_status === 'sent' ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>{emailLabels[reply.email_status]}{reply.email_error ? ` · ${reply.email_error}` : ''}</span>
                  </div>
                </div>)}</div>}
              <div className="mt-5 border-t border-slate-200 pt-4">
                <label htmlFor={`public-reply-${message.id}`} className="mb-2 block text-sm font-semibold text-primary-950">پاسخ مدیر</label>
                <textarea id={`public-reply-${message.id}`} value={drafts[message.id] || ''} onChange={event => setDrafts(current => ({ ...current, [message.id]: event.target.value }))} rows={4} maxLength={10000} placeholder="متن پاسخ را بنویسید..." className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm leading-7 outline-none focus:border-primary-600" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">{message.email ? `ارسال به ${message.email}` : 'برای این پیام ایمیل مشتری ثبت نشده؛ پاسخ ذخیره می‌شود اما ایمیل ارسال نخواهد شد.'}</p>
                  <button type="button" onClick={() => void sendReply(message)} disabled={busyId === message.id || !(drafts[message.id] || '').trim()} className="btn-primary inline-flex min-h-10 items-center gap-2 disabled:opacity-50">
                    {busyId === message.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} ثبت پاسخ و ارسال ایمیل
                  </button>
                </div>
              </div>
            </div>}
          </article>)}
        </div>}
    </section>
  );
}
