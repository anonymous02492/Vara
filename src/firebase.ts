import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import appletConfig from '../firebase-applet-config.json';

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
  errorCode?: string | null;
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

// Resolve configuration from Vite env vars first, falling back to provisioned firebase-applet-config.json
const resolvedConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletConfig?.apiKey || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig?.authDomain || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || appletConfig?.projectId || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig?.storageBucket || '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletConfig?.messagingSenderId || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletConfig?.appId || '',
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_DATABASE_ID || appletConfig?.firestoreDatabaseId || '',
};

export const firebaseConfigMissing = !resolvedConfig.apiKey || !resolvedConfig.projectId;

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (!firebaseConfigMissing) {
  app = getApps().length > 0 ? getApp() : initializeApp(resolvedConfig);
  authInstance = getAuth(app);
  const databaseId = resolvedConfig.firestoreDatabaseId || undefined;
  try {
    // Force HTTPS long-polling so Firestore stays connected reliably inside iframe/proxy sandboxes
    dbInstance = initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      databaseId
    );
  } catch {
    // Fallback if Firestore was already initialized for this app instance
    dbInstance = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  }
}

export const auth = authInstance as Auth;
export const db = dbInstance as Firestore;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = 'iadebiyi92@gmail.com';

export function isAdmin(
  user: { email?: string | null; emailVerified?: boolean | null } | null | undefined
): boolean {
  return (
    user?.email?.toLowerCase() === ADMIN_EMAIL &&
    user?.emailVerified === true
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = authInstance?.currentUser ?? null;
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    errorCode: rawCode || null,
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFriendlyErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (!error) return fallback;
  const raw = error instanceof Error ? error.message : String(error);

  let parsedMessage = raw;
  let parsedCode: string | null =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : null;
  let parsedPath: string | null = null;
  let parsedOp: string | null = null;

  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      if (parsed?.error) parsedMessage = parsed.error;
      if (parsed?.errorCode) parsedCode = parsed.errorCode;
      if (parsed?.path) parsedPath = parsed.path;
      if (parsed?.operationType) parsedOp = parsed.operationType;
    } catch {
      // Ignore JSON parse errors and inspect raw string
    }
  }

  const lower = parsedMessage.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    const codeLabel = parsedCode || 'permission-denied';
    const pathLabel = parsedPath ? ` at ${parsedOp ? `${parsedOp} ` : ''}${parsedPath}` : '';
    console.error('[Permission Denied Diagnostic]', {
      errorCode: codeLabel,
      errorMessage: parsedMessage,
      path: parsedPath,
      operationType: parsedOp,
      'auth.currentUser?.uid': authInstance?.currentUser?.uid ?? null,
      'auth.currentUser?.email': authInstance?.currentUser?.email ?? null,
      'auth.currentUser?.emailVerified': authInstance?.currentUser?.emailVerified ?? null,
      rawError: error,
    });
    return `Permission denied (${codeLabel})${pathLabel}: ${parsedMessage}`;
  }
  if (lower.includes('quota exceeded')) {
    return 'Daily database quota reached. Quota resets daily at midnight Pacific.';
  }
  if (lower.includes('client is offline') || lower.includes('unavailable')) {
    return 'Unable to reach the database right now. Check your connection and try again.';
  }
  if (lower.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing.';
  }
  if (lower.includes('auth/popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups and retry.';
  }
  if (lower.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled in Firebase Console. Use Google Sign-In instead, or enable Email/Password under Authentication > Sign-in method.';
  }
  if (lower.includes('auth/invalid-credential') || lower.includes('auth/wrong-password')) {
    return 'Invalid email or password. Please check your details and try again.';
  }
  if (lower.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (lower.includes('auth/user-not-found')) {
    return 'No account found for this email address.';
  }
  return parsedMessage || fallback;
}

// Startup connection check (read-only ping)
async function testConnection() {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn(
        'Firestore is temporarily unreachable. Retrying automatically when connectivity resumes.'
      );
    }
  }
}

void testConnection();
