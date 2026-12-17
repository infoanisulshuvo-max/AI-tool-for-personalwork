import {
  BarChart3,
  Bell,
  BookTemplate,
  Briefcase,
  CheckCircle2,
  FileClock,
  Film,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  PenTool,
  RefreshCw,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Sun,
  TerminalSquare,
  UserCircle,
  X,
  Zap,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import type { AppRoute } from '../../types';

interface AppLayoutProps {
  currentRoute: AppRoute;
  breadcrumbTitle: string;
  unreadNotifications: number;
  onNavigate: (route: AppRoute, toolId?: string) => void;
  children: ReactNode;
}

interface NavItem {
  route: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
}

const PRIMARY_NAV: NavItem[] = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'tools-library', label: 'AI Tools Library', icon: Layers },
  { route: 'cat-writing', label: 'AI Writing', icon: PenTool },
  { route: 'cat-seo', label: 'SEO Tools', icon: BarChart3 },
  { route: 'cat-social', label: 'Social Media', icon: Share2 },
  { route: 'cat-marketing', label: 'Digital Marketing', icon: Megaphone },
  { route: 'cat-business', label: 'Business Tools', icon: Briefcase },
  { route: 'cat-productivity', label: 'Productivity', icon: Zap },
  { route: 'prompt-generator', label: 'Prompt Generator', icon: TerminalSquare },
  { route: 'video-studio', label: 'Video Studio', icon: Film },
];

const WORKSPACE_NAV: NavItem[] = [
  { route: 'history', label: 'History & Documents', icon: FileClock },
  { route: 'templates', label: 'Templates', icon: BookTemplate },
  { route: 'notifications', label: 'Notifications', icon: Bell },
  { route: 'profile', label: 'Profile & Settings', icon: UserCircle },
  { route: 'settings', label: 'Application Settings', icon: Settings },
];

export function AppLayout({
  currentRoute,
  breadcrumbTitle,
  unreadNotifications,
  onNavigate,
  children,
}: AppLayoutProps) {
  const {
    user,
    profile,
    isAdmin,
    isSuspended,
    platformSettings,
    logout,
    resendVerificationEmail,
    refreshAuthState,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [verifyingBusy, setVerifyingBusy] = useState(false);

  const handleSelectRoute = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully.', 'info');
    onNavigate('landing');
  };

  const handleResendVerification = async () => {
    setVerifyingBusy(true);
    try {
      await resendVerificationEmail();
      showToast('Verification email sent! Please check your inbox.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send email.', 'error');
    } finally {
      setVerifyingBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifyingBusy(true);
    try {
      await refreshAuthState();
      showToast('Account verification status refreshed.', 'info');
    } finally {
      setVerifyingBusy(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-2 pb-4 mb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <BrandLogo compact onClick={() => handleSelectRoute('dashboard')} />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              currentRoute === item.route ||
              (item.route === 'tools-library' && currentRoute === 'tool-studio');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelectRoute(item.route)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
          {WORKSPACE_NAV.map((item) => {
            const Icon = item.icon;
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelectRoute(item.route)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.route === 'notifications' && unreadNotifications > 0 && (
                  <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            );
          })}

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleSelectRoute('admin')}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                currentRoute === 'admin'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              <span className="truncate">Admin Console</span>
            </button>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-2.5">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile?.displayName || 'User avatar'}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-lg object-cover shrink-0"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white shrink-0">
              {(profile?.displayName || user?.email || 'U').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {profile?.displayName || user?.displayName || 'Member'}
            </div>
            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
              {user?.email}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  if (isSuspended && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-red-700 dark:text-red-400">
            Account Suspended
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your account access has been paused by an administrator. Please contact support at
            info.anisulshuvo@gmail.com for assistance.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-slate-400">Workspace</span>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
                <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                  {breadcrumbTitle}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('tools-library')}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                New Content
              </button>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                aria-label="Notifications"
                className="relative rounded-xl border border-slate-200 dark:border-slate-800 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadNotifications}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Platform Announcement Banner */}
        {platformSettings?.announcementBanner && (
          <div className="border-b border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/40 px-4 sm:px-6 py-2.5 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200">
            {platformSettings.announcementBanner}
          </div>
        )}

        {/* Email Verification Notice for Email/Password accounts */}
        {user && !user.emailVerified && (
          <div className="border-b border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <div>
              Please verify your email address ({user.email}) to enable cloud document saving, or
              sign in with Google for instant verified access.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={verifyingBusy}
                onClick={handleResendVerification}
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 cursor-pointer disabled:opacity-50"
              >
                Resend Verification
              </button>
              <button
                type="button"
                disabled={verifyingBusy}
                onClick={handleRefreshVerification}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-medium hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                I&apos;ve Verified
              </button>
            </div>
          </div>
        )}

        {/* Maintenance Warning */}
        {platformSettings?.maintenanceMode && !isAdmin && (
          <div className="border-b border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 sm:px-6 py-2.5 text-xs sm:text-sm text-red-800 dark:text-red-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Platform maintenance mode is currently active. Some generation services may pause briefly.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
