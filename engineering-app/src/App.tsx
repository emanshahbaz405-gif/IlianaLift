import { Loader2, LogOut } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { apiUrl } from '@/lib/api';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { signOutUser } from '@/lib/authService';
import { useLanguage } from '@/i18n/useLanguage';
import { PROTECTED_VIEWS, type View } from '@/lib/view';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { BottomNavigation } from '@/components/BottomNavigation';
import { HomePage } from '@/pages/HomePage';
import { AccountPage } from '@/pages/AccountPage';
const AuthPage = lazy(() => import('@/pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const PartnerRegisterPage = lazy(() => import('@/pages/PartnerRegisterPage').then((module) => ({ default: module.PartnerRegisterPage })));
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const NewProjectPage = lazy(() => import('@/pages/NewProjectPage').then((module) => ({ default: module.NewProjectPage })));
const DesignerPage = lazy(() => import('@/pages/DesignerPage').then((module) => ({ default: module.DesignerPage })));
const CadWorkspacePage = lazy(() => import('@/pages/CadWorkspacePage').then((module) => ({ default: module.CadWorkspacePage })));
const ServicesPage = lazy(() => import('@/pages/ServicesPage').then((module) => ({ default: module.ServicesPage })));
const AboutPage = lazy(() => import('@/pages/AboutPage').then((module) => ({ default: module.AboutPage })));
const ContactPage = lazy(() => import('@/pages/ContactPage').then((module) => ({ default: module.ContactPage })));
const ProductsPage = lazy(() => import('@/pages/ProductsPage').then((module) => ({ default: module.ProductsPage })));

const PAGE_PATHS = ['services', 'about', 'contact', 'products'] as const;
const isNativeApp = Capacitor.isNativePlatform();
const initialAdminMode = window.location.pathname === '/admin-app.html' || window.location.pathname === '/admin';
const viewFromPath = (): View => {
  if (window.location.pathname === '/admin-app.html' || window.location.pathname === '/admin') return { name: 'dashboard' };
  if (window.location.pathname === '/account') return { name: 'account' };
  const name = PAGE_PATHS.find((page) => window.location.pathname === `/${page}`);
  return name ? { name } : { name: 'home' };
};

function App() {
  const [adminMode, setAdminMode] = useState(initialAdminMode);
  const [view, setView] = useState<View>(() => initialAdminMode ? { name: 'dashboard' } : viewFromPath());
  const { user, profile, isLoading, profileError } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = (next: View) => {
    const nextAdminMode = next.name === 'dashboard' && (Boolean(profile?.is_owner) || adminMode || window.location.pathname === '/admin-app.html' || window.location.pathname === '/admin');
    const path = next.name === 'account' ? '/account' : PAGE_PATHS.some((page) => page === next.name) ? `/${next.name}` : next.name === 'dashboard' && nextAdminMode && !isNativeApp ? '/admin-app.html' : '/';
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
    setAdminMode(nextAdminMode);
    window.scrollTo({ top: 0 });
    setView(next);
  };
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('google_auth') !== 'success') return;
    const target = params.get('next') === '/admin-app.html' ? '/admin-app.html' : '/account';
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new Event('iliana:auth-changed'));
    if (target === '/admin-app.html') {
      setAdminMode(true);
      setView({ name: 'dashboard' });
    } else {
      setAdminMode(false);
      setView({ name: 'account' });
    }
  }, []);
  useEffect(() => {
    if (!isNativeApp) return;
    let active = true;
    let processing = false;
    const completeNativeGoogleLogin = async (rawUrl: string) => {
      if (!active || processing) return;
      let callback: URL;
      try { callback = new URL(rawUrl); } catch { return; }
      if (callback.protocol !== 'ilianalift:' || callback.hostname !== 'auth' || callback.pathname !== '/callback') return;
      const ticket = callback.searchParams.get('ticket') || '';
      if (!/^[a-f0-9]{64}$/i.test(ticket)) return;
      processing = true;
      try {
        const exchange = await fetch(apiUrl('/api/auth/google/native-exchange'), {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ticket }),
        });
        if (!exchange.ok) throw new Error('Google sign-in handoff expired');
        window.dispatchEvent(new Event('iliana:auth-changed'));
        const meResponse = await fetch(apiUrl('/api/auth/me'), { credentials: 'include', headers: { Accept: 'application/json' } });
        if (!meResponse.ok) throw new Error('Unable to load the signed-in account');
        const me = await meResponse.json() as { profile?: { is_owner?: boolean; is_admin?: boolean } };
        const isOwner = Boolean(me.profile?.is_owner || me.profile?.is_admin);
        window.history.replaceState(null, '', '/');
        setAdminMode(isOwner);
        setView(isOwner ? { name: 'dashboard' } : { name: 'account' });
        window.scrollTo({ top: 0 });
      } catch {
        window.history.replaceState(null, '', '/');
        setAdminMode(false);
        setView({ name: 'auth', next: { name: 'account' } });
      } finally {
        processing = false;
      }
    };
    const listener = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      void completeNativeGoogleLogin(url);
    });
    void CapacitorApp.getLaunchUrl().then((launch) => {
      if (launch?.url) void completeNativeGoogleLogin(launch.url);
    }).catch(() => undefined);
    return () => {
      active = false;
      void listener.then((handle) => handle.remove()).catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const fa = lang === 'fa';
    const pages: Record<string, [string, string]> = {
      home: [fa ? 'ایلیانا لیفت | طراحی، تأمین، نصب و سرویس آسانسور' : 'Iliana Lift | Elevator design, supply, installation and service', fa ? 'شرکت آسان‌سازان آذر برزین؛ طراحی مهندسی، تأمین تجهیزات، نصب و نگهداری آسانسور و پله‌برقی.' : 'Engineering, equipment supply, installation and maintenance of elevators and escalators.'],
      account: [fa ? 'حساب من | ایلیانا لیفت' : 'My account | Iliana Lift', fa ? 'مشاهده اطلاعات حساب کاربری ایلیانا لیفت.' : 'View your IlianaLift account information.'],
      services: [fa ? 'خدمات آسانسور و پله‌برقی | ایلیانا لیفت' : 'Services | Iliana Lift', fa ? 'طراحی، تأمین تجهیزات، نصب، راه‌اندازی و سرویس دوره‌ای آسانسور و پله‌برقی.' : 'Design, equipment supply, installation, commissioning and maintenance.'],
      products: [fa ? 'قطعات و تجهیزات آسانسور | ایلیانا لیفت' : 'Elevator equipment | Iliana Lift', fa ? 'کاتالوگ قطعات و تجهیزات آسانسور و استعلام قیمت.' : 'Elevator parts and equipment catalogue with price enquiries.'],
      about: [fa ? 'درباره ما | ایلیانا لیفت' : 'About | Iliana Lift', fa ? 'آشنایی با شرکت آسان‌سازان آذر برزین و حوزه فعالیت ایلیانا لیفت.' : 'About Asan Sazan Azar Barzin and Iliana Lift.'],
      contact: [fa ? 'تماس و استعلام قیمت | ایلیانا لیفت' : 'Contact | Iliana Lift', fa ? 'درخواست مشاوره، استعلام قیمت و سرویس آسانسور.' : 'Request a consultation, a quotation or service.'],
    };
    const [title, description] = pages[view.name] ?? pages.home;
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.documentElement.lang = fa ? 'fa' : 'en';
  }, [view.name, lang]);
  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname;
      setAdminMode(path === '/admin-app.html' || path === '/admin');
      setView(viewFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const renderPage = () => {
    if (isLoading) return <div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>;
    if (view.name === 'auth') return <AuthPage next={view.next} onDone={navigate} />;
    if (view.name === 'partnerRegister') return <PartnerRegisterPage user={user} onBack={() => navigate({ name: 'home' })} onSignIn={() => navigate({ name: 'auth', next: { name: 'partnerRegister' } })} />;
    if (PROTECTED_VIEWS.has(view.name) && !user) return <AuthPage next={view} onDone={navigate} />;
    if (adminMode && user && !profile?.is_owner && !profile?.is_admin) return <div className="mx-auto max-w-lg px-6 py-24 text-center"><div className="card p-8"><h1 className="text-xl font-bold text-primary-950">دسترسی غیرمجاز</h1><p className="mt-3 text-sm text-slate-600">این برنامه فقط برای مدیر کل ایلیانا لیفت است.</p></div></div>;
    if (PROTECTED_VIEWS.has(view.name) && user && !profile) {
      if (profileError) return <div className="mx-auto max-w-md px-6 py-24 text-center"><p className="text-error-700">{t('common.loadError')}</p></div>;
      return <div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>;
    }
    switch (view.name) {
      case 'home': return <HomePage onNavigate={navigate} />;
      case 'dashboard': return <DashboardPage onNavigate={navigate} />;
      case 'account': return <AccountPage />;
      case 'newProject': return <NewProjectPage onNavigate={navigate} />;
      case 'designer': return <DesignerPage target={view.target} onNavigate={navigate} />;
      case 'cadWorkspace': return <CadWorkspacePage onNavigate={navigate} equipmentType={view.equipmentType} initialCategory={view.initialCategory} initialSpecs={view.initialSpecs} initialProjectName={view.initialProjectName} />;
      case 'services': return <ServicesPage onNavigate={navigate} />;
      case 'about': return <AboutPage onNavigate={navigate} />;
      case 'contact': return <ContactPage />;
      case 'products': return <ProductsPage onNavigate={navigate} />;
    }
  };
  if (adminMode) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-950 text-sm font-black text-white">IL</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-primary-950">ایلیانا لیفت</p>
                <p className="truncate text-xs text-slate-500">پنل مدیریت خصوصی</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">{user && <button type="button" onClick={() => navigate({ name: 'account' })} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white py-1 ps-1 pe-3 text-xs font-bold text-primary-950" aria-label="حساب من"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-950 text-sm font-black text-white">{[profile?.full_name || user.full_name || user.email][0]?.trim()?.charAt(0)?.toLocaleUpperCase() || 'U'}</span><span className="hidden max-w-28 truncate sm:block">{profile?.full_name || user.full_name || user.email}</span></button>}<button type="button" onClick={() => navigate({ name: 'home' })} className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-primary-900 hover:bg-slate-50 sm:px-4 sm:text-sm">مشاهده وب‌سایت</button><button type="button" onClick={() => { void signOutUser().catch(() => window.dispatchEvent(new Event('iliana:auth-changed'))); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50" aria-label="خروج از حساب"><LogOut className="h-4 w-4"/>خروج</button></div>
          </div>
        </header>
        <main className="w-full flex-1 pb-8"><Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>}>{renderPage()}</Suspense></main>
        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">دسترسی اختصاصی مدیریت ایلیانا لیفت · نشست امن و دسترسی مالک</footer>
      </div>
    );
  }
  return <div className="flex min-h-screen flex-col"><SiteHeader current={view.name} onNavigate={navigate} /><main className="flex-1 pb-24"><Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center text-slate-500"><Loader2 className="h-6 w-6 animate-spin" aria-label={t('common.loading')} /></div>}>{renderPage()}</Suspense></main>{!isNativeApp && <SiteFooter onNavigate={navigate} />}<BottomNavigation current={view.name} onNavigate={navigate} /></div>;
}
export default App;
