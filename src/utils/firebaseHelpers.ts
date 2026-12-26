import type { UserIntent } from '../types/agro';

export type FirebaseRoleLabel = 'Buying' | 'Renting' | 'Selling' | 'Dealer';

export const ADMIN_EMAIL = 'saivardhan0016@gmail.com';

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export const REQUIRED_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export function isPlaceholderEnvValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes('PASTE_YOUR_') ||
    trimmed.includes('YOUR_API_KEY') ||
    trimmed.includes('YOUR_PROJECT_ID') ||
    trimmed === 'undefined'
  );
}

export function validateFirebaseEnvConfig(env: Record<string, string | undefined>): {
  isConfigured: boolean;
  missingKeys: string[];
} {
  const missingKeys = REQUIRED_FIREBASE_ENV_KEYS.filter((key) =>
    isPlaceholderEnvValue(env[key])
  );
  return {
    isConfigured: missingKeys.length === 0,
    missingKeys,
  };
}

export function mapIntentToRoleLabel(intent: UserIntent): FirebaseRoleLabel {
  switch (intent) {
    case 'buying':
      return 'Buying';
    case 'renting':
      return 'Renting';
    case 'selling_renting_out':
      return 'Selling';
    case 'dealer_wholesale':
      return 'Dealer';
  }
}

export function mapRoleLabelToIntent(role?: string | null): UserIntent {
  switch ((role || '').trim()) {
    case 'Buying':
    case 'buying':
      return 'buying';
    case 'Selling':
    case 'selling_renting_out':
      return 'selling_renting_out';
    case 'Dealer':
    case 'dealer_wholesale':
      return 'dealer_wholesale';
    case 'Renting':
    case 'renting':
    default:
      return 'renting';
  }
}

/**
 * Formats an Indian 10-digit mobile number strictly as "+91" + 10 digits with no spaces.
 * Returns null if the number is not a valid Indian mobile number (must start with 6-9).
 */
export function formatIndianE164Phone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  const tenDigits =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits;

  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return `+91${tenDigits}`;
}

export function mapFirebaseAuthError(err: unknown, currentHost?: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const fallbackMessage =
    err instanceof Error && err.message
      ? err.message
      : 'Authentication failed. Please try again.';

  const host = currentHost || (typeof window !== 'undefined' ? window.location.hostname : 'this domain');

  switch (code) {
    case 'auth/unauthorized-domain':
      return `This domain (${host}) is not authorized for Firebase sign-in. Open Firebase Console → Authentication → Settings → Authorized domains and add "${host}".`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and click "Continue with Google" again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing. Click "Continue with Google" to try again.';
    case 'auth/cancelled-popup-request':
      return 'A previous sign-in popup was still open. Please click "Continue with Google" again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in your Firebase project yet. Enable Google, Email/Password, and Phone in Firebase Console → Authentication → Sign-in method.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Double-check your credentials or create a new account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to the Sign In tab or reset your password.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-phone-number':
      return 'Invalid phone number format. Enter a valid 10-digit Indian mobile number (+91).';
    case 'auth/invalid-verification-code':
      return 'The 6-digit OTP code is incorrect. Please check the SMS and try again.';
    case 'auth/code-expired':
      return 'This OTP has expired. Click "Resend OTP" to request a fresh code.';
    case 'auth/captcha-check-failed':
    case 'auth/missing-client-identifier':
      return 'reCAPTCHA verification failed. Please retry sending the OTP and ensure this domain is added to Firebase Authorized domains.';
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts from this device. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Firebase. Check your internet connection and retry.';
    case 'auth/invalid-api-key':
      return 'Your Firebase API key (VITE_FIREBASE_API_KEY) is invalid. Verify your project config values.';
    default:
      return fallbackMessage;
  }
}
