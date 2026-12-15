import { ArrowUpRight, DraftingCompass, Handshake, MessageSquareText } from 'lucide-react';
import { useLanguage } from '@/i18n/useLanguage';
import { Logo } from '@/components/Logo';
import type { View } from '@/lib/view';

export function SiteFooter({ onNavigate }: { onNavigate: (view: View) => void }) {
  const { t, lang } = useLanguage();
  const fa = lang === 'fa';
  const goTo = (id: string) => {
    onNavigate({ name: 'home' });
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  };
  return (
    <footer className="border-t border-[#203b4b] bg-[#071b28] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_.8fr_.8fr]">
        <div className="max-w-sm">
          <Logo tone="light"/>
          <p className="mt-5 text-sm leading-7 text-slate-300">{fa ? 'راهکارهای طراحی، تأمین، نصب و نگهداری آسانسور و پله‌برقی؛ با تمرکز بر مهندسی، کیفیت اجرا و پشتیبانی پروژه.' : 'Elevator and escalator design, supply, installation and maintenance—focused on engineering, delivery quality and project support.'}</p>
          <a href="https://ilianalift.ir" target="_blank" rel="noreferrer" dir="ltr" className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#dfc18d] transition hover:text-white">IlianaLift.ir <ArrowUpRight className="h-3.5 w-3.5"/></a>
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-white">{fa ? 'راهکارها' : 'Solutions'}</h3>
          <div className="mt-4 flex flex-col items-start gap-3 text-sm text-slate-300">
            <button type="button" onClick={()=>goTo('solutions')} className="transition hover:text-[#dfc18d]">{fa?'انواع سیستم‌ها':'Lift systems'}</button>
            <button type="button" onClick={()=>goTo('engineering')} className="inline-flex items-center gap-2 transition hover:text-[#dfc18d]"><DraftingCompass className="h-4 w-4"/>{fa?'محیط مهندسی':'Engineering workspace'}</button>
            <button type="button" onClick={()=>goTo('commercial')} className="inline-flex items-center gap-2 transition hover:text-[#dfc18d]"><MessageSquareText className="h-4 w-4"/>{fa?'خدمات و استعلام':'Services & enquiries'}</button>
            <button type="button" onClick={()=>onNavigate({name:'services'})} className="transition hover:text-[#dfc18d]">{fa?'صفحه خدمات':'Services page'}</button>
            <button type="button" onClick={()=>onNavigate({name:'about'})} className="transition hover:text-[#dfc18d]">{fa?'درباره ما':'About us'}</button>
            <button type="button" onClick={()=>onNavigate({name:'contact'})} className="transition hover:text-[#dfc18d]">{fa?'تماس با ما':'Contact us'}</button>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-white">{fa ? 'همکاری با ایلیانا' : 'Work with Iliana'}</h3>
          <div className="mt-4 flex flex-col items-start gap-3 text-sm text-slate-300">
            <button type="button" onClick={()=>onNavigate({name:'partnerRegister'})} className="inline-flex items-center gap-2 transition hover:text-[#dfc18d]"><Handshake className="h-4 w-4"/>{fa?'ثبت‌نام همکاران':'Partner registration'}</button>
            <button type="button" onClick={()=>goTo('consultation')} className="transition hover:text-[#dfc18d]">{fa?'درخواست مشاوره':'Request consultation'}</button>
            <button type="button" onClick={()=>onNavigate({name:'auth',next:{name:'dashboard'}})} className="transition hover:text-[#dfc18d]">{t('common.signIn')}</button>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{fa ? '© کلیه حقوق این وب‌سایت متعلق به شرکت آسان‌سازان آذربرزین است.' : '© Iliana Lift. All rights reserved.'}</p>
          <p>{t('home.footer')}</p>
        </div>
      </div>
    </footer>
  );
}
