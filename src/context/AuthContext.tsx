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
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, firebaseConfigMissing, googleProvider } from '../firebase';
import { createUserProfile, getUserProfile } from '../services/db';
import type { UserProfile, UserRole } from '../types';

const DEV_ROLE_KEY = 'vara_dev_role_override';
const DEV_STORE_KEY = 'vara_dev_store_override';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  userRole: UserRole;
  actualRole: UserRole;
  storeId: string | null;
  loading: boolean;
  authReady: boolean;
  loginWithGoogle: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setDevRoleOverride: (role: UserRole | null, storeId?: string | null) => void;
  devRoleOverride: UserRole | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(!firebaseConfigMissing);
  const [authReady, setAuthReady] = useState<boolean>(firebaseConfigMissing);

  const [devRoleOverride, setDevRoleOverrideState] = useState<UserRole | null>(() => {
    try {
      const saved = sessionStorage.getItem(DEV_ROLE_KEY);
      if (saved === 'buyer' || saved === 'vendor' || saved === 'admin') return saved;
    } catch {
      // Ignore storage errors
    }
    return null;
  });

  const [devStoreOverride, setDevStoreOverrideState] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(DEV_STORE_KEY) || null;
    } catch {
      return null;
    }
  });

  const loadOrCreateProfile = useCallback(async (firebaseUser: User): Promise<UserProfile | null> => {
    try {
      const existing = await getUserProfile(firebaseUser.uid);
      if (existing) {
        return existing;
      }
      const created = await createUserProfile({
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Campus Shopper',
        email: firebaseUser.email || '',
        phone: firebaseUser.phoneNumber || '',
      });
      return created;
    } catch (err) {
      console.error('Failed to load/create user profile:', err);
      const fallbackRole: UserRole =
        firebaseUser.email?.toLowerCase() === 'iadebiyi92@gmail.com' ? 'admin' : 'buyer';
      return {
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Campus Shopper',
        email: firebaseUser.email || '',
        role: fallbackRole,
        storeId: null,
        phone: firebaseUser.phoneNumber || '',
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

  const loginWithGoogle = useCallback(async () => {
    if (!auth) throw new Error('Firebase is not configured.');
    const cred = await signInWithPopup(auth, googleProvider);
    const prof = await loadOrCreateProfile(cred.user);
    setProfile(prof);
  }, [loadOrCreateProfile]);

  const login = useCallback(
    async (email: string, password: string) => {
      if (!auth) throw new Error('Firebase is not configured.');
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const prof = await loadOrCreateProfile(cred.user);
      setProfile(prof);
    },
    [loadOrCreateProfile]
  );

  const signup = useCallback(
    async (name: string, email: string, password: string, phone = '') => {
      if (!auth) throw new Error('Firebase is not configured.');
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      const created = await createUserProfile({
        uid: cred.user.uid,
        name: name.trim() || email.split('@')[0],
        email: email.trim(),
        phone: phone.trim(),
      });
      setProfile(created);
    },
    []
  );

  const logout = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    setProfile(null);
    setDevRoleOverrideState(null);
    setDevStoreOverrideState(null);
    try {
      sessionStorage.removeItem(DEV_ROLE_KEY);
      sessionStorage.removeItem(DEV_STORE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const prof = await loadOrCreateProfile(user);
    setProfile(prof);
  }, [user, loadOrCreateProfile]);

  const setDevRoleOverride = useCallback((role: UserRole | null, nextStoreId?: string | null) => {
    setDevRoleOverrideState(role);
    const resolvedStore =
      role === 'vendor' ? nextStoreId || 'store-gadgets' : role === null ? null : null;
    setDevStoreOverrideState(resolvedStore);
    try {
      if (role) {
        sessionStorage.setItem(DEV_ROLE_KEY, role);
      } else {
        sessionStorage.removeItem(DEV_ROLE_KEY);
      }
      if (resolvedStore) {
        sessionStorage.setItem(DEV_STORE_KEY, resolvedStore);
      } else {
        sessionStorage.removeItem(DEV_STORE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const actualRole: UserRole =
    profile?.role ||
    (user?.email?.toLowerCase() === 'iadebiyi92@gmail.com' ? 'admin' : 'buyer');

  const userRole: UserRole = devRoleOverride || actualRole;

  const storeId: string | null =
    devRoleOverride === 'vendor'
      ? devStoreOverride || profile?.storeId || 'store-gadgets'
      : profile?.storeId ?? (userRole === 'vendor' ? 'store-gadgets' : null);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        userRole,
        actualRole,
        storeId,
        loading,
        authReady,
        loginWithGoogle,
        login,
        signup,
        logout,
        refreshProfile,
        setDevRoleOverride,
        devRoleOverride,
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
