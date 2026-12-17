import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileText,
  History,
  Loader2,
  PenLine,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORY_META } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  countWords,
  createTemplate,
  deleteHistoryItem,
  deleteSavedDocument,
  fetchUserDocuments,
  fetchUserHistory,
  saveNewDocument,
  updateSavedDocument,
} from '../../services/firebase/firestoreService';
import type { AppLanguage, GenerationHistoryItem, SavedDocument } from '../../types';
import { exportAsDocx, exportAsMarkdown, exportAsPdf, exportAsTxt } from '../../utils/exportDocument';

function formatTimestamp(ts: SavedDocument['updatedAt']): string {
  if (!ts) return 'Just now';
  if (ts instanceof Date) return ts.toLocaleDateString();
  if (typeof ts === 'object' && 'seconds' in ts) {
    return new Date(ts.seconds * 1000).toLocaleDateString();
  }
  return 'Recent';
}

function getSeconds(ts: SavedDocument['updatedAt']): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime() / 1000;
  if (typeof ts === 'object' && 'seconds' in ts) return ts.seconds;
  return 0;
}

export function HistoryDocumentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'documents' | 'history'>('documents');
  const [documents, setDocuments] = useState<SavedDocument[]>([]);
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [activeDoc, setActiveDoc] = useState<SavedDocument | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editLanguage, setEditLanguage] = useState<AppLanguage>('English');
  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [docs, hist] = await Promise.all([
        fetchUserDocuments(user.uid, 50),
        fetchUserHistory(user.uid, 50),
      ]);
      setDocuments(docs);
      setHistory(hist);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load documents.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = documents.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q) ||
        d.toolName.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      sortOrder === 'newest'
        ? getSeconds(b.updatedAt) - getSeconds(a.updatedAt)
        : getSeconds(a.updatedAt) - getSeconds(b.updatedAt),
    );
  }, [documents, search, categoryFilter, sortOrder]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = history.filter((h) => {
      if (categoryFilter !== 'all' && h.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        h.toolName.toLowerCase().includes(q) ||
        h.promptSummary.toLowerCase().includes(q) ||
        h.fullOutput.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      sortOrder === 'newest'
        ? getSeconds(b.createdAt) - getSeconds(a.createdAt)
        : getSeconds(a.createdAt) - getSeconds(b.createdAt),
    );
  }, [history, search, categoryFilter, sortOrder]);

  const openDocument = (docItem: SavedDocument) => {
    setActiveDoc(docItem);
    setEditTitle(docItem.title);
    setEditContent(docItem.content);
    setEditLanguage(docItem.language);
  };

  const handleSaveDocEdits = async () => {
    if (!activeDoc) return;
    setSavingEdit(true);
    try {
      await updateSavedDocument(activeDoc.id, {
        title: editTitle,
        content: editContent,
        tone: activeDoc.tone,
        language: editLanguage,
      });
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === activeDoc.id
            ? {
                ...d,
                title: editTitle,
                content: editContent,
                language: editLanguage,
                wordCount: countWords(editContent),
                charCount: editContent.length,
              }
            : d,
        ),
      );
      setActiveDoc((prev) =>
        prev ? { ...prev, title: editTitle, content: editContent, language: editLanguage } : null,
      );
      showToast('Document updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update document.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    try {
      await deleteSavedDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      if (activeDoc?.id === docId) setActiveDoc(null);
      showToast('Document deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete document.', 'error');
    }
  };

  const handleSaveDocAsTemplate = async (docItem: SavedDocument) => {
    if (!user || !user.emailVerified) return;
    try {
      await createTemplate({
        userId: user.uid,
        isPublic: false,
        title: docItem.title,
        description: `Saved from ${docItem.toolName}`,
        category: CATEGORY_META[docItem.category as keyof typeof CATEGORY_META]?.label || 'Blog Writing',
        toolId: docItem.toolId,
        promptTemplate: docItem.content.slice(0, 1500),
        defaultTone: docItem.tone,
        defaultLanguage: docItem.language,
      });
      showToast('Saved as reusable personal template.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save template.', 'error');
    }
  };

  const handlePromoteHistoryToDoc = async (item: GenerationHistoryItem) => {
    if (!user || !user.emailVerified) return;
    try {
      const id = await saveNewDocument({
        userId: user.uid,
        title: `${item.toolName}: ${item.promptSummary.slice(0, 50)}`,
        content: item.fullOutput,
        toolId: item.toolId,
        toolName: item.toolName,
        category: item.category,
        language: item.language,
        tone: 'Professional',
      });
      showToast('Saved history item to Documents.', 'success');
      await loadData();
      const found = documents.find((d) => d.id === id);
      if (found) openDocument(found);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save document.', 'error');
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Copied to clipboard.', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            History & Documents
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Open, rename, edit, export, or manage all your saved documents and AI generation runs.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setTab('documents')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'documents'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Saved Documents ({documents.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'history'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Generation History ({history.length})
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, tool, or content..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
          >
            <option value="all">All Categories</option>
            <option value="writing">AI Writing</option>
            <option value="seo">SEO Tools</option>
            <option value="social">Social Media</option>
            <option value="marketing">Digital Marketing</option>
            <option value="business">Business</option>
            <option value="productivity">Productivity</option>
            <option value="video">Video Studio</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Inline Document Editor Drawer / Card */}
      {activeDoc && (
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="font-display text-lg font-bold bg-transparent border-b border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:outline-none flex-1 min-w-[200px]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={editLanguage}
                onChange={(e) => setEditLanguage(e.target.value as AppLanguage)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
              >
                <option value="English">English</option>
                <option value="Bengali">Bengali</option>
                <option value="Arabic">Arabic</option>
              </select>
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveDocEdits}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
              >
                {savingEdit ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => handleCopy(activeDoc.id, editContent)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
              <button
                type="button"
                onClick={() => exportAsTxt(editTitle, editContent)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                .TXT
              </button>
              <button
                type="button"
                onClick={() => exportAsMarkdown(editTitle, editContent)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                .MD
              </button>
              <button
                type="button"
                onClick={() => exportAsPdf(editTitle, editContent)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                .PDF
              </button>
              <button
                type="button"
                onClick={() => void exportAsDocx(editTitle, editContent)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                .DOCX
              </button>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="Close editor"
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <textarea
            dir={editLanguage === 'Arabic' ? 'rtl' : 'ltr'}
            rows={12}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
          />

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tool: {activeDoc.toolName}</span>
            <span className="font-mono tabular-nums">
              {countWords(editContent)} words · {editContent.length} chars
            </span>
          </div>
        </div>
      )}

      {/* List View */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-20 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : tab === 'documents' ? (
        filteredDocs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-500">
            No saved documents match your current filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocs.map((docItem) => (
              <div
                key={docItem.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {docItem.toolName} · {docItem.language} · {formatTimestamp(docItem.updatedAt)} ·{' '}
                    <span className="tabular-nums">{docItem.wordCount} words</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1.5">
                    {docItem.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3">
                    {docItem.content}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openDocument(docItem)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    Open & Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(docItem.id, docItem.content)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    {copiedId === docItem.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportAsDocx(docItem.title, docItem.content)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAsPdf(docItem.title, docItem.content)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveDocAsTemplate(docItem)}
                    title="Save as Template"
                    className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDoc(docItem.id)}
                    title="Delete Document"
                    className="ml-auto rounded-lg p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredHistory.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-500">
          No generation history matches your filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHistory.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {item.toolName} · {item.language} · {item.model} · {formatTimestamp(item.createdAt)} ·{' '}
                  <span className="tabular-nums">{item.wordCount} words</span>
                </div>
                <div className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate mb-1">
                  {item.promptSummary}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {item.outputPreview}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.fullOutput)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => handlePromoteHistoryToDoc(item)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Save as Doc
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteHistoryItem(item.id);
                    setHistory((prev) => prev.filter((h) => h.id !== item.id));
                  }}
                  aria-label="Delete history entry"
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
