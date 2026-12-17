import { Check, Copy, Loader2, Save, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { TONE_OPTIONS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  deletePromptItem,
  fetchPromptLibrary,
  savePromptToLibrary,
} from '../../services/firebase/firestoreService';
import { generatePromptWithGemini } from '../../services/gemini/clientApi';
import type { AppLanguage, PromptLibraryItem } from '../../types';

const PROMPT_CATEGORIES = [
  'SEO',
  'Digital Marketing',
  'Facebook Marketing',
  'Social Media',
  'Content Writing',
  'YouTube Automation',
  'AI Image Generation',
  'AI Video Generation',
  'Business',
  'Education',
  'Productivity',
  'Graphic Design',
];

const AI_PLATFORMS = [
  'ChatGPT (GPT)',
  'Google Gemini',
  'Anthropic Claude',
  'Midjourney',
  'Veo / AI Video',
  'Perplexity AI',
  'General AI Assistant',
];

export function PromptGeneratorPage() {
  const { user, preferences, platformSettings } = useAuth();
  const { showToast } = useToast();

  const [category, setCategory] = useState(PROMPT_CATEGORIES[0]);
  const [platform, setPlatform] = useState(AI_PLATFORMS[1]);
  const [topic, setTopic] = useState('');
  const [desiredOutput, setDesiredOutput] = useState('');
  const [language, setLanguage] = useState<AppLanguage>(
    preferences?.preferredLanguage || 'English',
  );
  const [tone, setTone] = useState(preferences?.defaultTone || 'Professional');
  const [instructions, setInstructions] = useState('');

  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<PromptLibraryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const activeModel = platformSettings?.defaultModel || 'gemini-4-hydrogen';

  const loadPrompts = async () => {
    if (!user) return;
    setLoadingHistory(true);
    try {
      const items = await fetchPromptLibrary(user.uid);
      setHistory(items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    void loadPrompts();
  }, [user]);

  const handleGenerate = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim()) {
      showToast('Please enter a prompt topic.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await generatePromptWithGemini({
        mode: 'generate',
        category,
        platform,
        topic: topic.trim(),
        desiredOutput: desiredOutput.trim(),
        language,
        tone,
        instructions: instructions.trim() || undefined,
        model: activeModel,
      });
      setGeneratedPrompt(res.text);
      showToast(`Optimized prompt created for ${platform}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Prompt generation failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleImprove = async () => {
    if (!generatedPrompt.trim()) {
      showToast('Generate or paste a prompt in the editor first.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await generatePromptWithGemini({
        mode: 'improve',
        category,
        platform,
        topic: topic.trim() || 'Prompt Improvement',
        desiredOutput: desiredOutput.trim(),
        language,
        tone,
        instructions: instructions.trim() || undefined,
        existingPrompt: generatedPrompt,
        model: activeModel,
      });
      setGeneratedPrompt(res.text);
      showToast('Prompt refined and strengthened.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not improve prompt.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    if (!user.emailVerified) {
      showToast('Please verify your email or sign in with Google to save prompts.', 'error');
      return;
    }
    if (!generatedPrompt.trim()) return;
    setSaving(true);
    try {
      await savePromptToLibrary({
        userId: user.uid,
        title: topic.trim() || `${category} Prompt`,
        category,
        platform,
        topic: topic.trim() || category,
        promptText: generatedPrompt,
        language,
        tone,
      });
      showToast('Saved to Prompt Library.', 'success');
      await loadPrompts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save prompt.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePromptItem(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      showToast('Prompt removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete prompt.', 'error');
    }
  };

  const handleCopy = async () => {
    if (!generatedPrompt.trim()) return;
    await navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    showToast('Prompt copied to clipboard.', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          AI Prompt Generator & Library
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Engineer structured prompts tailored for ChatGPT, Gemini, Claude, image tools, and AI
          video platforms.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {PROMPT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Target AI Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {AI_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">
              Prompt Topic <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., High-converting Facebook ad campaign for local organic honey"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Desired Output Format</label>
            <input
              type="text"
              value={desiredOutput}
              onChange={(e) => setDesiredOutput(e.target.value)}
              placeholder="e.g., Table with 5 hooks, primary copy, and CTA variants"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali (বাংলা)</option>
                <option value="Arabic">Arabic (العربية)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Tone</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Detailed Instructions</label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Constraints, audience context, role framing, or negative rules..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate Prompt
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-display font-semibold text-sm">
              Engineered Prompt Workspace
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy || !generatedPrompt.trim()}
                onClick={handleImprove}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Improve Prompt
              </button>
              <button
                type="button"
                disabled={!generatedPrompt.trim()}
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                Copy Prompt
              </button>
              <button
                type="button"
                disabled={saving || !generatedPrompt.trim()}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Prompt'}
              </button>
            </div>
          </div>

          <div className="p-5 min-h-[360px] flex flex-col">
            <textarea
              dir={language === 'Arabic' ? 'rtl' : 'ltr'}
              value={generatedPrompt}
              onChange={(e) => setGeneratedPrompt(e.target.value)}
              placeholder="Generate a prompt on the left or paste an existing prompt here to improve and save it."
              className="w-full flex-1 min-h-[320px] resize-y bg-transparent font-mono text-xs sm:text-sm leading-relaxed focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Saved Prompt History */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
          Saved Prompt History
        </h2>
        {loadingHistory ? (
          <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        ) : history.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No saved prompts yet. Click &ldquo;Save Prompt&rdquo; after generating to keep reusable
            prompts here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {item.category} · {item.platform} · {item.language}
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 font-mono">
                    {item.promptText}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedPrompt(item.promptText);
                      setTopic(item.topic);
                      setCategory(item.category);
                      setPlatform(item.platform);
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Load into Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete prompt"
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
