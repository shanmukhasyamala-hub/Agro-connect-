import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { isPlaceholderEnvValue, validateFirebaseEnvConfig } from './utils/firebaseHelpers';

const FALLBACK_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBbrgwdcwOU56v_HDzOcyUfhCGAifL6o48',
  authDomain: 'agro-connect-68954.firebaseapp.com',
  projectId: 'agro-connect-68954',
  storageBucket: 'agro-connect-68954.firebasestorage.app',
  messagingSenderId: '710044603539',
  appId: '1:710044603539:web:800fbf858458f6b775a966',
  measurementId: 'G-V4RWQ885R9',
};

function resolveEnvOrFallback(envValue: string | undefined, fallbackValue: string): string {
  return !isPlaceholderEnvValue(envValue) && envValue ? envValue.trim() : fallbackValue;
}

const viteEnv: Record<string, string | undefined> =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

const resolvedEnv: Record<string, string | undefined> = {
  VITE_FIREBASE_API_KEY: resolveEnvOrFallback(
    viteEnv.VITE_FIREBASE_API_KEY,
    FALLBACK_FIREBASE_CONFIG.apiKey
  ),
  VITE_FIREBASE_AUTH_DOMAIN: resolveEnvOrFallback(
    viteEnv.VITE_FIREBASE_AUTH_DOMAIN,
    FALLBACK_FIREBASE_CONFIG.authDomain
  ),
  VITE_FIREBASE_PROJECT_ID: resolveEnvOrFallback(
    viteEnv.VITE_FIREBASE_PROJECT_ID,
    FALLBACK_FIREBASE_CONFIG.projectId
  ),
  VITE_FIREBASE_STORAGE_BUCKET: resolveEnvOrFallback(
    viteEnv.VITE_FIREBASE_STORAGE_BUCKET,
    FALLBACK_FIREBASE_CONFIG.storageBucket
  ),
  VITE_FIREBASE_MESSAGING_SENDER_ID: resolveEnvOrFallback(
    viteEnv.VITE_FIREBASE_MESSAGING_SENDER_ID,
    FALLBACK_FIREBASE_CONFIG.messagingSenderId
  ),
  VITE_FIREBASE_APP_ID: resolveEnvOrFallback(
    viteEnv.VITE_FIREBASE_APP_ID,
    FALLBACK_FIREBASE_CONFIG.appId
  ),
};

const { isConfigured, missingKeys } = validateFirebaseEnvConfig(resolvedEnv);

export const isFirebaseConfigured = isConfigured;
export const missingFirebaseEnvKeys = missingKeys;

const firebaseConfig = {
  apiKey: resolvedEnv.VITE_FIREBASE_API_KEY || FALLBACK_FIREBASE_CONFIG.apiKey,
  authDomain: resolvedEnv.VITE_FIREBASE_AUTH_DOMAIN || FALLBACK_FIREBASE_CONFIG.authDomain,
  projectId: resolvedEnv.VITE_FIREBASE_PROJECT_ID || FALLBACK_FIREBASE_CONFIG.projectId,
  storageBucket:
    resolvedEnv.VITE_FIREBASE_STORAGE_BUCKET || FALLBACK_FIREBASE_CONFIG.storageBucket,
  messagingSenderId:
    resolvedEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || FALLBACK_FIREBASE_CONFIG.messagingSenderId,
  appId: resolvedEnv.VITE_FIREBASE_APP_ID || FALLBACK_FIREBASE_CONFIG.appId,
  measurementId: resolveEnvOrFallback(
    viteEnv.VITE_FIREBASE_MEASUREMENT_ID,
    FALLBACK_FIREBASE_CONFIG.measurementId
  ),
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
  } catch (err) {
    console.error('[Agro Connect] Firebase initialization failed:', err);
    app = null;
    auth = null;
    db = null;
    storage = null;
  }
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export { app, auth, db, storage };
