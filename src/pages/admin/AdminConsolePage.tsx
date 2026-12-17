import {
  Activity,
  Bell,
  FileText,
  Layers,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AI_TOOLS_CATALOG, CATEGORY_META } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  adminUpdateUser,
  createAnnouncement,
  createTemplate,
  deleteCustomTool,
  fetchAdminDashboardMetrics,
  fetchAllUsersForAdmin,
  saveCustomOrOverrideTool,
  savePlatformSettings,
} from '../../services/firebase/firestoreService';
import { runAiHealthCheck } from '../../services/gemini/clientApi';
import type { AppLanguage, ErrorLogEntry, ToolCategory, UserProfile } from '../../types';

export function AdminConsolePage() {
  const { user, isAdmin, customTools, platformSettings, reloadPlatformData } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'users' | 'tools' | 'platform'>('overview');
  const [loading, setLoading] = useState(true);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [metrics, setMetrics] = useState<{
    totalUsers: number;
    totalDocuments: number;
    totalGenerations: number;
    recentLogs: ErrorLogEntry[];
  }>({
    totalUsers: 0,
    totalDocuments: 0,
    totalGenerations: 0,
    recentLogs: [],
  });

  // Platform settings state
  const [defaultModel, setDefaultModel] = useState(
    platformSettings?.defaultModel || 'gemini-4-hydrogen',
  );
  const [appName, setAppName] = useState(
    platformSettings?.appName || 'Rajshahi AI 3rd Batch Content Writer',
  );
  const [announcementBanner, setAnnouncementBanner] = useState(
    platformSettings?.announcementBanner || '',
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    platformSettings?.maintenanceMode || false,
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Announcement broadcast
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');

  // Public Template publisher
  const [tplTitle, setTplTitle] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [tplCategory, setTplCategory] = useState('Blog Writing');
  const [tplPrompt, setTplPrompt] = useState('');
  const [tplLang, setTplLang] = useState<AppLanguage>('English');

  // Custom / Override Tool Form
  const [toolId, setToolId] = useState('');
  const [toolName, setToolName] = useState('');
  const [toolDesc, setToolDesc] = useState('');
  const [toolCat, setToolCat] = useState<ToolCategory>('writing');
  const [toolPrompt, setToolPrompt] = useState('');
  const [toolSearch, setToolSearch] = useState('');
  const [providerPing, setProviderPing] = useState('');

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [m, users] = await Promise.all([
        fetchAdminDashboardMetrics(),
        fetchAllUsersForAdmin(),
      ]);
      setMetrics(m);
      setUsersList(users);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load admin metrics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [usersList, userSearch]);

  const mergedTools = useMemo(() => {
    const overrideMap = new Map(customTools.map((t) => [t.id, t]));
    const base = AI_TOOLS_CATALOG.map((t) => overrideMap.get(t.id) || t);
    const customOnly = customTools.filter((t) => t.isCustom);
    const all = [...customOnly, ...base];
    const q = toolSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q),
    );
  }, [customTools, toolSearch]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
        <ShieldAlert className="h-10 w-10 text-red-600 dark:text-red-400 mx-auto" />
        <h1 className="font-display text-xl font-bold">Administrator Access Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Your account is not authorized to view the Admin Console. Admin privileges can only be
          granted by an existing verified administrator.
        </p>
      </div>
    );
  }

  const handleToggleUserStatus = async (target: UserProfile) => {
    if (!user) return;
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    try {
      await adminUpdateUser(user.uid, target, { status: nextStatus });
      setUsersList((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, status: nextStatus } : u)),
      );
      showToast(`User ${target.displayName} is now ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update user.', 'error');
    }
  };

  const handleToggleUserRole = async (target: UserProfile) => {
    if (!user) return;
    const nextRole = target.role === 'admin' ? 'user' : 'admin';
    try {
      await adminUpdateUser(user.uid, target, { role: nextRole });
      setUsersList((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: nextRole } : u)),
      );
      showToast(`Role updated to ${nextRole}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update role.', 'error');
    }
  };

  const handleToggleToolEnabled = async (tool: (typeof mergedTools)[number]) => {
    try {
      await saveCustomOrOverrideTool({
        toolId: tool.id,
        name: tool.name,
        description: tool.shortDescription,
        category: tool.category,
        systemPrompt: tool.systemPrompt,
        enabled: tool.enabled === false,
        isCustom: Boolean(tool.isCustom),
      });
      await reloadPlatformData();
      showToast(`${tool.name} ${tool.enabled === false ? 'enabled' : 'disabled'}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update tool.', 'error');
    }
  };

  const handleSaveCustomTool = async (e: FormEvent) => {
    e.preventDefault();
    const cleanId =
      toolId.trim().replace(/[^a-zA-Z0-9_-]/g, '-') ||
      toolName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
    try {
      await saveCustomOrOverrideTool({
        toolId: cleanId,
        name: toolName.trim(),
        description: toolDesc.trim(),
        category: toolCat,
        systemPrompt: toolPrompt.trim(),
        enabled: true,
        isCustom: !AI_TOOLS_CATALOG.some((t) => t.id === cleanId),
      });
      setToolId('');
      setToolName('');
      setToolDesc('');
      setToolPrompt('');
      await reloadPlatformData();
      showToast('AI tool saved successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save tool.', 'error');
    }
  };

  const handleSavePlatformSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingSettings(true);
    try {
      await savePlatformSettings(user.uid, {
        defaultModel,
        appName,
        announcementBanner,
        maintenanceMode,
      });
      await reloadPlatformData();
      showToast('Platform settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createAnnouncement(annTitle, annMessage);
      setAnnTitle('');
      setAnnMessage('');
      showToast('Announcement published to all users.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not publish announcement.', 'error');
    }
  };

  const handleCreatePublicTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await createTemplate({
        userId: user.uid,
        isPublic: true,
        title: tplTitle,
        description: tplDesc,
        category: tplCategory,
        toolId: AI_TOOLS_CATALOG[0].id,
        promptTemplate: tplPrompt,
        defaultTone: 'Professional',
        defaultLanguage: tplLang,
      });
      setTplTitle('');
      setTplDesc('');
      setTplPrompt('');
      showToast('Public template added to library.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create template.', 'error');
    }
  };

  const activeUsersCount = usersList.filter((u) => u.status === 'active').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Admin Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Manage users, AI tool catalog, templates, announcements, error logs, and model config.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
          {(['overview', 'users', 'tools', 'platform'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize cursor-pointer ${
                tab === t
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Total Registered Users</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {loading ? '—' : metrics.totalUsers}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Active Users</span>
                <Activity className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {loading ? '—' : activeUsersCount}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Total Saved Documents</span>
                <FileText className="h-4 w-4 text-blue-600" />
              </div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {loading ? '—' : metrics.totalDocuments}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Available AI Tools</span>
                <Layers className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {mergedTools.filter((t) => t.enabled !== false).length + 2}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">AI Provider Status</h2>
                <p className="text-xs text-slate-500">
                  Active model: <span className="font-mono">{defaultModel}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await runAiHealthCheck(defaultModel);
                    setProviderPing(`Verified live response from ${res.model} in ${res.latencyMs}ms.`);
                  } catch (err) {
                    setProviderPing(err instanceof Error ? err.message : 'Check failed');
                  }
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Verify Live Gemini API
              </button>
            </div>
            {providerPing && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-xs font-mono">
                {providerPing}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="font-display text-lg font-semibold mb-4">Recent Error Logs</h2>
            {metrics.recentLogs.length === 0 ? (
              <p className="text-sm text-slate-500">No error logs recorded.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {metrics.recentLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold text-red-600 dark:text-red-400">
                        [{log.toolId}]
                      </span>{' '}
                      {log.errorMessage}
                    </div>
                    <span className="font-mono text-slate-400">{log.userId.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">User Management</h2>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name or email..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 pr-4 font-medium">{u.displayName}</td>
                    <td className="py-3 pr-4 text-xs text-slate-500">{u.email}</td>
                    <td className="py-3 pr-4 capitalize text-xs font-mono">{u.role}</td>
                    <td className="py-3 pr-4 capitalize text-xs">
                      <span
                        className={
                          u.status === 'active'
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : 'text-red-600 dark:text-red-400 font-medium'
                        }
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleUserRole(u)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium cursor-pointer"
                      >
                        {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleUserStatus(u)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'tools' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveCustomTool}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <div className="flex items-center gap-2 font-display text-base font-semibold">
              <Plus className="h-4 w-4 text-indigo-600" />
              Add or Edit AI Tool
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                type="text"
                required
                value={toolName}
                onChange={(e) => setToolName(e.target.value)}
                placeholder="Tool Name"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={toolId}
                onChange={(e) => setToolId(e.target.value)}
                placeholder="Tool ID (auto if blank)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <select
                value={toolCat}
                onChange={(e) => setToolCat(e.target.value as ToolCategory)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {(Object.keys(CATEGORY_META) as ToolCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              value={toolDesc}
              onChange={(e) => setToolDesc(e.target.value)}
              placeholder="Short description shown in Tool Library"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={2}
              value={toolPrompt}
              onChange={(e) => setToolPrompt(e.target.value)}
              placeholder="System instruction sent to Gemini AI..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Save Tool
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">
                AI Tool Catalog ({mergedTools.length})
              </h2>
              <input
                type="search"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Filter tools..."
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm w-full sm:w-64"
              />
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[460px] overflow-y-auto">
              {mergedTools.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {t.name}
                    </div>
                    <div className="text-xs text-slate-500 capitalize">
                      {t.category} · {t.id}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setToolId(t.id);
                        setToolName(t.name);
                        setToolDesc(t.shortDescription);
                        setToolCat(t.category);
                        setToolPrompt(t.systemPrompt);
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleToolEnabled(t)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        t.enabled === false
                          ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      }`}
                    >
                      {t.enabled === false ? 'Disabled' : 'Enabled'}
                    </button>
                    {t.isCustom && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCustomTool(t.id);
                          await reloadPlatformData();
                          showToast('Custom tool removed.', 'info');
                        }}
                        aria-label="Delete custom tool"
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'platform' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSavePlatformSettings}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold">Platform Settings</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Default Gemini Model</label>
              <select
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (gemini-4-hydrogen)</option>
                <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (gemini-3.5-flash-lite)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Application Name</label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Global Announcement Banner</label>
              <input
                type="text"
                value={announcementBanner}
                onChange={(e) => setAnnouncementBanner(e.target.value)}
                placeholder="Optional top banner shown to signed-in users"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
              />
              Enable maintenance notice banner
            </label>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
            >
              {savingSettings && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Platform Settings
            </button>
          </form>

          <div className="space-y-6">
            <form
              onSubmit={handleSendAnnouncement}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
            >
              <div className="flex items-center gap-2 font-display text-base font-semibold">
                <Bell className="h-4 w-4 text-indigo-600" />
                Broadcast Notification
              </div>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement Title"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={2}
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="Message for Rajshahi AI 3rd Batch members..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Publish Announcement
              </button>
            </form>

            <form
              onSubmit={handleCreatePublicTemplate}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
            >
              <h2 className="font-display text-base font-semibold">Publish Public Template</h2>
              <input
                type="text"
                required
                value={tplTitle}
                onChange={(e) => setTplTitle(e.target.value)}
                placeholder="Template Title"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={tplCategory}
                  onChange={(e) => setTplCategory(e.target.value)}
                  placeholder="Category"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
                <select
                  value={tplLang}
                  onChange={(e) => setTplLang(e.target.value as AppLanguage)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                >
                  <option value="English">English</option>
                  <option value="Bengali">Bengali</option>
                  <option value="Arabic">Arabic</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={tplDesc}
                onChange={(e) => setTplDesc(e.target.value)}
                placeholder="Template Description"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={2}
                value={tplPrompt}
                onChange={(e) => setTplPrompt(e.target.value)}
                placeholder="Prompt Template..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Publish Public Template
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
