import { Building2, DraftingCompass, Handshake, House, UserRound } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import { useLanguage } from '@/i18n/useLanguage';
import type { View } from '@/lib/view';

export function BottomNavigation({ onNavigate }: { onNavigate: (view: View) => void }) {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const items = [
    { key: 'home', label: fa ? 'خانه' : 'Home', icon: House, action: () => onNavigate({ name: 'home' }) },
    { key: 'commercial', label: fa ? 'خدمات و فروش' : 'Services', icon: Building2, action: () => { onNavigate({ name: 'home' }); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('commercial')?.scrollIntoView({ behavior: 'smooth' }))); } },
    { key: 'design', label: fa ? 'طراحی' : 'Design', icon: DraftingCompass, action: () => onNavigate(user ? { name: 'cadWorkspace' } : { name: 'auth', next: { name: 'cadWorkspace' } }) },
    { key: 'partners', label: fa ? 'ورود همکاران' : 'Partner login', icon: Handshake, action: () => onNavigate(user ? { name: 'dashboard' } : { name: 'auth', next: { name: 'dashboard' } }) },
    { key: 'customers', label: fa ? 'ورود کارفرما' : 'Client login', icon: UserRound, action: () => onNavigate(user ? { name: 'dashboard' } : { name: 'auth', next: { name: 'dashboard' } }) },
  ];
  return <nav aria-label={fa ? 'دسترسی سریع' : 'Quick navigation'} className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/90 bg-white/95 px-2 pt-2 shadow-[0_-8px_30px_rgba(15,35,50,.08)] backdrop-blur supports-[padding:max(0px)]:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
    <div className="mx-auto grid max-w-4xl grid-cols-5 gap-1">
      {items.map(({key,label,icon:Icon,action}) => <button key={key} type="button" onClick={action} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-semibold text-slate-600 transition hover:bg-[#f5f1e8] hover:text-[#8b6735] sm:text-xs">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
        <span className="leading-tight">{label}</span>
      </button>)}
    </div>
  </nav>;
}
