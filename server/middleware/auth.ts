import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextFunction, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

const ADMIN_BOOTSTRAP_EMAIL = 'info.anisulshuvo@gmail.com';

function loadFirebaseProjectId(): string | undefined {
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    fileURLToPath(new URL('../../firebase-applet-config.json', import.meta.url)),
  ];

  for (const configPath of candidatePaths) {
    try {
      if (fs.existsSync(configPath)) {
        const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
        if (raw.projectId && raw.projectId !== 'remixed-project-id') {
          return raw.projectId;
        }
      }
    } catch {
      // Try next candidate path
    }
  }
  return process.env.GOOGLE_CLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
}

function getFirebaseAdminAuth() {
  const projectId = loadFirebaseProjectId();
  const app = getApps().length
    ? getApp()
    : initializeApp(projectId ? { projectId } : {});
  return getAuth(app);
}

export interface AuthenticatedRequest extends Request {
  user?: DecodedIdToken;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to use AI tools.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid token';
    res.status(401).json({ error: `Session verification failed: ${message}` });
  }
}

export function isBootstrapAdmin(user?: DecodedIdToken): boolean {
  return Boolean(
    user?.email_verified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase(),
  );
}
