import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  connectAuthEmulator,
  signInAnonymously,
  type User,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
  connectFirestoreEmulator,
  setLogLevel,
  doc,
  getDocFromServer,
  type Firestore,
  type FirestoreSettings,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined;

const resolvedFirebaseConfig = {
  apiKey: env?.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: env?.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: env?.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  storageBucket: env?.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId: env?.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
  appId: env?.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
  measurementId: env?.VITE_FIREBASE_MEASUREMENT_ID || firebaseConfig.measurementId,
};

export const app =
  getApps().length > 0 ? getApp() : initializeApp(resolvedFirebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

let pendingAnonymousAuth: Promise<User | null> | null = null;

/**
 * Memastikan sesi Firebase Auth aktif sebelum memasang listener atau operasi Firestore
 * pada akun login manual (tanpa menimpa sesi Google SSO yang sedang dipulihkan).
 */
export async function ensureFirebaseAuthSession(): Promise<User | null> {
  try {
    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
  } catch {
    // Abaikan jika authStateReady tidak tersedia pada runtime lama
  }

  if (auth.currentUser) {
    return auth.currentUser;
  }

  if (!pendingAnonymousAuth) {
    pendingAnonymousAuth = signInAnonymously(auth)
      .then((cred) => cred.user)
      .catch((err: unknown) => {
        const msg =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code?: unknown }).code || '')
            : err instanceof Error
              ? err.message
              : String(err);
        console.error('[Firebase Auth] signInAnonymously gagal:', msg, err);
        return null;
      })
      .finally(() => {
        pendingAnonymousAuth = null;
      });
  }

  return pendingAnonymousAuth;
}

// Hanya tampilkan log tingkat error agar warning retry WebChannel sementara tidak memicu alarm palsu
setLogLevel('error');

const configuredDatabaseId =
  env?.VITE_FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId;

const targetDatabaseId =
  configuredDatabaseId && configuredDatabaseId !== '(default)'
    ? configuredDatabaseId
    : undefined;

function createFirestoreInstance(): Firestore {
  try {
    const settings: FirestoreSettings & { useFetchStreams?: boolean } = {
      // Gunakan memoryLocalCache agar bebas dari error IndexedDB primary lease
      // ("Detected an update time that is in the future") saat terjadi perbedaan jam perangkat/tab.
      localCache: memoryLocalCache(),
      // Gunakan XHR HTTP Long Polling langsung agar bebas dari timeout 10 detik WebChannel
      // maupun abort error Fetch ReadableStream di balik proxy/Cloud Run/iframe.
      experimentalForceLongPolling: true,
      useFetchStreams: false,
      ignoreUndefinedProperties: true,
    };
    return initializeFirestore(app, settings, targetDatabaseId);
  } catch {
    return targetDatabaseId
      ? getFirestore(app, targetDatabaseId)
      : getFirestore(app);
  }
}

const dbInstance = createFirestoreInstance();

export const db = dbInstance;
export const firestore = dbInstance;

// Dukungan opsional Localhost Emulator saat flag VITE_USE_FIREBASE_EMULATOR=true
const useEmulator =
  typeof import.meta !== 'undefined' &&
  import.meta.env?.VITE_USE_FIREBASE_EMULATOR === 'true' &&
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

if (useEmulator) {
  try {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  } catch (err) {
    console.warn('[Firebase] Emulator connection skipped:', err);
  }
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
    console.error('Please check your Firebase configuration.');
    return false;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  try {
    await getDocFromServer(doc(db, 'events', 'healthcheck_ping'));
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes('the client is offline') ||
      message.includes('unavailable') ||
      message.includes('Failed to get document')
    ) {
      console.warn('[Firebase] Firestore beroperasi dalam mode offline / menunggu jaringan:', message);
    }
    return false;
  }
}
