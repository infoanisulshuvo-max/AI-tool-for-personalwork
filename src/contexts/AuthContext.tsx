import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AdminPlatformSettings, AIToolDefinition, UserPreferences, UserProfile } from '../types';
import { auth, googleProvider } from '../services/firebase/client';
import {
  ensureUserProfileAndPreferences,
  fetchCustomTools,
  fetchPlatformSettings,
  updateUserPreferencesData,
  updateUserProfileData,
} from '../services/firebase/firestoreService';
import { useTheme } from './ThemeContext';

const ADMIN_BOOTSTRAP_EMAIL = 'info.anisulshuvo@gmail.com';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  preferences: UserPreferences | null;
  platformSettings: AdminPlatformSettings | null;
  customTools: AIToolDefinition[];
  authReady: boolean;
  isAdmin: boolean;
  isSuspended: boolean;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthState: () => Promise<void>;
  saveProfile: (displayName: string, photoURL?: string) => Promise<void>;
  savePreferences: (prefs: Omit<UserPreferences, 'userId' | 'updatedAt'>) => Promise<void>;
  reloadPlatformData: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [platformSettings, setPlatformSettings] = useState<AdminPlatformSettings | null>(null);
  const [customTools, setCustomTools] = useState<AIToolDefinition[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const { setTheme } = useTheme();

  const loadAccountState = useCallback(
    async (firebaseUser: User) => {
      const isBootstrapAdmin =
        Boolean(firebaseUser.emailVerified) &&
        firebaseUser.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

      const [{ profile: prof, preferences: prefs, isAdmin: adminFlag }, settings, tools] =
        await Promise.all([
          ensureUserProfileAndPreferences({
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            email: firebaseUser.email || '',
            photoURL: firebaseUser.photoURL || '',
            isBootstrapAdmin,
          }),
          fetchPlatformSettings(),
          fetchCustomTools(),
        ]);

      setProfile(prof);
      setPreferences(prefs);
      setIsAdmin(adminFlag);
      setPlatformSettings(settings);
      setCustomTools(tools);
      if (prefs.theme === 'dark' || prefs.theme === 'light') {
        setTheme(prefs.theme);
      }
    },
    [setTheme],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await loadAccountState(nextUser);
        } catch (err) {
          console.error('Error loading user profile:', err);
        }
      } else {
        setProfile(null);
        setPreferences(null);
        setIsAdmin(false);
        setPlatformSettings(null);
        setCustomTools([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadAccountState]);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithEmail = async (fullName: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: fullName.trim() });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email dispatch is best-effort
    }
    await loadAccountState(cred.user);
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const changePassword = async (newPassword: string) => {
    if (!auth.currentUser) throw new Error('No signed-in user.');
    await updatePassword(auth.currentUser, newPassword);
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('No signed-in user.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthState = async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    setUser({ ...auth.currentUser });
    await loadAccountState(auth.currentUser);
  };

  const saveProfile = async (displayName: string, photoURL?: string) => {
    if (!auth.currentUser) throw new Error('Not authenticated.');
    await updateProfile(auth.currentUser, {
      displayName,
      photoURL: photoURL || auth.currentUser.photoURL || undefined,
    });
    await updateUserProfileData(auth.currentUser.uid, {
      displayName,
      email: auth.currentUser.email || '',
      photoURL: photoURL ?? profile?.photoURL ?? '',
    });
    setProfile((prev) =>
      prev ? { ...prev, displayName, photoURL: photoURL ?? prev.photoURL } : prev,
    );
  };

  const savePreferences = async (prefs: Omit<UserPreferences, 'userId' | 'updatedAt'>) => {
    if (!auth.currentUser) throw new Error('Not authenticated.');
    await updateUserPreferencesData(auth.currentUser.uid, prefs);
    setPreferences({ ...prefs, userId: auth.currentUser.uid });
    setTheme(prefs.theme);
  };

  const reloadPlatformData = async () => {
    const [settings, tools] = await Promise.all([fetchPlatformSettings(), fetchCustomTools()]);
    setPlatformSettings(settings);
    setCustomTools(tools);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const isSuspended = profile?.status === 'suspended';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        preferences,
        platformSettings,
        customTools,
        authReady,
        isAdmin,
        isSuspended,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        requestPasswordReset,
        changePassword,
        resendVerificationEmail,
        refreshAuthState,
        saveProfile,
        savePreferences,
        reloadPlatformData,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
