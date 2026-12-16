import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { apiUrl } from '@/lib/api';
import { useLanguage } from '@/i18n/useLanguage';

export function PublicMessageForm() {
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(apiUrl('/api/public-messages'), {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        const labels: Record<string, string> = {
          invalid_input: fa ? 'اطلاعات واردشده کامل یا معتبر نیست.' : 'Please check the information you entered.',
          rate_limited: fa ? 'تعداد پیام‌ها بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید.' : 'Too many messages. Please try again later.',
        };
        throw new Error(labels[data.error || ''] || (fa ? 'ثبت پیام انجام نشد.' : 'Message could not be sent.'));
      }
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : (fa ? 'خطای نامشخص رخ داد.' : 'An unexpected error occurred.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white py-14 sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <p className="text-xs font-bold tracking-[.2em] text-[#a17a43]">{fa ? 'صندوق پیام مشتریان' : 'CUSTOMER MESSAGE INBOX'}</p>
          <h2 className="mt-3 text-3xl font-black text-[#122b3a]">{fa ? 'پیام مستقیم به ایلیانا لیفت' : 'Send a message to IlianaLift'}</h2>
          <p className="mt-4 leading-8 text-slate-600">{fa ? 'برای پرسش عمومی، همکاری یا پیگیری، پیام خود را ارسال کنید. ساخت حساب یا ورود لازم نیست؛ پیام در صندوق مستقل پنل مدیریت ذخیره می‌شود.' : 'Send a general question, partnership enquiry or follow-up. No account is required; your message is saved in the private administration inbox.'}</p>
          <p className="mt-3 text-sm text-slate-500">{fa ? 'برای پاسخ‌گویی، حداقل شماره تماس یا ایمیل را وارد کنید.' : 'Provide at least a phone number or email so we can reply.'}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-7">
          {success ? (
            <div role="status" className="flex items-start gap-3 rounded-xl bg-emerald-50 p-5 text-emerald-900">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div><h3 className="font-bold">{fa ? 'پیام شما ثبت شد' : 'Message received'}</h3><p className="mt-1 text-sm">{fa ? 'پیام در صندوق مدیریت ذخیره شد و همکاران ما آن را پیگیری می‌کنند.' : 'Your message has been saved and our team will follow up.'}</p></div>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-700">{fa ? 'نام و نام خانوادگی' : 'Full name'}<input required minLength={2} maxLength={120} value={name} onChange={event => setName(event.target.value)} className="input-field mt-1" /></label>
              <label className="text-sm text-slate-700">{fa ? 'شماره تماس' : 'Phone'}<input type="tel" dir="ltr" maxLength={24} value={phone} onChange={event => setPhone(event.target.value)} className="input-field mt-1" placeholder="09123456789" /></label>
              <label className="text-sm text-slate-700 sm:col-span-2">{fa ? 'ایمیل' : 'Email'}<input type="email" dir="ltr" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} className="input-field mt-1" placeholder="name@example.com" /></label>
              <label className="text-sm text-slate-700 sm:col-span-2">{fa ? 'موضوع پیام' : 'Subject'}<input required minLength={3} maxLength={160} value={subject} onChange={event => setSubject(event.target.value)} className="input-field mt-1" /></label>
              <label className="text-sm text-slate-700 sm:col-span-2">{fa ? 'متن پیام' : 'Message'}<textarea required minLength={5} maxLength={5000} rows={5} value={message} onChange={event => setMessage(event.target.value)} className="input-field mt-1" /></label>
              {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
              <button type="submit" disabled={busy || (!phone.trim() && !email.trim())} className="btn-primary sm:col-span-2 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {fa ? 'ارسال پیام' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
