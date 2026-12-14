import { Loader2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { useLanguage } from '@/i18n/useLanguage';
import { PROTECTED_VIEWS, type View } from '@/lib/view';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { BottomNavigation } from '@/components/BottomNavigation';
import { HomePage } from '@/pages/HomePage';
import { AuthPage } from '@/pages/AuthPage';
import { PartnerRegisterPage } from '@/pages/PartnerRegisterPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { NewProjectPage } from '@/pages/NewProjectPage';
const DesignerPage = lazy(() => import('@/pages/DesignerPage').then((module) => ({ default: module.DesignerPage })));
const CadWorkspacePage = lazy(() => import('@/pages/CadWorkspacePage').then((module) => ({ default: module.CadWorkspacePage })));

function App() {
  const [view, setView] = useState<View>({ name: 'home' });
  const { user, profile, isLoading, profileError } = useAuth();
  const { t } = useLanguage();
  const navigate = (next: View) => { window.scrollTo({ top: 0 }); setView(next); };

  const renderPage = () => {
    if (isLoading) return <div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>;
    if (view.name === 'auth') return <AuthPage next={view.next} onDone={navigate} />;
    if (view.name === 'partnerRegister') return <PartnerRegisterPage onBack={() => navigate({ name: 'home' })} />;
    if (PROTECTED_VIEWS.has(view.name) && !user) return <AuthPage next={view} onDone={navigate} />;
    if (PROTECTED_VIEWS.has(view.name) && user && !profile) {
      if (profileError) return <div className="mx-auto max-w-md px-6 py-24 text-center"><p className="text-error-700">{t('common.loadError')}</p></div>;
      return <div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>;
    }
    switch (view.name) {
      case 'home': return <HomePage onNavigate={navigate} />;
      case 'dashboard': return <DashboardPage onNavigate={navigate} />;
      case 'newProject': return <NewProjectPage onNavigate={navigate} />;
      case 'designer': return <DesignerPage target={view.target} onNavigate={navigate} />;
      case 'cadWorkspace': return <CadWorkspacePage onNavigate={navigate} />;
    }
  };
  return <div className="flex min-h-screen flex-col"><SiteHeader onNavigate={navigate} /><main className="flex-1 pb-24"><Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>}>{renderPage()}</Suspense></main><SiteFooter onNavigate={navigate} /><BottomNavigation onNavigate={navigate} /></div>;
}
export default App;
