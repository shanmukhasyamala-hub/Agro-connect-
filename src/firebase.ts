import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { validateFirebaseEnvConfig } from './utils/firebaseHelpers';

const rawEnv: Record<string, string | undefined> = {
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
};

const { isConfigured, missingKeys } = validateFirebaseEnvConfig(rawEnv);

export const isFirebaseConfigured = isConfigured;
export const missingFirebaseEnvKeys = missingKeys;

const firebaseConfig = {
  apiKey: rawEnv.VITE_FIREBASE_API_KEY || '',
  authDomain: rawEnv.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: rawEnv.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: rawEnv.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: rawEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: rawEnv.VITE_FIREBASE_APP_ID || '',
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.error('[Agro Connect] Firebase initialization failed:', err);
    app = null;
    auth = null;
    db = null;
  }
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export { app, auth, db };
