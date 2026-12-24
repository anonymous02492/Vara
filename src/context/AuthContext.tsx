import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, firebaseConfigMissing, googleProvider, isAdmin as checkIsAdmin } from '../firebase';
import {
  createUserProfile,
  deriveUsernameFromEmail,
  getUserProfile,
  isUsernameAvailable,
  isValidUsernameFormat,
  normalizeRole,
  normalizeUsername,
  resolveEmailByUsername,
  subscribeUserProfile,
  syncUserEmailVerified,
} from '../services/db';
import type { UserProfile, UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  userRole: UserRole;
  isUserAdmin: boolean;
  isEmailVerified: boolean;
  storeId: string | null;
  loading: boolean;
  authReady: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithIdentifier: (identifier: string, password: string) => Promise<void>;
  signupWithUsername: (username: string, email: string, password: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(!firebaseConfigMissing);
  const [authReady, setAuthReady] = useState<boolean>(firebaseConfigMissing);
  // Bumped whenever user.reload() refreshes emailVerified state
  const [verificationTick, setVerificationTick] = useState(0);

  const loadOrCreateProfile = useCallback(async (firebaseUser: User): Promise<UserProfile | null> => {
    try {
      const existing = await getUserProfile(firebaseUser.uid);
      if (existing) {
        // Keep Firestore emailVerified flag synced with Firebase Auth token once verified
        if (firebaseUser.emailVerified && !existing.emailVerified) {
          void syncUserEmailVerified(firebaseUser.uid, true).catch(() => {});
          return { ...existing, emailVerified: true };
        }
        return existing;
      }

      const email = (firebaseUser.email || '').toLowerCase();
      const generatedUsername = deriveUsernameFromEmail(email, firebaseUser.uid);
      const created = await createUserProfile({
        uid: firebaseUser.uid,
        username: generatedUsername,
        name: firebaseUser.displayName || generatedUsername,
        email,
        phone: firebaseUser.phoneNumber || '',
        emailVerified: firebaseUser.emailVerified,
      });
      return created;
    } catch (err) {
      console.error('Failed to load/create user profile:', err);
      const email = (firebaseUser.email || '').toLowerCase();
      return {
        uid: firebaseUser.uid,
        username: deriveUsernameFromEmail(email, firebaseUser.uid),
        name: firebaseUser.displayName || email.split('@')[0] || 'Vara Member',
        email,
        role: 'buyer',
        storeId: null,
        phone: firebaseUser.phoneNumber || '',
        emailVerified: firebaseUser.emailVerified,
      };
    }
  }, []);

  useEffect(() => {
    if (firebaseConfigMissing || !auth) {
      setLoading(false);
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setLoading(true);
        const userProf = await loadOrCreateProfile(firebaseUser);
        setProfile(userProf);
      } else {
        setProfile(null);
      }
      setLoading(false);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [loadOrCreateProfile]);

  // Real-time listener on users/{uid} so role promotions/demotions sync live across all devices
  useEffect(() => {
    if (firebaseConfigMissing || !user?.uid) return;
    const unsubscribe = subscribeUserProfile(
      user.uid,
      (liveProfile) => {
        if (!liveProfile) return;
        setProfile((prev) => {
          // Keep verified flag aligned with Firebase Auth token if Auth is already verified
          const nextVerified = user.emailVerified ? true : liveProfile.emailVerified;
          if (
            prev &&
            prev.uid === liveProfile.uid &&
            prev.role === liveProfile.role &&
            prev.storeId === liveProfile.storeId &&
            prev.name === liveProfile.name &&
            prev.phone === liveProfile.phone &&
            prev.emailVerified === nextVerified
          ) {
            return prev;
          }
          return {
            ...liveProfile,
            role: normalizeRole(liveProfile.role),
            emailVerified: nextVerified,
          };
        });
      },
      (error) => {
        console.error('Live user profile listener error:', error);
      }
    );

    return () => unsubscribe();
  }, [user?.uid, user?.emailVerified]);

  const loginWithGoogle = useCallback(async () => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await loadOrCreateProfile(cred.user);
    setProfile(prof);
  }, [loadOrCreateProfile]);

  const loginWithIdentifier = useCallback(
    async (identifier: string, password: string) => {
      if (!auth) throw new Error('Firebase is not configured.');
      const trimmed = identifier.trim();
      if (!trimmed) throw new Error('Enter your username or email address.');

      let resolvedEmail = trimmed.toLowerCase();
      if (!trimmed.includes('@')) {
        const lookup = await resolveEmailByUsername(trimmed);
        if (!lookup) {
          throw new Error(`No account found with username "@${normalizeUsername(trimmed)}".`);
        }
        resolvedEmail = lookup;
      }

      const cred = await signInWithEmailAndPassword(auth, resolvedEmail, password);
      const prof = await loadOrCreateProfile(cred.user);
      setProfile(prof);
    },
    [loadOrCreateProfile]
  );

  const signupWithUsername = useCallback(
    async (rawUsername: string, rawEmail: string, password: string) => {
      if (!auth) throw new Error('Firebase is not configured.');
      const username = normalizeUsername(rawUsername);
      const email = rawEmail.trim().toLowerCase();

      if (!isValidUsernameFormat(username)) {
        throw new Error(
          'Username must be 3–30 characters using lowercase letters, numbers, underscores, dots, or hyphens (no spaces).'
        );
      }
      if (!email.includes('@')) {
        throw new Error('Please enter a valid email address.');
      }
      if (password.length < 8) {
        throw new Error('Password must be at least 8 characters long.');
      }

      const available = await isUsernameAvailable(username);
      if (!available) {
        throw new Error(`Username "@${username}" is already taken. Try another one.`);
      }

      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: username });
      await sendEmailVerification(cred.user);

      // Always creates buyer role
      const created = await createUserProfile({
        uid: cred.user.uid,
        username,
        name: username,
        email,
        phone: '',
        emailVerified: false,
      });

      setUser(cred.user);
      setProfile(created);
    },
    []
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth?.currentUser) throw new Error('Sign in first to resend verification email.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    if (!auth?.currentUser) return false;
    await auth.currentUser.reload();
    const refreshedUser = auth.currentUser;
    // Force fresh ID token so Firestore rules immediately see email_verified == true
    if (refreshedUser.emailVerified) {
      await refreshedUser.getIdToken(true);
      await syncUserEmailVerified(refreshedUser.uid, true).catch(() => {});
      setProfile((prev) => (prev ? { ...prev, emailVerified: true } : prev));
    }
    setUser(refreshedUser);
    setVerificationTick((n) => n + 1);
    return refreshedUser.emailVerified;
  }, []);

  const logout = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    setProfile(null);
    setVerificationTick(0);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const prof = await loadOrCreateProfile(user);
    setProfile(prof);
  }, [user, loadOrCreateProfile]);

  const isEmailVerified = Boolean(user?.emailVerified && verificationTick >= 0);
  const normalizedRole: UserRole = normalizeRole(profile?.role);
  const isUserAdmin = checkIsAdmin(user) || (normalizedRole === 'admin' && isEmailVerified);
  const userRole: UserRole = isUserAdmin ? 'admin' : normalizedRole;
  const storeId: string | null = profile?.storeId ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        userRole,
        isUserAdmin,
        isEmailVerified,
        storeId,
        loading,
        authReady,
        loginWithGoogle,
        loginWithIdentifier,
        signupWithUsername,
        resendVerificationEmail,
        refreshVerificationStatus,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
