import { Check, Copy, Download, Film, Loader2, Save, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { TONE_OPTIONS } from '../../config/toolsCatalog';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { recordGenerationHistory, saveNewDocument } from '../../services/firebase/firestoreService';
import { generateVideoScriptWithGemini } from '../../services/gemini/clientApi';
import type { AppLanguage, VideoScriptResult } from '../../types';
import { exportAsDocx, exportAsMarkdown, exportAsPdf, exportAsTxt } from '../../utils/exportDocument';

const VIDEO_TOOLS = [
  'YouTube Long-Form Script',
  'YouTube Shorts Script',
  'TikTok Script',
  'Facebook Reels Script',
  'UGC Commercial Script',
  'Product Advertisement Script',
  'Educational Video Script',
  'Storytelling Script',
  'Scene-by-Scene Prompt Generator',
  'Voiceover Script Generator',
];

function formatScriptAsMarkdown(script: VideoScriptResult): string {
  const lines: string[] = [
    `# ${script.title}`,
    '',
    `## Opening Hook`,
    script.hook,
    '',
    `## Production Summary`,
    script.summary,
    '',
    `## Full Voiceover Script`,
    script.fullVoiceoverScript,
    '',
    `## Scene-by-Scene Breakdown`,
  ];
  for (const s of script.scenes) {
    lines.push(
      `### Scene ${s.sceneNumber} (${s.duration})`,
      `- **Visual:** ${s.visualDescription}`,
      `- **Camera Direction:** ${s.cameraDirection}`,
      `- **Character:** ${s.characterDescription}`,
      `- **Dialogue:** ${s.dialogue}`,
      `- **Voiceover:** ${s.voiceover}`,
      `- **Sound Effects:** ${s.soundEffects}`,
      `- **Background Music:** ${s.backgroundMusic}`,
      `- **AI Video Prompt:** \`${s.aiVideoPrompt}\``,
      '',
    );
  }
  lines.push(`## Call to Action`, script.cta);
  return lines.join('\n');
}

export function VideoStudioPage() {
  const { user, preferences, platformSettings } = useAuth();
  const { showToast } = useToast();

  const [toolType, setToolType] = useState(VIDEO_TOOLS[0]);
  const [topic, setTopic] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [platform, setPlatform] = useState('YouTube');
  const [duration, setDuration] = useState('60 seconds');
  const [language, setLanguage] = useState<AppLanguage>(
    preferences?.preferredLanguage || 'English',
  );
  const [style, setStyle] = useState('Cinematic Educational');
  const [tone, setTone] = useState(preferences?.defaultTone || 'Engaging');
  const [objective, setObjective] = useState('Educate and drive subscriptions');
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [script, setScript] = useState<VideoScriptResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [backdropError, setBackdropError] = useState(false);

  const activeModel = platformSettings?.defaultModel || 'gemini-4-hydrogen';

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      showToast('Please enter a video topic.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await generateVideoScriptWithGemini({
        toolType,
        topic: topic.trim(),
        targetAudience: targetAudience.trim() || 'General digital audience',
        platform,
        duration,
        language,
        style,
        tone,
        objective,
        additionalNotes: additionalNotes.trim() || undefined,
        model: activeModel,
      });
      setScript(res.script);
      showToast('Scene-by-scene video script generated.', 'success');

      if (user && user.emailVerified) {
        recordGenerationHistory({
          userId: user.uid,
          toolId: 'video-studio',
          toolName: toolType,
          category: 'video',
          promptSummary: topic.trim(),
          fullOutput: formatScriptAsMarkdown(res.script),
          language,
          model: res.model,
        }).catch(() => {});
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Script generation failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to clipboard.', 'success');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSave = async () => {
    if (!user || !script) return;
    if (!user.emailVerified) {
      showToast('Verify your email or sign in with Google to save scripts.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveNewDocument({
        userId: user.uid,
        title: script.title || `${toolType} Script`,
        content: formatScriptAsMarkdown(script),
        toolId: 'video-studio',
        toolName: toolType,
        category: 'video',
        language,
        tone,
      });
      showToast('Video script saved to History & Documents.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save script.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
        {!backdropError && (
          <img
            src="/src/assets/images/video_studio_backdrop_1797487977602.jpg"
            alt="Video production studio setup"
            referrerPolicy="no-referrer"
            onError={() => setBackdropError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="relative bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/50 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-indigo-300 text-xs font-medium mb-2">
            <Film className="h-4 w-4" />
            AI Video Script & Scene Direction Studio
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">Video Studio</h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Produce structured scene-by-scene scripts, camera directions, voiceover copy, audio
            cues, and AI video prompts ready for external rendering engines. (Generates scripts and
            production prompts rather than rendered video files.)
          </p>
        </div>
      </div>

      {/* Tool Selector Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2">
        {VIDEO_TOOLS.map((vt) => (
          <button
            key={vt}
            type="button"
            onClick={() => setToolType(vt)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              toolType === vt
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {vt}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium mb-1.5">
              Video Topic <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., 5 AI productivity habits for freelance content writers"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Target Audience</label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., Young freelancers and small business owners"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="YouTube">YouTube</option>
                <option value="YouTube Shorts">YouTube Shorts</option>
                <option value="TikTok">TikTok</option>
                <option value="Facebook Reels">Facebook Reels</option>
                <option value="Instagram Reels">Instagram Reels</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Duration</label>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="30 seconds">30 seconds</option>
                <option value="60 seconds">60 seconds</option>
                <option value="3 minutes">3 minutes</option>
                <option value="5-8 minutes">5-8 minutes</option>
                <option value="10+ minutes">10+ minutes</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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
                {['Engaging', ...TONE_OPTIONS].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Video Style</label>
            <input
              type="text"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              placeholder="e.g., Talking head + B-roll, Documentary, UGC"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Content Objective</label>
            <input
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="e.g., Brand awareness, product demo, tutorial"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">Additional Notes</label>
            <input
              type="text"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Visual preferences, pacing, or key lines..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate Scene Script
          </button>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {busy ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-16 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Directing scenes, voiceover, audio cues, and AI video prompts...
              </p>
            </div>
          ) : !script ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center">
              <Film className="h-10 w-10 text-slate-400 mx-auto mb-3" />
              <h2 className="font-display text-lg font-semibold mb-1">
                Ready to Build Your Production Script
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Choose a format above, describe your video topic, and generate a structured
                scene-by-scene production sheet.
              </p>
            </div>
          ) : (
            <div
              dir={language === 'Arabic' ? 'rtl' : 'ltr'}
              className="space-y-4"
            >
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
                  <div>
                    <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium mb-1">
                      {toolType} · {platform} · {duration}
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {script.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copyText('full', formatScriptAsMarkdown(script))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      {copiedKey === 'full' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      Copy All
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => exportAsMarkdown(script.title, formatScriptAsMarkdown(script))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .MD
                    </button>
                    <button
                      type="button"
                      onClick={() => exportAsPdf(script.title, formatScriptAsMarkdown(script))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      .PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => exportAsDocx(script.title, formatScriptAsMarkdown(script))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      .DOCX
                    </button>
                    <button
                      type="button"
                      onClick={() => exportAsTxt(script.title, formatScriptAsMarkdown(script))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      .TXT
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4">
                    <div className="text-xs font-semibold text-slate-500 mb-1">Opening Hook</div>
                    <p className="text-slate-800 dark:text-slate-200">{script.hook}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4">
                    <div className="text-xs font-semibold text-slate-500 mb-1">Call to Action</div>
                    <p className="text-slate-800 dark:text-slate-200">{script.cta}</p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-xs font-semibold text-slate-500 mb-1.5">
                    Full Voiceover Script (Editable)
                  </div>
                  <textarea
                    rows={4}
                    value={script.fullVoiceoverScript}
                    onChange={(e) =>
                      setScript((prev) =>
                        prev ? { ...prev, fullVoiceoverScript: e.target.value } : prev,
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-sm leading-relaxed"
                  />
                </div>
              </div>

              {/* Scene-by-Scene Cards */}
              {script.scenes.map((scene) => (
                <div
                  key={scene.sceneNumber}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div className="font-display font-semibold text-sm text-slate-900 dark:text-white tabular-nums">
                      Scene {scene.sceneNumber} · {scene.duration}
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`scene-${scene.sceneNumber}`, scene.aiVideoPrompt)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium cursor-pointer"
                    >
                      {copiedKey === `scene-${scene.sceneNumber}` ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      Copy AI Video Prompt
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Visual: </span>
                      <span className="text-slate-600 dark:text-slate-400">{scene.visualDescription}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Camera: </span>
                      <span className="text-slate-600 dark:text-slate-400">{scene.cameraDirection}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Character: </span>
                      <span className="text-slate-600 dark:text-slate-400">{scene.characterDescription}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Voiceover / Dialogue: </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {scene.voiceover || scene.dialogue}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">SFX: </span>
                      <span className="text-slate-600 dark:text-slate-400">{scene.soundEffects}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Music: </span>
                      <span className="text-slate-600 dark:text-slate-400">{scene.backgroundMusic}</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">AI Video Prompt: </span>
                    {scene.aiVideoPrompt}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
