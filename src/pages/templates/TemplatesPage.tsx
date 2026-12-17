import { ArrowRight, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AI_TOOLS_CATALOG } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createTemplate,
  deleteTemplate,
  fetchTemplates,
  updateTemplate,
} from '../../services/firebase/firestoreService';
import type { AppLanguage, ContentTemplate } from '../../types';

interface TemplatesPageProps {
  onUseTemplate: (toolId: string, promptTemplate: string) => void;
}

const TEMPLATE_CATEGORIES = [
  'All',
  'Blog Writing',
  'SEO',
  'Marketing',
  'Social Media',
  'Business',
  'Email',
  'Video',
  'Education',
];

const BUILT_IN_TEMPLATES: ContentTemplate[] = [
  {
    id: 'builtin-blog-howto',
    userId: 'system',
    isPublic: true,
    title: 'Step-by-Step Practical Guide',
    description: 'Create an actionable how-to blog post with clear prerequisites and examples.',
    category: 'Blog Writing',
    toolId: 'ai-blog-post-generator',
    promptTemplate: 'How to [Goal] for [Target Audience]: Step-by-step guide with practical tips and common mistakes to avoid',
    defaultTone: 'Professional',
    defaultLanguage: 'English',
  },
  {
    id: 'builtin-seo-pillar',
    userId: 'system',
    isPublic: true,
    title: 'Pillar Page SEO Content Brief',
    description: 'Structure a comprehensive pillar guide with semantic H2/H3 clusters and FAQs.',
    category: 'SEO',
    toolId: 'seo-content-brief-generator',
    promptTemplate: 'Complete pillar guide covering [Core Topic], semantic subtopics, user questions, and internal linking structure',
    defaultTone: 'Authoritative',
    defaultLanguage: 'English',
  },
  {
    id: 'builtin-fb-launch',
    userId: 'system',
    isPublic: true,
    title: 'Product Launch Meta Ad Sequence',
    description: 'Generate 3 hook variations, primary copy, and CTA for a new product launch.',
    category: 'Marketing',
    toolId: 'facebook-ads-copy-generator',
    promptTemplate: 'Launch campaign for [Product Name] helping [Audience] solve [Pain Point] without [Common Friction]',
    defaultTone: 'Persuasive',
    defaultLanguage: 'English',
  },
  {
    id: 'builtin-ig-carousel',
    userId: 'system',
    isPublic: true,
    title: '7-Slide Educational Carousel',
    description: 'Turn one high-value insight into a save-worthy Instagram carousel.',
    category: 'Social Media',
    toolId: 'instagram-carousel-content',
    promptTemplate: '7 actionable tips on [Topic] structured as swipeable Instagram carousel slides with a strong Slide 1 hook',
    defaultTone: 'Conversational',
    defaultLanguage: 'English',
  },
  {
    id: 'builtin-b2b-proposal',
    userId: 'system',
    isPublic: true,
    title: 'Client Service Retainer Proposal',
    description: 'Structured scope, deliverables, timeline, and value framing for freelance clients.',
    category: 'Business',
    toolId: 'business-proposal-generator',
    promptTemplate: 'Monthly [Service Type] proposal for [Client Industry] covering objectives, deliverables, milestones, and reporting',
    defaultTone: 'Professional',
    defaultLanguage: 'English',
  },
  {
    id: 'builtin-cold-outreach',
    userId: 'system',
    isPublic: true,
    title: 'Warm Partnership & Client Email',
    description: 'Concise, polite email introducing your solution and requesting a short call.',
    category: 'Email',
    toolId: 'professional-email-writer',
    promptTemplate: 'Introduce [Your Service] to [Prospect Role] referencing [Specific Observation] and proposing a 15-minute chat',
    defaultTone: 'Friendly',
    defaultLanguage: 'English',
  },
  {
    id: 'builtin-bn-story',
    userId: 'system',
    isPublic: true,
    title: 'Bangla Explainer Script Outline',
    description: 'Educational short-form script tailored for Bengali-speaking creators.',
    category: 'Video',
    toolId: 'youtube-shorts-script-generator',
    promptTemplate: '[Topic] সম্পর্কে ৫০ সেকেন্ডের একটি সহজ ও আকর্ষণীয় বাংলা এডুকেশনাল ভিডিও স্ক্রিপ্ট',
    defaultTone: 'Friendly',
    defaultLanguage: 'Bengali',
  },
  {
    id: 'builtin-study-quiz',
    userId: 'system',
    isPublic: true,
    title: 'Workshop Assessment & Quiz',
    description: 'Generate 8 comprehension questions with explanations for students and trainees.',
    category: 'Education',
    toolId: 'quiz-generator',
    promptTemplate: '8 multiple-choice and short-answer practice questions on [Subject] for [Batch/Grade Level] with an answer key',
    defaultTone: 'Academic',
    defaultLanguage: 'English',
  },
];

export function TemplatesPage({ onUseTemplate }: TemplatesPageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [cloudTemplates, setCloudTemplates] = useState<ContentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tplCategory, setTplCategory] = useState('Blog Writing');
  const [toolId, setToolId] = useState(AI_TOOLS_CATALOG[0].id);
  const [promptTemplate, setPromptTemplate] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState<AppLanguage>('English');
  const [saving, setSaving] = useState(false);

  const loadTemplates = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const items = await fetchTemplates(user.uid);
      setCloudTemplates(items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTemplates();
  }, [user]);

  const allTemplates = useMemo(
    () => [...cloudTemplates, ...BUILT_IN_TEMPLATES],
    [cloudTemplates],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTemplates.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.promptTemplate.toLowerCase().includes(q)
      );
    });
  }, [allTemplates, category, search]);

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setTplCategory('Blog Writing');
    setToolId(AI_TOOLS_CATALOG[0].id);
    setPromptTemplate('');
    setDefaultLanguage('English');
    setModalOpen(true);
  };

  const openEditModal = (tpl: ContentTemplate) => {
    setEditingId(tpl.id);
    setTitle(tpl.title);
    setDescription(tpl.description);
    setTplCategory(tpl.category);
    setToolId(tpl.toolId);
    setPromptTemplate(tpl.promptTemplate);
    setDefaultLanguage(tpl.defaultLanguage);
    setModalOpen(true);
  };

  const handleSaveTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      showToast('Please verify your email or sign in with Google to save templates.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await updateTemplate(editingId, {
          title,
          description,
          category: tplCategory,
          toolId,
          promptTemplate,
          defaultTone: 'Professional',
          defaultLanguage,
        });
        showToast('Template updated.', 'success');
      } else {
        await createTemplate({
          userId: user.uid,
          isPublic: false,
          title,
          description,
          category: tplCategory,
          toolId,
          promptTemplate,
          defaultTone: 'Professional',
          defaultLanguage,
        });
        showToast('Personal template created.', 'success');
      }
      setModalOpen(false);
      await loadTemplates();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save template.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTemplate(id);
      setCloudTemplates((prev) => prev.filter((t) => t.id !== id));
      showToast('Template deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete template.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Template Library
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Launch ready-made blueprints or create personal templates for your recurring workflows.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer self-start"
        >
          <Plus className="h-4 w-4" />
          New Personal Template
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 p-1.5 border border-slate-200 dark:border-slate-800">
          {TEMPLATE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
      </div>

      {modalOpen && (
        <form
          onSubmit={handleSaveTemplate}
          className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold">
            {editingId ? 'Edit Personal Template' : 'Create Personal Template'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Template Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={tplCategory}
                onChange={(e) => setTplCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {TEMPLATE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Linked AI Tool</label>
              <select
                value={toolId}
                onChange={(e) => setToolId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {AI_TOOLS_CATALOG.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Default Language</label>
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as AppLanguage)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali</option>
                <option value="Arabic">Arabic</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Prompt Template</label>
            <textarea
              required
              rows={3}
              value={promptTemplate}
              onChange={(e) => setPromptTemplate(e.target.value)}
              placeholder="Write reusable prompt with [PLACEHOLDERS]..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Template'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-200/60 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tpl) => {
            const isPersonal = !tpl.isPublic && tpl.userId === user?.uid;
            return (
              <div
                key={tpl.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    {tpl.category} · {tpl.defaultLanguage} · {isPersonal ? 'Personal' : 'Starter'}
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1.5">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                    {tpl.description}
                  </p>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5 text-xs font-mono text-slate-600 dark:text-slate-400 line-clamp-2">
                    {tpl.promptTemplate}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl.toolId, tpl.promptTemplate)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Use Template
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  {isPersonal && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(tpl)}
                        aria-label="Edit template"
                        className="text-slate-400 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(tpl.id)}
                        aria-label="Delete template"
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
