export type AppLanguage = 'English' | 'Bengali' | 'Arabic';
export type ContentLength = 'Short' | 'Medium' | 'Long';
export type ThemeMode = 'light' | 'dark';

export type ToolCategory =
  | 'writing'
  | 'seo'
  | 'social'
  | 'marketing'
  | 'business'
  | 'productivity';

export interface ExtraToolField {
  key: string;
  label: string;
  placeholder: string;
  type?: 'text' | 'select';
  options?: string[];
}

export interface AIToolDefinition {
  id: string;
  name: string;
  category: ToolCategory;
  shortDescription: string;
  systemPrompt: string;
  topicLabel: string;
  topicPlaceholder: string;
  showKeywords?: boolean;
  showAudience?: boolean;
  extraFields?: ExtraToolField[];
  popular?: boolean;
  quickAccess?: boolean;
  enabled?: boolean;
  isCustom?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPreferences {
  userId: string;
  preferredLanguage: AppLanguage;
  defaultTone: string;
  defaultLength: ContentLength;
  theme: ThemeMode;
  emailNotifications: boolean;
  productUpdates: boolean;
  updatedAt?: unknown;
}

export interface SavedDocument {
  id: string;
  userId: string;
  title: string;
  content: string;
  toolId: string;
  toolName: string;
  category: string;
  language: AppLanguage;
  tone: string;
  wordCount: number;
  charCount: number;
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
  updatedAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface GenerationHistoryItem {
  id: string;
  userId: string;
  toolId: string;
  toolName: string;
  category: string;
  promptSummary: string;
  outputPreview: string;
  fullOutput: string;
  language: AppLanguage;
  model: string;
  wordCount: number;
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface ContentTemplate {
  id: string;
  userId: string;
  isPublic: boolean;
  title: string;
  description: string;
  category: string;
  toolId: string;
  promptTemplate: string;
  defaultTone: string;
  defaultLanguage: AppLanguage;
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
  updatedAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface PromptLibraryItem {
  id: string;
  userId: string;
  title: string;
  category: string;
  platform: string;
  topic: string;
  promptText: string;
  language: AppLanguage;
  tone: string;
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
  updatedAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'announcement' | 'system' | 'activity';
  read: boolean;
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface AdminPlatformSettings {
  defaultModel: string;
  appName: string;
  announcementBanner: string;
  maintenanceMode: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ErrorLogEntry {
  id: string;
  userId: string;
  toolId: string;
  errorMessage: string;
  severity: 'warning' | 'error';
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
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

export interface VideoScriptResult {
  title: string;
  hook: string;
  summary: string;
  fullVoiceoverScript: string;
  cta: string;
  scenes: VideoScene[];
}

export type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'dashboard'
  | 'tools-library'
  | 'cat-writing'
  | 'cat-seo'
  | 'cat-social'
  | 'cat-marketing'
  | 'cat-business'
  | 'cat-productivity'
  | 'tool-studio'
  | 'prompt-generator'
  | 'video-studio'
  | 'history'
  | 'templates'
  | 'profile'
  | 'notifications'
  | 'settings'
  | 'admin';
