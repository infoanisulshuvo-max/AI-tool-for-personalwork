import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  AdminPlatformSettings,
  AIToolDefinition,
  AppLanguage,
  AppNotification,
  ContentTemplate,
  ErrorLogEntry,
  GenerationHistoryItem,
  PromptLibraryItem,
  SavedDocument,
  UserPreferences,
  UserProfile,
} from '../../types';
import { auth, db } from './client';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function clampStr(value: string, maxLength: number): string {
  return value.slice(0, maxLength);
}

// ============================================================================
// USER PROFILES & PREFERENCES
// ============================================================================

export async function ensureUserProfileAndPreferences(params: {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isBootstrapAdmin: boolean;
}): Promise<{ profile: UserProfile; preferences: UserPreferences; isAdmin: boolean }> {
  const userRef = doc(db, 'users', params.uid);
  const prefRef = doc(db, 'user_preferences', params.uid);
  const adminRef = doc(db, 'admins', params.uid);

  let profile: UserProfile | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      profile = snap.data() as UserProfile;
    } else {
      const payload = {
        uid: params.uid,
        displayName: clampStr(params.displayName || 'Rajshahi AI Member', 120),
        email: clampStr(params.email || 'member@rajshahiai.local', 200),
        photoURL: clampStr(params.photoURL || '', 500),
        role: 'user' as const,
        status: 'active' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, payload);
      profile = { ...payload };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }

  let preferences: UserPreferences;
  try {
    const prefSnap = await getDoc(prefRef);
    if (prefSnap.exists()) {
      preferences = prefSnap.data() as UserPreferences;
    } else {
      const defaultPrefs: UserPreferences = {
        userId: params.uid,
        preferredLanguage: 'English',
        defaultTone: 'Professional',
        defaultLength: 'Medium',
        theme: 'light',
        emailNotifications: true,
        productUpdates: true,
      };
      await setDoc(prefRef, {
        ...defaultPrefs,
        updatedAt: serverTimestamp(),
      });
      preferences = defaultPrefs;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `user_preferences/${params.uid}`);
  }

  let hasAdminDoc = false;
  try {
    const adminSnap = await getDoc(adminRef);
    hasAdminDoc = adminSnap.exists();
  } catch {
    hasAdminDoc = false;
  }

  return {
    profile: profile!,
    preferences: preferences!,
    isAdmin: params.isBootstrapAdmin || hasAdminDoc || profile?.role === 'admin',
  };
}

export async function updateUserProfileData(
  uid: string,
  updates: { displayName: string; email: string; photoURL?: string },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampStr(updates.displayName.trim() || 'User', 120),
      email: clampStr(updates.email.trim(), 200),
      photoURL: clampStr(updates.photoURL || '', 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPreferencesData(
  uid: string,
  updates: Omit<UserPreferences, 'userId' | 'updatedAt'>,
): Promise<void> {
  const path = `user_preferences/${uid}`;
  try {
    await updateDoc(doc(db, 'user_preferences', uid), {
      preferredLanguage: updates.preferredLanguage,
      defaultTone: clampStr(updates.defaultTone, 60),
      defaultLength: updates.defaultLength,
      theme: updates.theme,
      emailNotifications: updates.emailNotifications,
      productUpdates: updates.productUpdates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// DOCUMENTS
// ============================================================================

export async function saveNewDocument(params: {
  userId: string;
  title: string;
  content: string;
  toolId: string;
  toolName: string;
  category: string;
  language: AppLanguage;
  tone: string;
}): Promise<string> {
  const path = 'documents';
  try {
    const content = clampStr(params.content, 100000);
    const ref = await addDoc(collection(db, path), {
      userId: params.userId,
      title: clampStr(params.title.trim() || 'Untitled Document', 200),
      content,
      toolId: clampStr(params.toolId, 100),
      toolName: clampStr(params.toolName, 120),
      category: clampStr(params.category, 60),
      language: params.language,
      tone: clampStr(params.tone, 60),
      wordCount: countWords(content),
      charCount: content.length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSavedDocument(
  docId: string,
  updates: { title: string; content: string; tone: string; language: AppLanguage },
): Promise<void> {
  const path = `documents/${docId}`;
  try {
    const content = clampStr(updates.content, 100000);
    await updateDoc(doc(db, 'documents', docId), {
      title: clampStr(updates.title.trim() || 'Untitled Document', 200),
      content,
      tone: clampStr(updates.tone, 60),
      language: updates.language,
      wordCount: countWords(content),
      charCount: content.length,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavedDocument(docId: string): Promise<void> {
  const path = `documents/${docId}`;
  try {
    await deleteDoc(doc(db, 'documents', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserDocuments(userId: string, maxItems = 50): Promise<SavedDocument[]> {
  const path = 'documents';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedDocument, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ============================================================================
// GENERATION HISTORY
// ============================================================================

export async function recordGenerationHistory(params: {
  userId: string;
  toolId: string;
  toolName: string;
  category: string;
  promptSummary: string;
  fullOutput: string;
  language: AppLanguage;
  model: string;
}): Promise<string> {
  const path = 'generation_history';
  try {
    const fullOutput = clampStr(params.fullOutput, 100000);
    const ref = await addDoc(collection(db, path), {
      userId: params.userId,
      toolId: clampStr(params.toolId, 100),
      toolName: clampStr(params.toolName, 120),
      category: clampStr(params.category, 60),
      promptSummary: clampStr(params.promptSummary.trim() || params.toolName, 500),
      outputPreview: clampStr(fullOutput.replace(/\s+/g, ' '), 400),
      fullOutput,
      language: params.language,
      model: clampStr(params.model, 80),
      wordCount: countWords(fullOutput),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserHistory(userId: string, maxItems = 50): Promise<GenerationHistoryItem[]> {
  const path = 'generation_history';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GenerationHistoryItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteHistoryItem(historyId: string): Promise<void> {
  const path = `generation_history/${historyId}`;
  try {
    await deleteDoc(doc(db, 'generation_history', historyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// TEMPLATES
// ============================================================================

export async function fetchTemplates(userId: string): Promise<ContentTemplate[]> {
  const path = 'templates';
  try {
    const publicQ = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(50),
    );
    const privateQ = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(50),
    );
    const [pubSnap, privSnap] = await Promise.all([getDocs(publicQ), getDocs(privateQ)]);
    const map = new Map<string, ContentTemplate>();
    for (const d of [...pubSnap.docs, ...privSnap.docs]) {
      map.set(d.id, { id: d.id, ...(d.data() as Omit<ContentTemplate, 'id'>) });
    }
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTemplate(params: {
  userId: string;
  isPublic: boolean;
  title: string;
  description: string;
  category: string;
  toolId: string;
  promptTemplate: string;
  defaultTone: string;
  defaultLanguage: AppLanguage;
}): Promise<string> {
  const path = 'templates';
  try {
    const ref = await addDoc(collection(db, path), {
      userId: params.userId,
      isPublic: params.isPublic,
      title: clampStr(params.title.trim(), 150),
      description: clampStr(params.description.trim(), 500),
      category: clampStr(params.category, 60),
      toolId: clampStr(params.toolId, 100),
      promptTemplate: clampStr(params.promptTemplate, 10000),
      defaultTone: clampStr(params.defaultTone, 60),
      defaultLanguage: params.defaultLanguage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTemplate(
  templateId: string,
  updates: {
    title: string;
    description: string;
    category: string;
    toolId: string;
    promptTemplate: string;
    defaultTone: string;
    defaultLanguage: AppLanguage;
  },
): Promise<void> {
  const path = `templates/${templateId}`;
  try {
    await updateDoc(doc(db, 'templates', templateId), {
      title: clampStr(updates.title.trim(), 150),
      description: clampStr(updates.description.trim(), 500),
      category: clampStr(updates.category, 60),
      toolId: clampStr(updates.toolId, 100),
      promptTemplate: clampStr(updates.promptTemplate, 10000),
      defaultTone: clampStr(updates.defaultTone, 60),
      defaultLanguage: updates.defaultLanguage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTemplate(templateId: string): Promise<void> {
  const path = `templates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'templates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// PROMPT LIBRARY
// ============================================================================

export async function fetchPromptLibrary(userId: string): Promise<PromptLibraryItem[]> {
  const path = 'prompt_library';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PromptLibraryItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePromptToLibrary(params: {
  userId: string;
  title: string;
  category: string;
  platform: string;
  topic: string;
  promptText: string;
  language: AppLanguage;
  tone: string;
}): Promise<string> {
  const path = 'prompt_library';
  try {
    const ref = await addDoc(collection(db, path), {
      userId: params.userId,
      title: clampStr(params.title.trim() || 'Saved Prompt', 150),
      category: clampStr(params.category, 60),
      platform: clampStr(params.platform, 60),
      topic: clampStr(params.topic, 300),
      promptText: clampStr(params.promptText, 20000),
      language: params.language,
      tone: clampStr(params.tone, 60),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePromptItem(promptId: string): Promise<void> {
  const path = `prompt_library/${promptId}`;
  try {
    await deleteDoc(doc(db, 'prompt_library', promptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const path = 'notifications';
  try {
    const qUser = query(
      collection(db, path),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(25),
    );
    const qAll = query(
      collection(db, path),
      where('userId', '==', 'all'),
      orderBy('createdAt', 'desc'),
      limit(15),
    );
    const [uSnap, aSnap] = await Promise.all([getDocs(qUser), getDocs(qAll)]);
    const items = new Map<string, AppNotification>();
    for (const d of [...uSnap.docs, ...aSnap.docs]) {
      items.set(d.id, { id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) });
    }
    return Array.from(items.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createAnnouncement(title: string, message: string): Promise<string> {
  const path = 'notifications';
  try {
    const ref = await addDoc(collection(db, path), {
      userId: 'all',
      title: clampStr(title.trim(), 150),
      message: clampStr(message.trim(), 1000),
      type: 'announcement',
      read: false,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================================
// ADMIN & PLATFORM SETTINGS
// ============================================================================

export async function fetchPlatformSettings(): Promise<AdminPlatformSettings | null> {
  const path = 'admin_settings/platform';
  try {
    const snap = await getDoc(doc(db, 'admin_settings', 'platform'));
    return snap.exists() ? (snap.data() as AdminPlatformSettings) : null;
  } catch {
    return null;
  }
}

export async function savePlatformSettings(
  uid: string,
  settings: Omit<AdminPlatformSettings, 'updatedBy' | 'updatedAt'>,
): Promise<void> {
  const path = 'admin_settings/platform';
  try {
    await setDoc(doc(db, 'admin_settings', 'platform'), {
      defaultModel: clampStr(settings.defaultModel, 80),
      appName: clampStr(settings.appName, 120),
      announcementBanner: clampStr(settings.announcementBanner, 500),
      maintenanceMode: settings.maintenanceMode,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCustomTools(): Promise<AIToolDefinition[]> {
  const path = 'custom_tools';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as {
        toolId: string;
        name: string;
        description: string;
        category: AIToolDefinition['category'];
        systemPrompt: string;
        enabled: boolean;
        isCustom: boolean;
      };
      return {
        id: data.toolId,
        name: data.name,
        shortDescription: data.description,
        category: data.category,
        systemPrompt: data.systemPrompt,
        topicLabel: 'Topic or Subject',
        topicPlaceholder: `Enter details for ${data.name}...`,
        showKeywords: true,
        showAudience: true,
        enabled: data.enabled,
        isCustom: data.isCustom,
      };
    });
  } catch {
    return [];
  }
}

export async function saveCustomOrOverrideTool(tool: {
  toolId: string;
  name: string;
  description: string;
  category: string;
  systemPrompt: string;
  enabled: boolean;
  isCustom: boolean;
}): Promise<void> {
  const path = `custom_tools/${tool.toolId}`;
  try {
    await setDoc(doc(db, 'custom_tools', tool.toolId), {
      toolId: clampStr(tool.toolId, 100),
      name: clampStr(tool.name, 120),
      description: clampStr(tool.description, 500),
      category: clampStr(tool.category, 60),
      systemPrompt: clampStr(tool.systemPrompt, 4000),
      enabled: tool.enabled,
      isCustom: tool.isCustom,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomTool(toolId: string): Promise<void> {
  const path = `custom_tools/${toolId}`;
  try {
    await deleteDoc(doc(db, 'custom_tools', toolId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUser(
  adminUid: string,
  targetUser: UserProfile,
  updates: { role?: 'user' | 'admin'; status?: 'active' | 'suspended' },
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    const nextRole = updates.role ?? targetUser.role;
    const nextStatus = updates.status ?? targetUser.status;
    await updateDoc(doc(db, 'users', targetUser.uid), {
      role: nextRole,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    if (updates.role === 'admin') {
      await setDoc(doc(db, 'admins', targetUser.uid), {
        uid: targetUser.uid,
        email: targetUser.email,
        grantedBy: adminUid,
        grantedAt: serverTimestamp(),
      });
    } else if (updates.role === 'user') {
      await deleteDoc(doc(db, 'admins', targetUser.uid));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminDashboardMetrics(): Promise<{
  totalUsers: number;
  totalDocuments: number;
  totalGenerations: number;
  recentLogs: ErrorLogEntry[];
}> {
  try {
    const [usersCount, docsCount, gensCount, logsSnap] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(collection(db, 'documents')),
      getCountFromServer(collection(db, 'generation_history')),
      getDocs(query(collection(db, 'error_logs'), orderBy('createdAt', 'desc'), limit(25))),
    ]);
    return {
      totalUsers: usersCount.data().count,
      totalDocuments: docsCount.data().count,
      totalGenerations: gensCount.data().count,
      recentLogs: logsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ErrorLogEntry, 'id'>),
      })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_metrics');
  }
}

export async function logClientError(
  userId: string,
  toolId: string,
  errorMessage: string,
  severity: 'warning' | 'error' = 'error',
): Promise<void> {
  try {
    await addDoc(collection(db, 'error_logs'), {
      userId,
      toolId: clampStr(toolId, 100),
      errorMessage: clampStr(errorMessage, 1000),
      severity,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking error telemetry
  }
}
