import {
  ArrowRight,
  Clock,
  FileText,
  Film,
  Layers,
  PenTool,
  TerminalSquare,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AI_TOOLS_CATALOG, CATEGORY_META } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { fetchUserDocuments, fetchUserHistory } from '../../services/firebase/firestoreService';
import type { AppRoute, GenerationHistoryItem, SavedDocument, ToolCategory } from '../../types';

interface DashboardPageProps {
  onNavigate: (route: AppRoute, toolId?: string) => void;
}

const QUICK_ACCESS_ITEMS: Array<{
  label: string;
  route: AppRoute;
  toolId?: string;
  category: string;
}> = [
  { label: 'AI Blog Writer', route: 'tool-studio', toolId: 'ai-blog-post-generator', category: 'Writing' },
  { label: 'Article Generator', route: 'tool-studio', toolId: 'ai-article-writer', category: 'Writing' },
  { label: 'SEO Title Generator', route: 'tool-studio', toolId: 'seo-title-generator', category: 'SEO' },
  { label: 'Meta Description Generator', route: 'tool-studio', toolId: 'meta-description-generator', category: 'SEO' },
  { label: 'Facebook Ad Copy', route: 'tool-studio', toolId: 'facebook-ads-copy-generator', category: 'Marketing' },
  { label: 'Instagram Caption', route: 'tool-studio', toolId: 'instagram-caption-generator', category: 'Social' },
  { label: 'YouTube Script Generator', route: 'video-studio', category: 'Video Studio' },
  { label: 'Email Writer', route: 'tool-studio', toolId: 'professional-email-writer', category: 'Writing' },
  { label: 'AI Translator', route: 'tool-studio', toolId: 'ai-translator', category: 'Productivity' },
  { label: 'Prompt Generator', route: 'prompt-generator', category: 'Prompts' },
];

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { user, profile, customTools } = useAuth();
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    Promise.all([fetchUserDocuments(user.uid, 20), fetchUserHistory(user.uid, 25)])
      .then(([docs, hist]) => {
        if (!active) return;
        setDocuments(docs);
        setHistory(hist);
      })
      .catch((err) => {
        console.error('Dashboard load error:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const totalToolsCount = useMemo(() => {
    const disabled = new Set(customTools.filter((t) => t.enabled === false).map((t) => t.id));
    const extras = customTools.filter((t) => t.isCustom && t.enabled !== false).length;
    return AI_TOOLS_CATALOG.filter((t) => !disabled.has(t.id)).length + extras + 2; // + Video Studio & Prompt Generator
  }, [customTools]);

  const recentlyUsedTools = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{ toolId: string; toolName: string; category: string }> = [];
    for (const h of history) {
      if (!seen.has(h.toolId)) {
        seen.add(h.toolId);
        items.push({ toolId: h.toolId, toolName: h.toolName, category: h.category });
      }
      if (items.length >= 6) break;
    }
    return items;
  }, [history]);

  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {
      Writing: 0,
      SEO: 0,
      Social: 0,
      Marketing: 0,
      Business: 0,
      Productivity: 0,
      Studio: 0,
    };
    for (const h of history) {
      if (h.category === 'writing') counts.Writing += 1;
      else if (h.category === 'seo') counts.SEO += 1;
      else if (h.category === 'social') counts.Social += 1;
      else if (h.category === 'marketing') counts.Marketing += 1;
      else if (h.category === 'business') counts.Business += 1;
      else if (h.category === 'productivity') counts.Productivity += 1;
      else counts.Studio += 1;
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [history]);

  const popularTools = AI_TOOLS_CATALOG.filter((t) => t.popular).slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-1.5">
            {profile?.displayName ? `Signed in as ${profile.displayName}` : 'Member Workspace'} ·
            Full Access Enabled
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome to Rajshahi AI 3rd Batch Content Writer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">
            Generate, edit, translate, and export unlimited content in English, Bengali, and Arabic
            across writing, SEO, social media, digital marketing, and video script studios.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('tools-library')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Layers className="h-4 w-4" />
            Browse All Tools
          </button>
          <button
            type="button"
            onClick={() => onNavigate('video-studio')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Film className="h-4 w-4" />
            Video Studio
          </button>
        </div>
      </section>

      {/* Dashboard Statistics (No credits/subscription stats) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Total Generated Content</span>
            <PenTool className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {loading ? '—' : history.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Recent AI generation runs
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Total Saved Documents</span>
            <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {loading ? '—' : documents.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Stored in your private library
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Available AI Tools</span>
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {totalToolsCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Across 6 suites + studios
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
            <span>Recent Activities</span>
            <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {loading ? '—' : documents.length + history.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Combined drafts & runs
          </div>
        </div>
      </section>

      {/* Quick Access Tools */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Quick Access Tools
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tools-library')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            View all tools
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {QUICK_ACCESS_ITEMS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.route, item.toolId)}
              className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">{item.category}</div>
              <div className="font-display text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {item.label}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Activity Overview + Quick Start */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Activity Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generations grouped by tool category
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-2">
              Quick Start Suites
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Jump directly into any specialized workspace category.
            </p>
            <div className="space-y-2">
              {(Object.keys(CATEGORY_META) as ToolCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onNavigate(CATEGORY_META[cat].route)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-left hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {CATEGORY_META[cat].label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex gap-3">
            <button
              type="button"
              onClick={() => onNavigate('prompt-generator')}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <TerminalSquare className="h-3.5 w-3.5" />
              Prompt Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Templates
            </button>
          </div>
        </div>
      </section>

      {/* Recent Documents & Recently Used Tools */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Recent Documents
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Manage all
            </button>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                No saved documents yet. Generate content in any tool and click Save Document.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('tool-studio', 'ai-blog-post-generator')}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Create First Document
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {documents.slice(0, 5).map((doc) => (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 dark:text-white truncate">
                      {doc.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {doc.toolName} · {doc.language} ·{' '}
                      <span className="tabular-nums">{doc.wordCount} words</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('history')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
            {recentlyUsedTools.length > 0 ? 'Recently Used Tools' : 'Popular Tools'}
          </h2>
          <div className="space-y-2.5">
            {(recentlyUsedTools.length > 0
              ? recentlyUsedTools.map((t) => ({
                  id: t.toolId,
                  name: t.toolName,
                  meta: t.category,
                }))
              : popularTools.map((t) => ({
                  id: t.id,
                  name: t.name,
                  meta: t.category,
                }))
            ).map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() =>
                  onNavigate(
                    tool.id === 'video-studio'
                      ? 'video-studio'
                      : tool.id === 'prompt-generator'
                        ? 'prompt-generator'
                        : 'tool-studio',
                    tool.id,
                  )
                }
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3 text-left hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    {tool.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    {tool.meta}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
