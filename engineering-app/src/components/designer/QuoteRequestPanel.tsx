import { useState } from 'react';
import { Send } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import { useLanguage } from '@/i18n/useLanguage';
import type { ElevatorCategory, Specs } from '@/lib/elevatorCatalog';
import { computeEstimates, getEstimate } from '@/lib/elevatorCalculations';
import { checkStandards } from '@/lib/standardsCheck';
import { createPriceInquiry } from '@/lib/commercial';

export function QuoteRequestPanel({ category, specs, name }: { category: ElevatorCategory; specs: Specs; name: string }) {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const fa = lang === 'fa';
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const isCustomer = user?.role === 'customer';

  const send = async () => {
    setState('sending');
    try {
      const checks = checkStandards(category, specs, getEstimate(computeEstimates(category, specs), 'pitDepth'));
      const flagged = checks.filter((item) => item.status !== 'pass').map((item) => `${item.status === 'fail' ? '✗' : '!'} ${item.title[fa ? 'fa' : 'en']}`);
      const message = [`${fa ? 'پروژه' : 'Project'}: ${name || '—'}`, note.trim(), flagged.length ? `${fa ? 'نکات بررسی استاندارد' : 'Standards notes'}:\n${flagged.join('\n')}` : ''].filter(Boolean).join('\n\n').slice(0, 2000);
      await createPriceInquiry({ category, specs, message });
      setState('sent');
    } catch {
      setState('error');
    }
  };

  return (
    <section className="mb-8 rounded-2xl border border-[#d9c7a8] bg-[#fbf8f2] p-4 sm:p-6">
      <h2 className="text-xl font-extrabold text-primary-950">{fa ? 'درخواست پیشنهاد قیمت' : 'Request a quotation'}</h2>
      <p className="mt-1 text-sm text-slate-600">{fa ? 'مشخصات همین طرح همراه با نکات بررسی استاندارد برای تیم ایلیانا لیفت ارسال می‌شود.' : 'This design, with its standards notes, is sent to the Iliana Lift team.'}</p>
      {!isCustomer ? (
        <p className="mt-4 rounded-lg bg-white p-3 text-sm text-slate-600">{fa ? 'ثبت استعلام فقط با حساب مشتری ممکن است.' : 'Quotation requests need a customer account.'}</p>
      ) : state === 'sent' ? (
        <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{fa ? 'درخواست ثبت شد. نتیجه را از بخش پروژه‌ها و استعلام‌های داشبورد پیگیری کنید.' : 'Request submitted. Follow it from your dashboard.'}</p>
      ) : (
        <div className="mt-4 space-y-3">
          <textarea value={note} onChange={(event) => setNote(event.target.value.slice(0, 1200))} rows={3} placeholder={fa ? 'توضیح اضافه (اختیاری): شهر، زمان مورد نظر، شرایط ساختمان…' : 'Optional note: city, timeline, building conditions…'} className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm" />
          <button type="button" onClick={send} disabled={state === 'sending'} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#122f40] px-5 text-sm font-bold text-white disabled:opacity-60"><Send className="h-4 w-4" />{state === 'sending' ? (fa ? 'در حال ارسال…' : 'Sending…') : fa ? 'ارسال درخواست' : 'Send request'}</button>
          {state === 'error' && <p className="text-sm font-semibold text-rose-600">{fa ? 'ارسال نشد. دوباره تلاش کنید.' : 'Could not send. Please try again.'}</p>}
        </div>
      )}
    </section>
  );
}
