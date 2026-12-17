import { Router, type Response } from 'express';
import { z } from 'zod';
import { isBootstrapAdmin, requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  ALLOWED_MODELS,
  DEFAULT_GEMINI_MODEL,
  formatGeminiError,
  generateMasterPrompt,
  generateToolContent,
  generateVideoScript,
  testGeminiConnection,
  transformContent,
} from '../services/geminiService.ts';

export const aiRouter = Router();

const generateSchema = z.object({
  toolId: z.string().min(1).max(100),
  toolName: z.string().min(1).max(120),
  category: z.string().min(1).max(60),
  systemPrompt: z.string().min(1).max(4000),
  topic: z.string().min(1, 'Topic is required').max(2000),
  keywords: z.string().max(1000).optional(),
  description: z.string().max(4000).optional(),
  targetAudience: z.string().max(500).optional(),
  language: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  tone: z.string().min(1).max(60).default('Professional'),
  length: z.enum(['Short', 'Medium', 'Long']).default('Medium'),
  variations: z.number().int().min(1).max(5).default(1),
  additionalInstructions: z.string().max(2000).optional(),
  extraFields: z.record(z.string(), z.string().max(2000)).optional(),
  model: z.string().max(80).optional(),
});

const transformSchema = z.object({
  action: z.enum(['rewrite', 'improve', 'expand', 'shorten', 'translate']),
  content: z.string().min(1, 'Content cannot be empty').max(60000),
  language: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  tone: z.string().min(1).max(60).default('Professional'),
  targetLanguage: z.enum(['English', 'Bengali', 'Arabic']).optional(),
  model: z.string().max(80).optional(),
});

const promptGeneratorSchema = z.object({
  mode: z.enum(['generate', 'improve']).default('generate'),
  category: z.string().min(1).max(80),
  platform: z.string().min(1).max(80),
  topic: z.string().min(1, 'Prompt topic is required').max(1000),
  desiredOutput: z.string().max(1000).default(''),
  language: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  tone: z.string().min(1).max(60).default('Professional'),
  instructions: z.string().max(2000).optional(),
  existingPrompt: z.string().max(15000).optional(),
  model: z.string().max(80).optional(),
});

const videoScriptSchema = z.object({
  toolType: z.string().min(1).max(120),
  topic: z.string().min(1, 'Video topic is required').max(1500),
  targetAudience: z.string().min(1).max(500),
  platform: z.string().min(1).max(80),
  duration: z.string().min(1).max(60),
  language: z.enum(['English', 'Bengali', 'Arabic']).default('English'),
  style: z.string().min(1).max(80),
  tone: z.string().min(1).max(60),
  objective: z.string().min(1).max(300),
  additionalNotes: z.string().max(2000).optional(),
  model: z.string().max(80).optional(),
});

aiRouter.get('/status', (_req, res: Response) => {
  res.json({
    configured: Boolean(process.env.GEMINI_API_KEY),
    defaultModel: DEFAULT_GEMINI_MODEL,
    supportedModels: ALLOWED_MODELS,
  });
});

aiRouter.post('/generate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = generateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid generation input.' });
    return;
  }

  try {
    const result = await generateToolContent(parsed.data);
    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

aiRouter.post('/transform', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = transformSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid transform request.' });
    return;
  }

  try {
    const result = await transformContent(parsed.data);
    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

aiRouter.post('/prompt-generate', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = promptGeneratorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid prompt input.' });
    return;
  }

  try {
    const result = await generateMasterPrompt(parsed.data);
    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

aiRouter.post('/video-script', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = videoScriptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid video script input.' });
    return;
  }

  try {
    const result = await generateVideoScript(parsed.data);
    res.json(result);
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

aiRouter.post('/health-check', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user?.email_verified) {
    res.status(403).json({ error: 'Verified account required.' });
    return;
  }
  const requestedModel = typeof req.body?.model === 'string' ? req.body.model : undefined;
  try {
    const status = await testGeminiConnection(requestedModel);
    res.json({
      ...status,
      isBootstrapAdmin: isBootstrapAdmin(req.user),
    });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});
