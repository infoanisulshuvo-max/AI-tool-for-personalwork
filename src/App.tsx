import { Loader2 } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppLayout } from './components/layout/AppLayout';
import { AI_TOOLS_CATALOG, CATEGORY_META, findToolById } from './config/toolsCatalog';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthPages } from './pages/auth/AuthPages';
import { LandingPage } from './pages/landing/LandingPage';
import { PublicInfoPages } from './pages/landing/PublicInfoPages';
import { fetchNotifications } from './services/firebase/firestoreService';
import type { AppRoute, ToolCategory } from './types';

const DashboardPage = lazy(() =>
  import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ToolsLibraryPage = lazy(() =>
  import('./pages/tools/ToolsLibraryPage').then((m) => ({ default: m.ToolsLibraryPage })),
);
const UniversalToolStudio = lazy(() =>
  import('./components/editor/UniversalToolStudio').then((m) => ({
    default: m.UniversalToolStudio,
  })),
);
const PromptGeneratorPage = lazy(() =>
  import('./pages/prompts/PromptGeneratorPage').then((m) => ({
    default: m.PromptGeneratorPage,
  })),
);
const VideoStudioPage = lazy(() =>
  import('./pages/video-studio/VideoStudioPage').then((m) => ({ default: m.VideoStudioPage })),
);
const HistoryDocumentsPage = lazy(() =>
  import('./pages/history/HistoryDocumentsPage').then((m) => ({
    default: m.HistoryDocumentsPage,
  })),
);
const TemplatesPage = lazy(() =>
  import('./pages/templates/TemplatesPage').then((m) => ({ default: m.TemplatesPage })),
);
const ProfileSettingsPage = lazy(() =>
  import('./pages/profile/ProfileSettingsPage').then((m) => ({
    default: m.ProfileSettingsPage,
  })),
);
const AdminConsolePage = lazy(() =>
  import('./pages/admin/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage })),
);

const PUBLIC_ROUTES = new Set<AppRoute>([
  'landing',
  'login',
  'register',
  'forgot-password',
  'about',
  'contact',
  'privacy',
  'terms',
]);

function RouteFallback() {
  return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
    </div>
  );
}

function AppRouter() {
  const { user, authReady, customTools } = useAuth();
  const [route, setRoute] = useState<AppRoute>('landing');
  const [activeToolId, setActiveToolId] = useState<string>(AI_TOOLS_CATALOG[0].id);
  const [templatePromptPrefill, setTemplatePromptPrefill] = useState<string | undefined>(
    undefined,
  );
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnreadCount = useCallback(() => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }
    fetchNotifications(user.uid)
      .then((list) => setUnreadNotifications(list.filter((n) => !n.read).length))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  // Redirect unauthenticated users away from protected routes
  useEffect(() => {
    if (authReady && !user && !PUBLIC_ROUTES.has(route)) {
      setRoute('login');
    }
  }, [authReady, user, route]);

  const navigate = useCallback(
    (nextRoute: AppRoute, toolId?: string) => {
      if (toolId) {
        setActiveToolId(toolId);
      }
      setTemplatePromptPrefill(undefined);
      if (!PUBLIC_ROUTES.has(nextRoute) && authReady && !user) {
        setRoute('login');
        return;
      }
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [authReady, user],
  );

  const handleUseTemplate = (toolId: string, promptTemplate: string) => {
    setActiveToolId(toolId);
    setTemplatePromptPrefill(promptTemplate);
    setRoute('tool-studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeTool = useMemo(
    () => findToolById(activeToolId, customTools) || AI_TOOLS_CATALOG[0],
    [activeToolId, customTools],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (route === 'landing') {
    return <LandingPage onNavigate={navigate} />;
  }

  if (route === 'about' || route === 'contact' || route === 'privacy' || route === 'terms') {
    return <PublicInfoPages page={route} onNavigate={navigate} />;
  }

  if (route === 'login' || route === 'register' || route === 'forgot-password') {
    return <AuthPages mode={route} onNavigate={navigate} />;
  }

  const categoryFromRoute: Record<string, ToolCategory> = {
    'cat-writing': 'writing',
    'cat-seo': 'seo',
    'cat-social': 'social',
    'cat-marketing': 'marketing',
    'cat-business': 'business',
    'cat-productivity': 'productivity',
  };

  const breadcrumbMap: Record<AppRoute, string> = {
    landing: 'Home',
    login: 'Sign In',
    register: 'Register',
    'forgot-password': 'Reset Password',
    about: 'About Us',
    contact: 'Contact Us',
    privacy: 'Privacy Policy',
    terms: 'Terms & Conditions',
    dashboard: 'Dashboard',
    'tools-library': 'AI Tools Library',
    'cat-writing': CATEGORY_META.writing.label,
    'cat-seo': CATEGORY_META.seo.label,
    'cat-social': CATEGORY_META.social.label,
    'cat-marketing': CATEGORY_META.marketing.label,
    'cat-business': CATEGORY_META.business.label,
    'cat-productivity': CATEGORY_META.productivity.label,
    'tool-studio': activeTool.name,
    'prompt-generator': 'Prompt Generator',
    'video-studio': 'Video Studio',
    history: 'History & Documents',
    templates: 'Template Library',
    profile: 'Profile & Preferences',
    notifications: 'Notifications',
    settings: 'Application Settings',
    admin: 'Admin Console',
  };

  return (
    <AppLayout
      currentRoute={route}
      breadcrumbTitle={breadcrumbMap[route]}
      unreadNotifications={unreadNotifications}
      onNavigate={navigate}
    >
      <Suspense fallback={<RouteFallback />}>
        {route === 'dashboard' && <DashboardPage onNavigate={navigate} />}
        {route === 'tools-library' && (
          <ToolsLibraryPage initialCategory="all" onNavigate={navigate} />
        )}
        {route in categoryFromRoute && (
          <ToolsLibraryPage
            initialCategory={categoryFromRoute[route]}
            onNavigate={navigate}
          />
        )}
        {route === 'tool-studio' && (
          <UniversalToolStudio
            tool={activeTool}
            initialTemplatePrompt={templatePromptPrefill}
            onBack={(backRoute) => navigate(backRoute)}
          />
        )}
        {route === 'prompt-generator' && <PromptGeneratorPage />}
        {route === 'video-studio' && <VideoStudioPage />}
        {route === 'history' && <HistoryDocumentsPage />}
        {route === 'templates' && <TemplatesPage onUseTemplate={handleUseTemplate} />}
        {(route === 'profile' || route === 'settings' || route === 'notifications') && (
          <ProfileSettingsPage
            activeSection={route}
            onNotificationsChanged={refreshUnreadCount}
          />
        )}
        {route === 'admin' && <AdminConsolePage />}
      </Suspense>
    </AppLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
