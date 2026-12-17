import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Eye,
  Languages,
  Loader2,
  Maximize2,
  Minimize2,
  PenLine,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import { CATEGORY_META, TONE_OPTIONS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  countWords,
  createTemplate,
  logClientError,
  recordGenerationHistory,
  saveNewDocument,
} from '../../services/firebase/firestoreService';
import { generateWithGemini, transformWithGemini } from '../../services/gemini/clientApi';
import type { AIToolDefinition, AppLanguage, AppRoute, ContentLength } from '../../types';
import {
  exportAsDocx,
  exportAsMarkdown,
  exportAsPdf,
  exportAsTxt,
} from '../../utils/exportDocument';

interface UniversalToolStudioProps {
  tool: AIToolDefinition;
  initialTemplatePrompt?: string;
  onBack: (route: AppRoute) => void;
}

export function UniversalToolStudio({
  tool,
  initialTemplatePrompt,
  onBack,
}: UniversalToolStudioProps) {
  const { user, preferences, platformSettings } = useAuth();
  const { showToast } = useToast();

  const [topic, setTopic] = useState(initialTemplatePrompt || '');
  const [keywords, setKeywords] = useState('');
  const [description, setDescription] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [language, setLanguage] = useState<AppLanguage>(
    preferences?.preferredLanguage || 'English',
  );
  const [tone, setTone] = useState<string>(preferences?.defaultTone || 'Professional');
  const [length, setLength] = useState<ContentLength>(preferences?.defaultLength || 'Medium');
  const [variations, setVariations] = useState<number>(1);
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [extraFields, setExtraFields] = useState<Record<string, string>>({});

  const [outputTitle, setOutputTitle] = useState(`${tool.name} Draft`);
  const [outputText, setOutputText] = useState('');
  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit');
  const [generating, setGenerating] = useState(false);
  const [transforming, setTransforming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [translateTarget, setTranslateTarget] = useState<AppLanguage>('Bengali');

  useEffect(() => {
    setOutputTitle(`${tool.name} Draft`);
    setErrorBanner('');
    setExtraFields({});
    if (initialTemplatePrompt) {
      setTopic(initialTemplatePrompt);
    }
  }, [tool.id, tool.name, initialTemplatePrompt]);

  const activeModel = platformSettings?.defaultModel || 'gemini-4-hydrogen';
  const wordCount = countWords(outputText);
  const charCount = outputText.length;

  const runGeneration = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim()) {
      setErrorBanner('Please enter a topic or source content before generating.');
      return;
    }

    setErrorBanner('');
    setGenerating(true);
    try {
      const result = await generateWithGemini({
        toolId: tool.id,
        toolName: tool.name,
        category: tool.category,
        systemPrompt: tool.systemPrompt,
        topic: topic.trim(),
        keywords: keywords.trim() || undefined,
        description: description.trim() || undefined,
        targetAudience: targetAudience.trim() || undefined,
        language,
        tone,
        length,
        variations,
        additionalInstructions: additionalInstructions.trim() || undefined,
        extraFields,
        model: activeModel,
      });

      setOutputText(result.text);
      setOutputTitle(topic.trim().slice(0, 80) || `${tool.name} Output`);
      showToast('Content generated with Gemini AI.', 'success');

      if (user && user.emailVerified) {
        recordGenerationHistory({
          userId: user.uid,
          toolId: tool.id,
          toolName: tool.name,
          category: tool.category,
          promptSummary: topic.trim(),
          fullOutput: result.text,
          language,
          model: result.model,
        }).catch(() => {
          // Non-blocking history save
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed.';
      setErrorBanner(msg);
      showToast(msg, 'error');
      if (user) {
        void logClientError(user.uid, tool.id, msg, 'error');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleTransform = async (
    action: 'rewrite' | 'improve' | 'expand' | 'shorten' | 'translate',
  ) => {
    if (!outputText.trim()) {
      showToast('Generate or type content in the editor first.', 'error');
      return;
    }
    setTransforming(true);
    setErrorBanner('');
    try {
      const result = await transformWithGemini({
        action,
        content: outputText,
        language,
        tone,
        targetLanguage: action === 'translate' ? translateTarget : undefined,
        model: activeModel,
      });
      setOutputText(result.text);
      if (action === 'translate') {
        setLanguage(translateTarget);
      }
      showToast(`Content ${action === 'translate' ? `translated to ${translateTarget}` : `${action} completed`}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update content.';
      setErrorBanner(msg);
      showToast(msg, 'error');
    } finally {
      setTransforming(false);
    }
  };

  const handleCopy = async () => {
    if (!outputText.trim()) return;
    await navigator.clipboard.writeText(outputText);
    setCopied(true);
    showToast('Copied to clipboard.', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveDocument = async () => {
    if (!user) return;
    if (!user.emailVerified) {
      showToast('Please verify your email or sign in with Google to save documents.', 'error');
      return;
    }
    if (!outputText.trim()) {
      showToast('There is no content to save yet.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveNewDocument({
        userId: user.uid,
        title: outputTitle.trim() || `${tool.name} Draft`,
        content: outputText,
        toolId: tool.id,
        toolName: tool.name,
        category: tool.category,
        language,
        tone,
      });
      showToast('Document saved to History & Documents.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save document.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!user) return;
    if (!user.emailVerified) {
      showToast('Please verify your email or sign in with Google to save templates.', 'error');
      return;
    }
    if (!topic.trim() && !outputText.trim()) {
      showToast('Enter a prompt topic or draft before saving a template.', 'error');
      return;
    }
    try {
      await createTemplate({
        userId: user.uid,
        isPublic: false,
        title: `${tool.name}: ${(topic || outputTitle).slice(0, 60)}`,
        description: tool.shortDescription,
        category: CATEGORY_META[tool.category]?.label || tool.category,
        toolId: tool.id,
        promptTemplate: topic.trim() || outputText.slice(0, 500),
        defaultTone: tone,
        defaultLanguage: language,
      });
      showToast('Saved to your Personal Templates library.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save template.', 'error');
    }
  };

  const handleExport = async (format: 'txt' | 'md' | 'pdf' | 'docx') => {
    setDownloadMenuOpen(false);
    if (!outputText.trim()) {
      showToast('Nothing to download yet.', 'error');
      return;
    }
    const title = outputTitle.trim() || tool.name;
    if (format === 'txt') exportAsTxt(title, outputText);
    else if (format === 'md') exportAsMarkdown(title, outputText);
    else if (format === 'pdf') exportAsPdf(title, outputText);
    else await exportAsDocx(title, outputText);
    showToast(`Downloaded as ${format.toUpperCase()}.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onBack(CATEGORY_META[tool.category]?.route || 'tools-library')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 mb-2 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {CATEGORY_META[tool.category]?.label || 'Tools Library'}
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {tool.name}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            {tool.shortDescription}
          </p>
        </div>
      </div>

      {tool.category === 'seo' && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs text-blue-900 dark:text-blue-200">
          AI-Generated SEO Suggestions: Recommendations below are synthesized by Gemini AI for
          content planning. Always verify live search volume, keyword difficulty, and rankings with
          dedicated search telemetry tools.
        </div>
      )}

      {errorBanner && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {errorBanner}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Input Form */}
        <form
          onSubmit={runGeneration}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              {tool.topicLabel} <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={tool.topicPlaceholder}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {tool.extraFields?.map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                {field.label}
              </label>
              {field.type === 'select' && field.options ? (
                <select
                  value={extraFields[field.key] || field.options[0]}
                  onChange={(e) =>
                    setExtraFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={extraFields[field.key] || ''}
                  onChange={(e) =>
                    setExtraFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              )}
            </div>
          ))}

          <div>
            <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
              Description or Key Details
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add product details, angle, or key points to include..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tool.showKeywords && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Keywords
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g., AI writing, SEO"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}

            {tool.showAudience && (
              <div className={tool.showKeywords ? '' : 'sm:col-span-2'}>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Target Audience
                </label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g., Freelancers, founders"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali (বাংলা)</option>
                <option value="Arabic">Arabic (العربية)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Tone of Voice
              </label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Content Length
              </label>
              <select
                value={length}
                onChange={(e) => setLength(e.target.value as ContentLength)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="Short">Short</option>
                <option value="Medium">Medium</option>
                <option value="Long">Long</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Variations
              </label>
              <select
                value={variations}
                onChange={(e) => setVariations(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Variation' : 'Variations'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Additional Instructions
            </label>
            <input
              type="text"
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="Formatting preferences, constraints, or examples..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={generating || transforming}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating with Gemini AI...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Content
              </>
            )}
          </button>
        </form>

        {/* Right Pane: Output Editor */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
          {/* Top Document Title & Controls */}
          <div className="border-b border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={outputTitle}
              onChange={(e) => setOutputTitle(e.target.value)}
              aria-label="Document title"
              className="font-display font-semibold text-base text-slate-900 dark:text-white bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none flex-1 min-w-[180px]"
            />

            <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setEditorMode('edit')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  editorMode === 'edit'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setEditorMode('preview')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  editorMode === 'preview'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </button>
            </div>
          </div>

          {/* Primary Action Bar */}
          <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={generating || !topic.trim()}
              onClick={() => runGeneration()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
            <button
              type="button"
              disabled={!outputText.trim()}
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              Copy
            </button>
            <button
              type="button"
              disabled={saving || !outputText.trim()}
              onClick={handleSaveDocument}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={handleSaveAsTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save Template
            </button>

            <div className="relative">
              <button
                type="button"
                disabled={!outputText.trim()}
                onClick={() => setDownloadMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
              {downloadMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-40 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg py-1 z-20">
                  {(['txt', 'md', 'pdf', 'docx'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleExport(fmt)}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer uppercase"
                    >
                      Export as .{fmt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!outputText}
              onClick={() => setOutputText('')}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>

          {/* AI Post-Processing Quick Actions */}
          <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-2 bg-slate-50/70 dark:bg-slate-950/50 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={transforming || !outputText.trim()}
              onClick={() => handleTransform('improve')}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer disabled:opacity-50"
            >
              Improve
            </button>
            <button
              type="button"
              disabled={transforming || !outputText.trim()}
              onClick={() => handleTransform('rewrite')}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer disabled:opacity-50"
            >
              Rewrite
            </button>
            <button
              type="button"
              disabled={transforming || !outputText.trim()}
              onClick={() => handleTransform('expand')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer disabled:opacity-50"
            >
              <Maximize2 className="h-3 w-3" />
              Expand
            </button>
            <button
              type="button"
              disabled={transforming || !outputText.trim()}
              onClick={() => handleTransform('shorten')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer disabled:opacity-50"
            >
              <Minimize2 className="h-3 w-3" />
              Shorten
            </button>

            <div className="flex items-center gap-1.5 ml-auto">
              <select
                value={translateTarget}
                onChange={(e) => setTranslateTarget(e.target.value as AppLanguage)}
                aria-label="Target translation language"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali</option>
                <option value="Arabic">Arabic</option>
              </select>
              <button
                type="button"
                disabled={transforming || !outputText.trim()}
                onClick={() => handleTransform('translate')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
              >
                <Languages className="h-3.5 w-3.5" />
                Translate
              </button>
            </div>
          </div>

          {/* Editor / Markdown Preview Surface */}
          <div className="p-4 flex-1 min-h-[420px] flex flex-col">
            {generating || transforming ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mb-3" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {generating ? 'Crafting your content with Gemini AI...' : 'Refining your draft...'}
                </p>
              </div>
            ) : editorMode === 'edit' ? (
              <textarea
                dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                value={outputText}
                onChange={(e) => setOutputText(e.target.value)}
                placeholder="Your generated AI content will appear here. You can edit any line directly, format Markdown, or run quick actions above."
                className="w-full flex-1 min-h-[380px] resize-y bg-transparent text-sm leading-relaxed text-slate-800 dark:text-slate-100 focus:outline-none"
              />
            ) : (
              <div
                dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                className="prose prose-sm dark:prose-invert max-w-none flex-1 overflow-auto text-sm leading-relaxed space-y-3"
              >
                {outputText.trim() ? (
                  <ReactMarkdown>{outputText}</ReactMarkdown>
                ) : (
                  <p className="text-slate-400">Nothing to preview yet.</p>
                )}
              </div>
            )}
          </div>

          {/* Footer Word & Character Stats */}
          <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {language} · {tone}
            </span>
            <span className="font-mono tabular-nums">
              {wordCount} words · {charCount} chars
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
