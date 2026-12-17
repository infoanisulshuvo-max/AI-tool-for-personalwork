import type { AppLanguage, ContentLength, VideoScriptResult } from '../../types';
import { auth } from '../firebase/client';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to use AI generation.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function generateWithGemini(params: {
  toolId: string;
  toolName: string;
  category: string;
  systemPrompt: string;
  topic: string;
  keywords?: string;
  description?: string;
  targetAudience?: string;
  language: AppLanguage;
  tone: string;
  length: ContentLength;
  variations: number;
  additionalInstructions?: string;
  extraFields?: Record<string, string>;
  model?: string;
}): Promise<{ text: string; model: string }> {
  return postJson<{ text: string; model: string }>('/api/ai/generate', params);
}

export async function transformWithGemini(params: {
  action: 'rewrite' | 'improve' | 'expand' | 'shorten' | 'translate';
  content: string;
  language: AppLanguage;
  tone: string;
  targetLanguage?: AppLanguage;
  model?: string;
}): Promise<{ text: string; model: string }> {
  return postJson<{ text: string; model: string }>('/api/ai/transform', params);
}

export async function generatePromptWithGemini(params: {
  mode: 'generate' | 'improve';
  category: string;
  platform: string;
  topic: string;
  desiredOutput: string;
  language: AppLanguage;
  tone: string;
  instructions?: string;
  existingPrompt?: string;
  model?: string;
}): Promise<{ text: string; model: string }> {
  return postJson<{ text: string; model: string }>('/api/ai/prompt-generate', params);
}

export async function generateVideoScriptWithGemini(params: {
  toolType: string;
  topic: string;
  targetAudience: string;
  platform: string;
  duration: string;
  language: AppLanguage;
  style: string;
  tone: string;
  objective: string;
  additionalNotes?: string;
  model?: string;
}): Promise<{ script: VideoScriptResult; model: string }> {
  return postJson<{ script: VideoScriptResult; model: string }>('/api/ai/video-script', params);
}

export async function getAiStatus(): Promise<{
  configured: boolean;
  defaultModel: string;
  supportedModels: string[];
}> {
  const res = await fetch('/api/ai/status');
  return (await res.json()) as {
    configured: boolean;
    defaultModel: string;
    supportedModels: string[];
  };
}

export async function runAiHealthCheck(model?: string): Promise<{
  ok: boolean;
  model: string;
  latencyMs: number;
}> {
  return postJson('/api/ai/health-check', { model });
}
