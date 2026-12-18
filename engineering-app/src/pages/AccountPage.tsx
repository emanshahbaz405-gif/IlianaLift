import { useAuth } from '@/auth/useAuth';
import { useLanguage } from '@/i18n/useLanguage';
import { Mail, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { SupportInbox } from '@/components/SupportInbox';

export function AccountPage() {
  const { user, profile } = useAuth();
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const name = profile?.full_name || user?.full_name || (fa ? 'کاربر ایلیانا لیفت' : 'IlianaLift user');
  const email = profile?.email || user?.email || '—';
  const phone = profile?.phone || user?.phone || '—';
  const role = profile?.is_owner
    ? (fa ? 'مدیر کل' : 'Owner')
    : profile?.role === 'partner'
      ? (fa ? 'همکار' : 'Partner')
      : profile?.role === 'admin'
        ? (fa ? 'مدیر' : 'Administrator')
        : (fa ? 'مشتری' : 'Customer');
  const initial = [...name.trim()][0]?.toLocaleUpperCase() || 'U';

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <p className="text-sm font-semibold text-accent-700">{fa ? 'حساب کاربری' : 'ACCOUNT'}</p>
        <h1 className="mt-2 text-3xl font-black text-primary-950">{fa ? 'حساب من' : 'My account'}</h1>
        <p className="mt-2 text-sm text-slate-600">{fa ? 'اطلاعات حسابی که با آن وارد ایلیانا لیفت شده‌اید.' : 'Your IlianaLift account information.'}</p>
      </div>
      <section className="card overflow-hidden p-6 sm:p-8">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-950 text-xl font-black text-white ring-4 ring-primary-50" aria-label={fa ? 'تصویر نمایه' : 'Profile avatar'}>{initial}</div>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold text-primary-950">{name}</h2>
            <p className="mt-1 text-sm text-slate-500">{role}</p>
          </div>
        </div>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="flex min-w-0 items-start gap-3">
            <UserRound className="mt-1 h-5 w-5 shrink-0 text-slate-400" />
            <div className="min-w-0"><dt className="text-xs text-slate-500">{fa ? 'نام و نام خانوادگی' : 'Full name'}</dt><dd className="mt-1 break-words text-sm font-semibold text-primary-950">{name}</dd></div>
          </div>
          <div className="flex min-w-0 items-start gap-3">
            <Mail className="mt-1 h-5 w-5 shrink-0 text-slate-400" />
            <div className="min-w-0"><dt className="text-xs text-slate-500">{fa ? 'ایمیل' : 'Email'}</dt><dd className="mt-1 break-all text-sm font-semibold text-primary-950" dir="ltr">{email}</dd></div>
          </div>
          <div className="flex min-w-0 items-start gap-3">
            <Phone className="mt-1 h-5 w-5 shrink-0 text-slate-400" />
            <div className="min-w-0"><dt className="text-xs text-slate-500">{fa ? 'شماره موبایل' : 'Mobile number'}</dt><dd className="mt-1 text-sm font-semibold text-primary-950" dir="ltr">{phone || '—'}</dd></div>
          </div>
          <div className="flex min-w-0 items-start gap-3">
            <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-slate-400" />
            <div className="min-w-0"><dt className="text-xs text-slate-500">{fa ? 'نوع حساب' : 'Account type'}</dt><dd className="mt-1 text-sm font-semibold text-primary-950">{role}</dd></div>
          </div>
        </dl>
      </section>
      <section className="mt-8"><SupportInbox /></section>
    </main>
  );
}
