import { Bell, CheckCircle2, KeyRound, Loader2, LogOut, Save, Settings } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { TONE_OPTIONS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import {
  fetchNotifications,
  markNotificationRead,
} from '../../services/firebase/firestoreService';
import { getAiStatus, runAiHealthCheck } from '../../services/gemini/clientApi';
import type { AppLanguage, AppNotification, ContentLength, ThemeMode } from '../../types';

interface ProfileSettingsPageProps {
  activeSection: 'profile' | 'settings' | 'notifications';
  onNotificationsChanged?: () => void;
}

export function ProfileSettingsPage({
  activeSection,
  onNotificationsChanged,
}: ProfileSettingsPageProps) {
  const {
    user,
    profile,
    preferences,
    platformSettings,
    saveProfile,
    savePreferences,
    changePassword,
    logout,
  } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>(
    preferences?.preferredLanguage || 'English',
  );
  const [defaultTone, setDefaultTone] = useState(preferences?.defaultTone || 'Professional');
  const [defaultLength, setDefaultLength] = useState<ContentLength>(
    preferences?.defaultLength || 'Medium',
  );
  const [prefTheme, setPrefTheme] = useState<ThemeMode>(preferences?.theme || theme);
  const [emailNotifications, setEmailNotifications] = useState(
    preferences?.emailNotifications ?? true,
  );
  const [productUpdates, setProductUpdates] = useState(preferences?.productUpdates ?? true);

  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    defaultModel: string;
    supportedModels: string[];
  } | null>(null);
  const [pingResult, setPingResult] = useState<string>('');
  const [pinging, setPinging] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPhotoURL(profile.photoURL || '');
    }
    if (preferences) {
      setPreferredLanguage(preferences.preferredLanguage);
      setDefaultTone(preferences.defaultTone);
      setDefaultLength(preferences.defaultLength);
      setPrefTheme(preferences.theme);
      setEmailNotifications(preferences.emailNotifications);
      setProductUpdates(preferences.productUpdates);
    }
  }, [profile, preferences]);

  useEffect(() => {
    if (activeSection === 'notifications' && user) {
      setLoadingNotifs(true);
      fetchNotifications(user.uid)
        .then(setNotifications)
        .catch(() => {})
        .finally(() => setLoadingNotifs(false));
    }
    if (activeSection === 'settings') {
      getAiStatus().then(setAiStatus).catch(() => {});
    }
  }, [activeSection, user]);

  const handleSaveProfileAndPrefs = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await saveProfile(displayName, photoURL);
      await savePreferences({
        preferredLanguage,
        defaultTone,
        defaultLength,
        theme: prefTheme,
        emailNotifications,
        productUpdates,
      });
      setTheme(prefTheme);
      showToast('Profile and preferences saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save changes.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(newPassword);
      setNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Please sign out and sign back in before updating your password.',
        'error',
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      onNotificationsChanged?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update notification.', 'error');
    }
  };

  const handlePingAi = async () => {
    setPinging(true);
    setPingResult('');
    try {
      const res = await runAiHealthCheck(platformSettings?.defaultModel);
      setPingResult(`Connected to ${res.model} (${res.latencyMs}ms response).`);
      showToast('Gemini AI backend is healthy.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Health check failed.';
      setPingResult(msg);
      showToast(msg, 'error');
    } finally {
      setPinging(false);
    }
  };

  if (activeSection === 'notifications') {
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Notifications & Announcements
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Platform updates, batch announcements, and account notices.
          </p>
        </div>

        {loadingNotifs ? (
          <div className="h-32 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <Bell className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              You are all caught up. No new notifications.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-5 flex items-start justify-between gap-4 ${
                  n.read
                    ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    : 'border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/30'
                }`}
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 capitalize mb-1">
                    {n.type}
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {n.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                </div>
                {!n.read && n.userId === user?.uid && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="rounded-lg border border-indigo-300 dark:border-indigo-700 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 shrink-0 cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeSection === 'settings') {
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Application Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Inspect active AI engine configuration, appearance, and workspace defaults.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2 font-display text-base font-semibold">
            <Settings className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            AI Engine Configuration
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4">
              <div className="text-xs text-slate-500 mb-1">Active Model</div>
              <div className="font-mono font-semibold text-slate-900 dark:text-white">
                {platformSettings?.defaultModel || aiStatus?.defaultModel || 'gemini-4-hydrogen'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4">
              <div className="text-xs text-slate-500 mb-1">Server Key Status</div>
              <div className="font-medium text-slate-900 dark:text-white">
                {aiStatus?.configured ? 'Configured on Server' : 'Checking...'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={pinging}
              onClick={handlePingAi}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
            >
              {pinging ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Test Gemini Connection
            </button>
            {pingResult && (
              <span className="text-xs text-slate-600 dark:text-slate-300">{pingResult}</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Profile & Preferences
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Personalize your default language, tone, theme, and account security.
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      <form
        onSubmit={handleSaveProfileAndPrefs}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          {photoURL ? (
            <img
              src={photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="h-14 w-14 rounded-2xl bg-indigo-600 text-white font-display font-bold text-lg flex items-center justify-center">
              {(displayName || user?.email || 'U').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="font-display font-semibold text-slate-900 dark:text-white">
              {displayName || 'Member'}
            </div>
            <div className="text-xs text-slate-500">{user?.email}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Profile Picture URL</label>
            <input
              type="url"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Preferred Language</label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as AppLanguage)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            >
              <option value="English">English</option>
              <option value="Bengali">Bengali (বাংলা)</option>
              <option value="Arabic">Arabic (العربية)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Default Tone</label>
            <select
              value={defaultTone}
              onChange={(e) => setDefaultTone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Default Output Length</label>
            <select
              value={defaultLength}
              onChange={(e) => setDefaultLength(e.target.value as ContentLength)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            >
              <option value="Short">Short</option>
              <option value="Medium">Medium</option>
              <option value="Long">Long</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Theme Selection</label>
            <select
              value={prefTheme}
              onChange={(e) => setPrefTheme(e.target.value as ThemeMode)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="text-xs font-semibold text-slate-500">Notification Preferences</div>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="rounded border-slate-300"
            />
            Receive workspace activity summaries
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={productUpdates}
              onChange={(e) => setProductUpdates(e.target.checked)}
              className="rounded border-slate-300"
            />
            Receive Rajshahi AI 3rd Batch announcements
          </label>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
        >
          {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Profile & Preferences
        </button>
      </form>

      {/* Password Management */}
      <form
        onSubmit={handlePasswordChange}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="flex items-center gap-2 font-display text-base font-semibold">
          <KeyRound className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          Password Management
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Set or update your account password (available for email/password accounts).
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="password"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 characters)"
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={savingPassword || newPassword.length < 6}
            className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
