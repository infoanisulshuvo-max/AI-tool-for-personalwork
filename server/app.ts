import express, { type Express } from 'express';
import { aiRouter } from './routes/aiRoutes.ts';

export function createApiApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api', (_req, res) => {
    res.json({
      ok: true,
      app: 'Rajshahi AI 3rd Batch Content Writer',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      app: 'Rajshahi AI 3rd Batch Content Writer',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.use('/api/ai', aiRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}
