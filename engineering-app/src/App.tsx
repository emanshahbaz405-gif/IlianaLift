import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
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
import { DesignerPage } from '@/pages/DesignerPage';
import { CadWorkspacePage } from '@/pages/CadWorkspacePage';
import { ServicesPage } from '@/pages/ServicesPage';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';
import { ProductsPage } from '@/pages/ProductsPage';

const PAGE_PATHS = ['services', 'about', 'contact', 'products'] as const;
const viewFromPath = (): View => {
  if (window.location.pathname === '/admin-app.html' || window.location.pathname === '/admin') return { name: 'dashboard' };
  const name = PAGE_PATHS.find((page) => window.location.pathname === `/${page}`);
  return name ? { name } : { name: 'home' };
};

function App() {
  const [view, setView] = useState<View>(viewFromPath);
  const { user, profile, isLoading, profileError, isAdmin } = useAuth();
  const { t } = useLanguage();
  const navigate = (next: View) => {
    const isAdminApp = window.location.pathname === '/admin-app.html' || window.location.pathname === '/admin';
    const path = PAGE_PATHS.some((page) => page === next.name) ? `/${next.name}` : next.name === 'dashboard' && isAdminApp ? '/admin-app.html' : '/';
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
    window.scrollTo({ top: 0 });
    setView(next);
  };
  useEffect(() => {
    const onPopState = () => setView(viewFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const renderPage = () => {
    if (isLoading) return <div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>;
    if (view.name === 'auth') return <AuthPage next={view.next} onDone={navigate} />;
    if (view.name === 'partnerRegister') return <PartnerRegisterPage user={user} onBack={() => navigate({ name: 'home' })} onSignIn={() => navigate({ name: 'auth', next: { name: 'partnerRegister' } })} />;
    if (PROTECTED_VIEWS.has(view.name) && !user) return <AuthPage next={view} onDone={navigate} />;
    if ((window.location.pathname === '/admin-app.html' || window.location.pathname === '/admin') && user && !profile?.is_owner) return <div className="mx-auto max-w-lg px-6 py-24 text-center"><div className="card p-8"><h1 className="text-xl font-bold text-primary-950">دسترسی غیرمجاز</h1><p className="mt-3 text-sm text-slate-600">این برنامه فقط برای مدیر کل ایلیانا لیفت است.</p></div></div>;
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
      case 'services': return <ServicesPage onNavigate={navigate} />;
      case 'about': return <AboutPage onNavigate={navigate} />;
      case 'contact': return <ContactPage />;
      case 'products': return <ProductsPage onNavigate={navigate} />;
    }
  };
  return <div className="flex min-h-screen flex-col"><SiteHeader onNavigate={navigate} /><main className="flex-1 pb-24">{renderPage()}</main><SiteFooter onNavigate={navigate} /><BottomNavigation current={view.name} onNavigate={navigate} /></div>;
}
export default App;
