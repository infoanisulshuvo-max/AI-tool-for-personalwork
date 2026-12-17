import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AI_TOOLS_CATALOG, CATEGORY_META } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import type { AIToolDefinition, AppRoute, ToolCategory } from '../../types';

interface ToolsLibraryPageProps {
  initialCategory?: ToolCategory | 'all';
  onNavigate: (route: AppRoute, toolId?: string) => void;
}

export function ToolsLibraryPage({
  initialCategory = 'all',
  onNavigate,
}: ToolsLibraryPageProps) {
  const { customTools } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>(initialCategory);
  const [search, setSearch] = useState('');

  // Reset filter when parent switches category tab via sidebar
  const activeCategory = initialCategory !== 'all' ? initialCategory : selectedCategory;

  const allMergedTools = useMemo(() => {
    const overrideMap = new Map<string, AIToolDefinition>();
    for (const ct of customTools) {
      overrideMap.set(ct.id, ct);
    }
    const baseMerged = AI_TOOLS_CATALOG.map((t) => overrideMap.get(t.id) || t);
    const customOnly = customTools.filter((ct) => ct.isCustom);
    return [...baseMerged, ...customOnly].filter((t) => t.enabled !== false);
  }, [customTools]);

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allMergedTools.filter((t) => {
      if (activeCategory !== 'all' && t.category !== activeCategory) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [allMergedTools, activeCategory, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {activeCategory === 'all'
              ? 'AI Tools Library'
              : CATEGORY_META[activeCategory].label}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {activeCategory === 'all'
              ? `Search and launch any of ${allMergedTools.length} specialized AI tools.`
              : CATEGORY_META[activeCategory].summary}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tools..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {initialCategory === 'all' && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 p-1.5 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            All ({allMergedTools.length})
          </button>
          {(Object.keys(CATEGORY_META) as ToolCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>
      )}

      {activeCategory === 'seo' && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs sm:text-sm text-blue-900 dark:text-blue-200">
          SEO Transparency: These tools provide AI-assisted keyword ideas, structural briefs, and
          schema markup. Live search volume, keyword difficulty, and backlink metrics require a
          dedicated live SEO data provider.
        </div>
      )}

      {filteredTools.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
            No tools matched &ldquo;{search}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onNavigate('tool-studio', tool.id)}
              className="group text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 capitalize">
                  {CATEGORY_META[tool.category]?.label || tool.category}
                </div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mb-1.5">
                  {tool.name}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tool.shortDescription}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-indigo-600 dark:text-indigo-400">
                <span>Open Tool</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
