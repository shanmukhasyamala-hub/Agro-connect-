import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
  missingFirebaseEnvKeys,
} from '../firebase';
import type { UserIntent, UserProfile } from '../types/agro';
import { resolveIntentRoute } from '../utils/agroLogic';
import {
  formatIndianE164Phone,
  isAuthorizedAdminEmail,
  mapFirebaseAuthError,
  mapIntentToRoleLabel,
  mapRoleLabelToIntent,
  type FirebaseRoleLabel,
} from '../utils/firebaseHelpers';
import { normalizeDisplayName } from '../utils/adminEditLogic';

const PENDING_INTENT_STORAGE_KEY = 'agro_connect_pending_intent';

function readStoredIntent(): UserIntent {
  try {
    const raw = window.localStorage.getItem(PENDING_INTENT_STORAGE_KEY);
    if (
      raw === 'buying' ||
      raw === 'renting' ||
      raw === 'selling_renting_out' ||
      raw === 'dealer_wholesale'
    ) {
      return raw;
    }
  } catch {
    // Ignore storage access failures in private/iframe contexts
  }
  return 'renting';
}

function writeStoredIntent(intent: UserIntent): void {
  try {
    window.localStorage.setItem(PENDING_INTENT_STORAGE_KEY, intent);
  } catch {
    // Ignore storage access failures
  }
}

function buildUserProfileFromFirebase(
  fbUser: FirebaseUser,
  intent: UserIntent,
  roleLabel: FirebaseRoleLabel,
  firestoreData?: Record<string, unknown>
): UserProfile {
  const route = resolveIntentRoute(intent);
  const providerId = fbUser.providerData[0]?.providerId || '';
  const authProvider: UserProfile['authProvider'] = providerId.includes('google')
    ? 'google'
    : providerId.includes('phone')
      ? 'phone'
      : 'email';

  const rawDisplayName =
    (typeof firestoreData?.displayName === 'string' && firestoreData.displayName.trim()) ||
    fbUser.displayName ||
    (fbUser.email ? fbUser.email.split('@')[0] : '') ||
    fbUser.phoneNumber ||
    'Agro Connect Member';
  const displayName = normalizeDisplayName(rawDisplayName) || 'Agro Connect Member';

  return {
    id: fbUser.uid,
    name: displayName,
    role: route.role,
    intent,
    firebaseRole: roleLabel,
    authProvider,
    email: fbUser.email || (typeof firestoreData?.email === 'string' ? firestoreData.email : undefined),
    photoURL: fbUser.photoURL || undefined,
    phone:
      fbUser.phoneNumber ||
      (typeof firestoreData?.phoneNumber === 'string' ? firestoreData.phoneNumber : '+91 98480 00000'),
    village:
      typeof firestoreData?.village === 'string' && firestoreData.village.trim()
        ? firestoreData.village
        : 'Chinnakodur',
    mandal:
      typeof firestoreData?.mandal === 'string' && firestoreData.mandal.trim()
        ? firestoreData.mandal
        : 'Siddipet Mandal',
    district:
      typeof firestoreData?.district === 'string' && firestoreData.district.trim()
        ? firestoreData.district
        : 'Siddipet',
    verified: true,
    rating: 4.9,
    completedCount: 0,
  };
}

export interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authLoading: boolean;
  isFirebaseConfigured: boolean;
  missingFirebaseEnvKeys: string[];
  firestoreSyncWarning: string | null;
  pendingIntent: UserIntent;
  setPendingIntent: (intent: UserIntent) => void;
  signInWithGoogle: (intent: UserIntent) => Promise<UserProfile>;
  signInWithEmail: (email: string, password: string, intent: UserIntent) => Promise<UserProfile>;
  signInAdminWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    displayName: string,
    email: string,
    password: string,
    intent: UserIntent
  ) => Promise<UserProfile>;
  sendPasswordReset: (email: string) => Promise<void>;
  sendPhoneOtp: (rawPhone: string, containerId: string) => Promise<ConfirmationResult>;
  confirmPhoneOtp: (
    confirmationResult: ConfirmationResult,
    otp: string,
    displayName: string,
    intent: UserIntent
  ) => Promise<UserProfile>;
  resetRecaptcha: () => void;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured && Boolean(auth));
  const [firestoreSyncWarning, setFirestoreSyncWarning] = useState<string | null>(null);
  const [pendingIntent, setPendingIntentState] = useState<UserIntent>(() => readStoredIntent());

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerIdRef = useRef<string | null>(null);

  const setPendingIntent = useCallback((intent: UserIntent) => {
    setPendingIntentState(intent);
    writeStoredIntent(intent);
  }, []);

  const resetRecaptcha = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore clear errors if DOM node was already unmounted
      }
      recaptchaVerifierRef.current = null;
    }
    if (recaptchaContainerIdRef.current && typeof document !== 'undefined') {
      const el = document.getElementById(recaptchaContainerIdRef.current);
      if (el) el.innerHTML = '';
    }
  }, []);

  const persistUserToFirestore = useCallback(
    async (
      fbUser: FirebaseUser,
      intent: UserIntent,
      overrideDisplayName?: string
    ): Promise<UserProfile> => {
      const roleLabel = mapIntentToRoleLabel(intent);
      const rawDisplayName =
        overrideDisplayName?.trim() ||
        fbUser.displayName ||
        (fbUser.email ? fbUser.email.split('@')[0] : '') ||
        fbUser.phoneNumber ||
        'Agro Connect Member';
      const displayName = normalizeDisplayName(rawDisplayName) || 'Agro Connect Member';

      const payload = {
        uid: fbUser.uid,
        displayName,
        email: fbUser.email ?? null,
        phoneNumber: fbUser.phoneNumber ?? null,
        role: roleLabel,
        intent,
        photoURL: fbUser.photoURL ?? null,
        updatedAt: serverTimestamp(),
      };

      setFirestoreSyncWarning(null);
      if (db) {
        try {
          await setDoc(doc(db, 'users', fbUser.uid), payload, { merge: true });
        } catch (err) {
          console.warn('[Agro Connect] Firestore profile write failed:', err);
          setFirestoreSyncWarning(
            'Signed in, but saving profile to Firestore users/{uid} was blocked by Firestore rules.'
          );
        }
      }

      const nextProfile = buildUserProfileFromFirebase(fbUser, intent, roleLabel, {
        displayName,
        email: fbUser.email,
        phoneNumber: fbUser.phoneNumber,
      });
      setProfile(nextProfile);
      return nextProfile;
    },
    []
  );

  // Persist login state across page refreshes via onAuthStateChanged
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    let settled = false;
    const safetyTimer = window.setTimeout(() => {
      if (!settled) {
        setAuthLoading(false);
      }
    }, 1500);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      settled = true;
      window.clearTimeout(safetyTimer);
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setAuthLoading(false);
        return;
      }

      const storedIntent = readStoredIntent();
      let resolvedIntent = storedIntent;
      let resolvedRoleLabel = mapIntentToRoleLabel(storedIntent);
      let fsData: Record<string, unknown> | undefined;

      if (db) {
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) {
            fsData = snap.data() as Record<string, unknown>;
            const savedRole = typeof fsData.role === 'string' ? fsData.role : null;
            if (savedRole) {
              resolvedIntent = mapRoleLabelToIntent(savedRole);
              resolvedRoleLabel = mapIntentToRoleLabel(resolvedIntent);
              setPendingIntentState(resolvedIntent);
              writeStoredIntent(resolvedIntent);
            }
          }
        } catch (err) {
          console.warn('[Agro Connect] Could not read Firestore user profile:', err);
        }
      }

      setProfile(buildUserProfileFromFirebase(user, resolvedIntent, resolvedRoleLabel, fsData));
      setAuthLoading(false);
    });

    return () => {
      window.clearTimeout(safetyTimer);
      unsubscribe();
      resetRecaptcha();
    };
  }, [resetRecaptcha]);

  const ensureConfiguredAuth = () => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        `Firebase is not configured yet. Add your VITE_FIREBASE_* keys (${missingFirebaseEnvKeys.join(', ')}) to enable live sign-in.`
      );
    }
    return auth;
  };

  // 1. Google Sign-In — called directly inside button onClick handler
  const signInWithGoogle = useCallback(
    async (intent: UserIntent): Promise<UserProfile> => {
      const firebaseAuth = ensureConfiguredAuth();
      setPendingIntent(intent);
      try {
        const result = await signInWithPopup(firebaseAuth, googleProvider);
        return await persistUserToFirestore(result.user, intent);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [persistUserToFirestore, setPendingIntent]
  );

  // 2a. Email & Password Sign-In
  const signInWithEmail = useCallback(
    async (email: string, password: string, intent: UserIntent): Promise<UserProfile> => {
      const firebaseAuth = ensureConfiguredAuth();
      setPendingIntent(intent);
      try {
        const result = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
        return await persistUserToFirestore(result.user, intent);
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [persistUserToFirestore, setPendingIntent]
  );

  // 2a-admin. Admin-only Firebase Email & Password Sign-In (no hardcoded passwords)
  const signInAdminWithEmail = useCallback(
    async (email: string, password: string): Promise<void> => {
      const firebaseAuth = ensureConfiguredAuth();
      const trimmedEmail = email.trim();
      try {
        const result = await signInWithEmailAndPassword(firebaseAuth, trimmedEmail, password);
        if (!isAuthorizedAdminEmail(result.user.email)) {
          throw new Error(
            'Access denied: this Firebase account does not have Agro Connect administrator permissions.'
          );
        }
      } catch (err) {
        if (err instanceof Error && err.message.startsWith('Access denied:')) {
          throw err;
        }
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    []
  );

  // 2b. Email & Password Create Account
  const signUpWithEmail = useCallback(
    async (
      displayName: string,
      email: string,
      password: string,
      intent: UserIntent
    ): Promise<UserProfile> => {
      const firebaseAuth = ensureConfiguredAuth();
      setPendingIntent(intent);
      try {
        const result = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(result.user, { displayName: displayName.trim() });
        }
        return await persistUserToFirestore(result.user, intent, displayName.trim());
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [persistUserToFirestore, setPendingIntent]
  );

  // 2c. Forgot Password Reset Email
  const sendPasswordReset = useCallback(async (email: string): Promise<void> => {
    const firebaseAuth = ensureConfiguredAuth();
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  // 3a. Phone Number (OTP) — Invisible RecaptchaVerifier with clean reset on retry
  const sendPhoneOtp = useCallback(
    async (rawPhone: string, containerId: string): Promise<ConfirmationResult> => {
      const firebaseAuth = ensureConfiguredAuth();
      const formattedPhone = formatIndianE164Phone(rawPhone);
      if (!formattedPhone) {
        throw new Error('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      }

      // Always clear any existing RecaptchaVerifier before rendering again
      resetRecaptcha();
      recaptchaContainerIdRef.current = containerId;
      const container = typeof document !== 'undefined' ? document.getElementById(containerId) : null;
      if (!container) {
        throw new Error('reCAPTCHA container is not mounted. Close and reopen the sign-in modal.');
      }
      container.innerHTML = '';

      try {
        const verifier = new RecaptchaVerifier(firebaseAuth, containerId, {
          size: 'invisible',
          'expired-callback': () => {
            resetRecaptcha();
          },
        });
        recaptchaVerifierRef.current = verifier;
        const confirmation = await signInWithPhoneNumber(firebaseAuth, formattedPhone, verifier);
        return confirmation;
      } catch (err) {
        resetRecaptcha();
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [resetRecaptcha]
  );

  // 3b. Confirm 6-Digit Phone OTP
  const confirmPhoneOtp = useCallback(
    async (
      confirmationResult: ConfirmationResult,
      otp: string,
      displayName: string,
      intent: UserIntent
    ): Promise<UserProfile> => {
      setPendingIntent(intent);
      try {
        const result = await confirmationResult.confirm(otp.trim());
        if (displayName.trim()) {
          await updateProfile(result.user, { displayName: displayName.trim() });
        }
        resetRecaptcha();
        return await persistUserToFirestore(result.user, intent, displayName.trim());
      } catch (err) {
        throw new Error(mapFirebaseAuthError(err));
      }
    },
    [persistUserToFirestore, resetRecaptcha, setPendingIntent]
  );

  const signOutUser = useCallback(async () => {
    resetRecaptcha();
    if (auth) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setProfile(null);
  }, [resetRecaptcha]);

  const isAdmin = isAuthorizedAdminEmail(firebaseUser?.email);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        isAdmin,
        authLoading,
        isFirebaseConfigured,
        missingFirebaseEnvKeys,
        firestoreSyncWarning,
        pendingIntent,
        setPendingIntent,
        signInWithGoogle,
        signInWithEmail,
        signInAdminWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        sendPhoneOtp,
        confirmPhoneOtp,
        resetRecaptcha,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
