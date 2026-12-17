import { GoogleGenAI } from '@google/genai';

export const ALLOWED_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
] as const;

export type AllowedModel = (typeof ALLOWED_MODELS)[number];

export const DEFAULT_GEMINI_MODEL: AllowedModel = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your key in the Settings > Secrets panel.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function resolveModel(requestedModel?: string): AllowedModel {
  if (requestedModel && (ALLOWED_MODELS as readonly string[]).includes(requestedModel)) {
    return requestedModel as AllowedModel;
  }
  return DEFAULT_GEMINI_MODEL;
}

function getLanguageInstruction(language: string): string {
  if (language === 'Bengali') {
    return 'Write the entire output in natural, fluent, publication-quality Bengali (বাংলা) script. Use accurate Bengali terminology and clean formatting.';
  }
  if (language === 'Arabic') {
    return 'Write the entire output in natural, fluent, Modern Standard Arabic (العربية) script with clear formatting and appropriate RTL-friendly structure.';
  }
  return 'Write the entire output in clear, natural, publication-quality English.';
}

function getLengthInstruction(length: string): string {
  if (length === 'Short') {
    return 'Keep the output concise and punchy (roughly 120–250 words unless structured lists require slightly more).';
  }
  if (length === 'Long') {
    return 'Produce a comprehensive, in-depth, richly detailed output (roughly 700–1200 words with well-structured sections).';
  }
  return 'Produce a well-balanced, thorough medium-length output (roughly 350–600 words).';
}

async function runWithRetry<T>(operation: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('DEADLINE_EXCEEDED');
      if (!isTransient || attempt === maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * 2 ** attempt));
    }
  }
  throw lastError;
}

export function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'The AI provider rejected the API key. Please check GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'The Gemini API rate limit or quota has been temporarily reached. Please wait a moment and try again.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'The configured Gemini model was not found. Try switching to Gemini 4 Hydrogen in Settings.',
    };
  }
  return {
    status: 500,
    message: `AI generation failed: ${raw}`,
  };
}

export interface GenerateToolInput {
  toolId: string;
  toolName: string;
  category: string;
  systemPrompt: string;
  topic: string;
  keywords?: string;
  description?: string;
  targetAudience?: string;
  language: string;
  tone: string;
  length: string;
  variations: number;
  additionalInstructions?: string;
  extraFields?: Record<string, string>;
  model?: string;
}

export async function generateToolContent(params: GenerateToolInput): Promise<{ text: string; model: string }> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  const seoDisclaimer =
    params.category === 'seo'
      ? 'Important SEO Integrity Rule: Clearly label your recommendations as AI-assisted strategic suggestions. Never fabricate or invent live search volumes, keyword difficulty scores, backlink counts, domain ratings, or live Google ranking positions.'
      : '';

  const systemInstruction = [
    `You are an expert specialist inside "Rajshahi AI 3rd Batch Content Writer" operating the "${params.toolName}" tool (category: ${params.category}).`,
    params.systemPrompt,
    getLanguageInstruction(params.language),
    `Tone of voice: ${params.tone}.`,
    getLengthInstruction(params.length),
    params.variations > 1
      ? `Provide ${params.variations} distinct, clearly numbered variations separated by markdown headings.`
      : 'Provide 1 polished, ready-to-use output.',
    seoDisclaimer,
    'Format the output cleanly with Markdown headings, bullet points, or paragraphs as appropriate for direct editing. Do not wrap the entire output in unnecessary conversational filler.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const extraLines = params.extraFields
    ? Object.entries(params.extraFields)
        .filter(([, val]) => Boolean(val && val.trim()))
        .map(([key, val]) => `${key}: ${val.trim()}`)
    : [];

  const userPrompt = [
    `Primary Topic / Subject: ${params.topic}`,
    params.description ? `Details / Context: ${params.description}` : '',
    params.keywords ? `Target Keywords: ${params.keywords}` : '',
    params.targetAudience ? `Target Audience: ${params.targetAudience}` : '',
    ...extraLines,
    params.additionalInstructions ? `Additional Instructions: ${params.additionalInstructions}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model,
      input: userPrompt,
      system_instruction: systemInstruction,
      store: false,
    }),
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The model returned an empty response. Please refine your prompt and try again.');
  }

  return { text, model };
}

export interface TransformInput {
  action: 'rewrite' | 'improve' | 'expand' | 'shorten' | 'translate';
  content: string;
  language: string;
  tone: string;
  targetLanguage?: string;
  model?: string;
}

export async function transformContent(params: TransformInput): Promise<{ text: string; model: string }> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  const actionDirectives: Record<TransformInput['action'], string> = {
    rewrite: `Rewrite the following content freshly while preserving its core meaning, using a ${params.tone} tone.`,
    improve: `Improve the clarity, flow, grammar, persuasiveness, and structure of the following content using a ${params.tone} tone.`,
    expand: `Expand the following content with deeper insights, richer examples, and fuller explanations while keeping a ${params.tone} tone.`,
    shorten: `Condense and tighten the following content to its highest-impact points without losing essential meaning, using a ${params.tone} tone.`,
    translate: `Translate the following content accurately and naturally into ${params.targetLanguage || params.language}, preserving formatting and meaning.`,
  };

  const outputLanguage = params.action === 'translate' ? params.targetLanguage || params.language : params.language;

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model,
      input: `${actionDirectives[params.action]}\n\n---\n${params.content}`,
      system_instruction: [
        'You are the editorial assistant inside Rajshahi AI 3rd Batch Content Writer.',
        getLanguageInstruction(outputLanguage),
        'Return only the transformed content in clean Markdown without meta-commentary.',
      ].join('\n\n'),
      store: false,
    }),
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('No output was returned during content transformation.');
  }
  return { text, model };
}

export interface PromptGeneratorInput {
  mode: 'generate' | 'improve';
  category: string;
  platform: string;
  topic: string;
  desiredOutput: string;
  language: string;
  tone: string;
  instructions?: string;
  existingPrompt?: string;
  model?: string;
}

export async function generateMasterPrompt(
  params: PromptGeneratorInput,
): Promise<{ text: string; model: string }> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  const systemInstruction = [
    'You are a world-class AI Prompt Engineer inside Rajshahi AI 3rd Batch Content Writer.',
    `Design an optimized, high-precision prompt tailored specifically for ${params.platform} in the "${params.category}" domain.`,
    getLanguageInstruction(params.language),
    'Include clear role framing, task objective, constraints, formatting rules, and placeholders in [BRACKETS] where the user can plug in specifics.',
    'Return the ready-to-copy prompt cleanly without unnecessary preamble.',
  ].join('\n\n');

  const input =
    params.mode === 'improve' && params.existingPrompt
      ? `Improve and upgrade this existing prompt for ${params.platform} (${params.category}):\n\n${params.existingPrompt}\n\nGoal: ${params.desiredOutput || params.topic}\nTone: ${params.tone}\nAdditional notes: ${params.instructions || 'None'}`
      : `Create an expert prompt for ${params.platform}.\nCategory: ${params.category}\nTopic: ${params.topic}\nDesired Output: ${params.desiredOutput}\nTarget Tone: ${params.tone}\nDetailed Instructions: ${params.instructions || 'Maximize clarity, originality, and practical accuracy.'}`;

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model,
      input,
      system_instruction: systemInstruction,
      store: false,
    }),
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Prompt generation returned empty output.');
  }
  return { text, model };
}

export interface VideoScriptInput {
  toolType: string;
  topic: string;
  targetAudience: string;
  platform: string;
  duration: string;
  language: string;
  style: string;
  tone: string;
  objective: string;
  additionalNotes?: string;
  model?: string;
}

export interface VideoScene {
  sceneNumber: number;
  duration: string;
  visualDescription: string;
  cameraDirection: string;
  characterDescription: string;
  dialogue: string;
  voiceover: string;
  soundEffects: string;
  backgroundMusic: string;
  aiVideoPrompt: string;
}

export interface VideoScriptOutput {
  title: string;
  hook: string;
  summary: string;
  fullVoiceoverScript: string;
  cta: string;
  scenes: VideoScene[];
}

export async function generateVideoScript(
  params: VideoScriptInput,
): Promise<{ script: VideoScriptOutput; model: string }> {
  const ai = getGeminiClient();
  const model = resolveModel(params.model);

  const systemInstruction = [
    `You are an elite Video Director & Scriptwriter inside Rajshahi AI 3rd Batch Content Writer creating a "${params.toolType}" production package.`,
    getLanguageInstruction(params.language),
    'Note: You are generating a production-ready script, scene breakdown, and AI video generation prompts (not a rendered video file).',
    'Generate 4 to 8 detailed scenes covering the requested video duration, with crisp hooks, camera directions, dialogue/voiceover, SFX, music mood, and cinematic AI video prompts.',
  ].join('\n\n');

  const input = [
    `Video Format / Tool: ${params.toolType}`,
    `Video Topic: ${params.topic}`,
    `Target Audience: ${params.targetAudience}`,
    `Platform: ${params.platform}`,
    `Target Duration: ${params.duration}`,
    `Visual Style: ${params.style}`,
    `Tone: ${params.tone}`,
    `Content Objective: ${params.objective}`,
    params.additionalNotes ? `Additional Notes: ${params.additionalNotes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model,
      input,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            hook: { type: 'string' },
            summary: { type: 'string' },
            fullVoiceoverScript: { type: 'string' },
            cta: { type: 'string' },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  sceneNumber: { type: 'integer' },
                  duration: { type: 'string' },
                  visualDescription: { type: 'string' },
                  cameraDirection: { type: 'string' },
                  characterDescription: { type: 'string' },
                  dialogue: { type: 'string' },
                  voiceover: { type: 'string' },
                  soundEffects: { type: 'string' },
                  backgroundMusic: { type: 'string' },
                  aiVideoPrompt: { type: 'string' },
                },
                required: [
                  'sceneNumber',
                  'duration',
                  'visualDescription',
                  'cameraDirection',
                  'characterDescription',
                  'dialogue',
                  'voiceover',
                  'soundEffects',
                  'backgroundMusic',
                  'aiVideoPrompt',
                ],
              },
            },
          },
          required: ['title', 'hook', 'summary', 'fullVoiceoverScript', 'cta', 'scenes'],
        },
      },
    }),
  );

  const jsonStr = interaction.output_text?.trim();
  if (!jsonStr) {
    throw new Error('The AI did not return a structured video script.');
  }
  const script = JSON.parse(jsonStr) as VideoScriptOutput;
  return { script, model };
}

export async function testGeminiConnection(model?: string): Promise<{ ok: boolean; model: string; latencyMs: number }> {
  const ai = getGeminiClient();
  const targetModel = resolveModel(model);
  const start = Date.now();
  const interaction = await ai.interactions.create({
    model: targetModel,
    input: 'Respond with the single word: Ready.',
    store: false,
  });
  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Empty health-check response from Gemini API.');
  }
  return { ok: true, model: targetModel, latencyMs: Date.now() - start };
}
