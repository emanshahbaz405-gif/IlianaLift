import { Building2, DraftingCompass, House, Info, Phone, Package } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import { useLanguage } from '@/i18n/useLanguage';
import type { View } from '@/lib/view';

export function BottomNavigation({ current, onNavigate }: { current: View['name']; onNavigate: (view: View) => void }) {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const fa = lang === 'fa';
  const items = [
    { key: 'home', label: fa ? 'خانه' : 'Home', icon: House, action: () => onNavigate({ name: 'home' }) },
    { key: 'services', label: fa ? 'خدمات' : 'Services', icon: Building2, action: () => onNavigate({ name: 'services' }) },
    { key: 'products', label: fa ? 'قطعات' : 'Parts', icon: Package, action: () => onNavigate({ name: 'products' }) },
    { key: 'cadWorkspace', label: fa ? 'طراحی' : 'Design', icon: DraftingCompass, action: () => onNavigate(user ? { name: 'cadWorkspace' } : { name: 'auth', next: { name: 'cadWorkspace' } }) },
    { key: 'about', label: fa ? 'درباره ما' : 'About', icon: Info, action: () => onNavigate({ name: 'about' }) },
    { key: 'contact', label: fa ? 'تماس' : 'Contact', icon: Phone, action: () => onNavigate({ name: 'contact' }) },
  ];
  return <nav aria-label={fa ? 'دسترسی سریع' : 'Quick navigation'} className="fixed inset-x-0 bottom-0 z-50 border-t md:hidden border-slate-200/90 bg-white/95 px-2 pt-2 shadow-[0_-8px_30px_rgba(15,35,50,.08)] backdrop-blur supports-[padding:max(0px)]:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
    <div className="mx-auto grid max-w-xl grid-cols-6 gap-1">
      {items.map(({key,label,icon:Icon,action}) => <button key={key} type="button" onClick={action} aria-current={current === key ? 'page' : undefined} className="aria-[current=page]:bg-[#f5f1e8] aria-[current=page]:text-[#8b6735] flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-semibold text-slate-600 transition hover:bg-[#f5f1e8] hover:text-[#8b6735] sm:text-xs">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
        <span className="leading-tight">{label}</span>
      </button>)}
    </div>
  </nav>;
}
