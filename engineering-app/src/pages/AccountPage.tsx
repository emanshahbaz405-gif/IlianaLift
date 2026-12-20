import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { apiUrl } from '@/lib/api';
import { useLanguage } from '@/i18n/useLanguage';
import { Mail, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { SupportInbox } from '@/components/SupportInbox';
import { CommercialDashboard } from '@/components/dashboard/CommercialDashboard';
import { listProjects, type ElevatorProject } from '@/lib/projects';

export function AccountPage() {
  const { user, profile } = useAuth();
  const [projects, setProjects] = useState<ElevatorProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState('');
  const isCustomer = (profile?.role || user?.role || 'customer') === 'customer';

  useEffect(() => {
    if (!isCustomer) return;
    let active = true;
    setProjectsLoading(true);
    listProjects()
      .then(rows => { if (active) setProjects(rows); })
      .catch(error => { if (active) setProjectsError(error instanceof Error ? error.message : 'دریافت پروژه‌ها ناموفق بود'); })
      .finally(() => { if (active) setProjectsLoading(false); });
    return () => { active = false; };
  }, [isCustomer]);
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
  const [isPrivate,setIsPrivate]=useState(Boolean(profile?.is_private));
  const [privacyBusy,setPrivacyBusy]=useState(false);
  const [privacyError,setPrivacyError]=useState('');
  useEffect(()=>setIsPrivate(Boolean(profile?.is_private)),[profile?.is_private]);
  const changePrivacy=async(next:boolean)=>{
    setPrivacyBusy(true);setPrivacyError('');
    try{
      const response=await fetch(apiUrl('/api/account/privacy'),{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({isPrivate:next})});
      const data=await response.json().catch(()=>({})) as {error?:string};
      if(!response.ok)throw new Error(data.error||'ذخیره تنظیمات حریم خصوصی انجام نشد');
      setIsPrivate(next);window.dispatchEvent(new Event('iliana:auth-changed'));
    }catch(error){setPrivacyError(error instanceof Error?error.message:'خطا در ذخیره تنظیمات');}
    finally{setPrivacyBusy(false);}
  };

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
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-xs text-slate-500">{fa?'شناسه کاربری برای شروع گفتگو':'Public messaging ID'}</p><p className="mt-1 font-bold tracking-wider text-primary-950" dir="ltr">{profile?.public_id||'—'}</p></div>
            <button type="button" onClick={()=>{if(profile?.public_id&&navigator.clipboard)void navigator.clipboard.writeText(profile.public_id);}} className="btn-ghost min-h-9">{fa?'کپی شناسه':'Copy ID'}</button>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm font-semibold text-primary-950">
            <input type="checkbox" checked={isPrivate} disabled={privacyBusy||!profile?.public_id} onChange={event=>void changePrivacy(event.target.checked)} />
            {fa?'حساب من خصوصی باشد و در جست‌وجوی شناسه نمایش داده نشود':'Make my account private and hide it from ID search'}
          </label>
          <p className="mt-2 text-xs leading-6 text-slate-500">{fa?'با خصوصی‌کردن حساب، کاربران دیگر نمی‌توانند شما را برای شروع گفتگوی جدید پیدا کنند. گفتگوهای قبلی حذف نمی‌شوند و مدیریت مجاز همچنان دسترسی پشتیبانی دارد.':'Private mode hides your account from new ID searches. Existing conversations remain, and authorized administrators retain support access.'}</p>
          {privacyError&&<p role="alert" className="mt-2 text-xs text-red-600">{privacyError}</p>}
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
      {isCustomer && (
        <section className="mt-8 space-y-4" aria-labelledby="account-commercial-heading">
          <div>
            <h2 id="account-commercial-heading" className="text-xl font-black text-primary-950">{fa ? 'امور تجاری من' : 'My commercial workspace'}</h2>
            <p className="mt-1 text-sm text-slate-500">{fa ? 'درخواست‌های قیمت، پیش‌فاکتورها، سفارش‌ها و فاکتورهای شما در این بخش قرار دارند.' : 'Your price requests, quotations, orders and invoices are managed here.'}</p>
          </div>
          {projectsError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{projectsError}</p>}
          {projectsLoading ? <p role="status" className="text-sm text-slate-500">{fa ? 'در حال دریافت اطلاعات…' : 'Loading your records…'}</p> : <CommercialDashboard isAdmin={false} isCustomer projects={projects} />}
        </section>
      )}
      <section className="mt-8" aria-label={fa ? 'پیام‌ها و گفت‌وگوها' : 'Messages and conversations'}>
        <h2 className="mb-4 text-xl font-black text-primary-950">{fa ? 'پیام‌ها و گفت‌وگوها' : 'Messages and conversations'}</h2>
        <SupportInbox />
      </section>
    </main>
  );
}
