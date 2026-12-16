import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail, Send } from 'lucide-react';
import { apiUrl } from '@/lib/api';

export function AdminEmailPanel() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const sendTest = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const response = await fetch(apiUrl('/api/admin/email/test'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await response.json().catch(() => ({})) as { error?: string; recipient?: string; from?: string };
      if (!response.ok) {
        const messages: Record<string, string> = {
          forbidden: 'برای این عملیات دسترسی مالک لازم است.',
          email_not_configured: 'اتصال سرویس ارسال ایمیل روی سرور کامل نشده است.',
          email_send_failed: 'ارسال ایمیل انجام نشد؛ وضعیت سرویس را بررسی کنید.',
        };
        throw new Error(messages[data.error || ''] || 'ارسال ایمیل ناموفق بود.');
      }
      setStatus({ kind: 'success', message: `ایمیل آزمایشی از ${data.from || 'info@ilianalift.ir'} به ${data.recipient || 'نشانی تأییدشده مدیر'} ارسال شد.` });
    } catch (error) {
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'خطای نامشخص در ارسال ایمیل.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card mb-8 overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><Mail className="h-5 w-5" /></span>
          <div>
            <h2 className="text-lg font-bold text-primary-950">ایمیل رسمی و اعلان‌های مدیریت</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">فرستنده: <b dir="ltr">info@ilianalift.ir</b></p>
            <p className="text-sm leading-6 text-slate-600">صندوق مقصد مدیر: <b dir="ltr">iliana.lift@gmail.com</b></p>
            <p className="mt-2 text-xs leading-5 text-slate-500">این بخش برای آزمایش ارسال و اعلان‌های داخلی است. در طرح رایگان Cloudflare ارسال فقط به گیرندگان تأییدشده مجاز است؛ ارسال به همه مشتریان نیازمند طرح پولی یا تأیید جداگانه نشانی هر گیرنده است.</p>
          </div>
        </div>
        <button type="button" onClick={() => void sendTest()} disabled={busy} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-950 px-5 py-3 text-sm font-bold text-white hover:bg-primary-800 disabled:cursor-wait disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          ارسال ایمیل آزمایشی
        </button>
      </div>
      {status && (
        <div role="status" aria-live="polite" className={`flex items-start gap-2 border-t px-5 py-4 text-sm sm:px-6 ${status.kind === 'success' ? 'border-emerald-100 bg-emerald-50 text-emerald-800' : 'border-red-100 bg-red-50 text-red-800'}`}>
          {status.kind === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{status.message}</span>
        </div>
      )}
    </section>
  );
}
