import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShoppingCart,
  Tractor,
  X,
} from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { AgroLogo } from './AgroLogo';
import { useAuth } from '../context/AuthContext';
import type { UserIntent, UserProfile } from '../types/agro';
import { formatIndianE164Phone, mapIntentToRoleLabel } from '../utils/firebaseHelpers';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserProfile, intent: UserIntent) => void;
}

const RECAPTCHA_CONTAINER_ID = 'recaptcha-container';

const INTENT_OPTIONS: {
  id: UserIntent;
  title: string;
  roleTag: string;
  subtitle: string;
  destination: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'buying',
    title: 'Buying',
    roleTag: 'Buying',
    subtitle: 'Seeds, fertilizers, crop protection, organic inputs & farm machinery',
    destination: 'Takes you to Verified Seeds & Agri-Inputs',
    icon: ShoppingCart,
  },
  {
    id: 'renting',
    title: 'Renting (Taking on Rent)',
    roleTag: 'Renting',
    subtitle: 'Book verified nearby tractors, harvesters, rotavators & implements',
    destination: 'Takes you to Interactive Mandal Equipment Map',
    icon: Tractor,
  },
  {
    id: 'selling_renting_out',
    title: 'Selling / Renting Out',
    roleTag: 'Selling',
    subtitle: 'List your tractor or implements for local bookings with RC verification',
    destination: 'Takes you to Tractor Owner 4-Step Onboarding',
    icon: KeyRound,
  },
  {
    id: 'dealer_wholesale',
    title: 'Dealer / Wholesale Partner',
    roleTag: 'Dealer',
    subtitle: 'FPOs, agri-input retailers, equipment dealers & B2B bulk distribution',
    destination: 'Takes you to Wholesale & Distribution Portal',
    icon: Building2,
  },
];

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
}) => {
  const {
    isFirebaseConfigured,
    missingFirebaseEnvKeys,
    pendingIntent,
    setPendingIntent,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    sendPhoneOtp,
    confirmPhoneOtp,
    resetRecaptcha,
  } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [intent, setIntent] = useState<UserIntent>(pendingIntent);
  const [authMethod, setAuthMethod] = useState<'phone' | 'email'>('phone');

  // Phone OTP State
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneName, setPhoneName] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);

  // Email & Password State
  const [emailTab, setEmailTab] = useState<'signin' | 'signup'>('signin');
  const [emailName, setEmailName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [sendingReset, setSendingReset] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setIntent(pendingIntent);
  }, [pendingIntent]);

  useEffect(() => {
    if (!open) {
      resetRecaptcha();
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleModalClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, resetRecaptcha]);

  const handleModalClose = () => {
    resetRecaptcha();
    setConfirmationResult(null);
    setOtpCode('');
    setError('');
    setResetMessage('');
    onClose();
  };

  if (!open) return null;

  const selectedIntentMeta = INTENT_OPTIONS.find((o) => o.id === intent) || INTENT_OPTIONS[1];

  const handleSelectIntent = (nextIntent: UserIntent) => {
    setIntent(nextIntent);
    setPendingIntent(nextIntent);
  };

  const handleContinueToStep2 = () => {
    setPendingIntent(intent);
    setError('');
    setResetMessage('');
    setStep(2);
  };

  // 1. Google Sign-In: invoked directly in button onClick to avoid popup blockers
  const handleGoogleClick = () => {
    setError('');
    setResetMessage('');
    setPendingIntent(intent);
    setSubmitting(true);

    signInWithGoogle(intent)
      .then((userProfile) => {
        onAuthenticated(userProfile, intent);
        setStep(1);
        handleModalClose();
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  // 2a. Phone OTP Send
  const handleSendOtp = async () => {
    setError('');
    setResetMessage('');
    const formatted = formatIndianE164Phone(phoneInput);
    if (!formatted) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    setPendingIntent(intent);
    setSendingOtp(true);
    try {
      const confirmation = await sendPhoneOtp(phoneInput, RECAPTCHA_CONTAINER_ID);
      setConfirmationResult(confirmation);
      setOtpCode('');
    } catch (err: unknown) {
      setConfirmationResult(null);
      setError(err instanceof Error ? err.message : 'Could not send OTP SMS.');
    } finally {
      setSendingOtp(false);
    }
  };

  // 2b. Phone OTP Confirm
  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!confirmationResult) {
      setError('Request an SMS OTP first before verifying.');
      return;
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit SMS verification code sent to your phone.');
      return;
    }
    setSubmitting(true);
    try {
      const userProfile = await confirmPhoneOtp(
        confirmationResult,
        otpCode.trim(),
        phoneName.trim(),
        intent
      );
      onAuthenticated(userProfile, intent);
      setStep(1);
      handleModalClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  // 3a. Email & Password Sign-In / Sign-Up
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');

    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (emailTab === 'signup' && emailName.trim().length < 2) {
      setError('Enter your full name to create your Agro Connect account.');
      return;
    }

    setPendingIntent(intent);
    setSubmitting(true);
    try {
      const userProfile =
        emailTab === 'signin'
          ? await signInWithEmail(email, password, intent)
          : await signUpWithEmail(emailName, email, password, intent);
      onAuthenticated(userProfile, intent);
      setStep(1);
      handleModalClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Email authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  // 3b. Forgot Password Reset Email
  const handleForgotPassword = async () => {
    setError('');
    setResetMessage('');
    if (!email.trim() || !email.includes('@')) {
      setError('Enter your email address above first so we can send a password reset link.');
      return;
    }
    setSendingReset(true);
    try {
      await sendPasswordReset(email);
      setResetMessage(
        `Password reset email sent to ${email.trim()}. Check your inbox and spam folder.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#143A28]/40 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Sign In or Register on Agro Connect"
    >
      <div className="absolute inset-0" onClick={handleModalClose} aria-hidden="true" />

      <div className="relative w-full max-w-xl bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden my-auto">
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center justify-between">
          <AgroLogo compact />
          <div className="flex items-center gap-3">
            <span className="text-[12px] font-mono font-medium text-[#55635B]">
              Step {step} of 2
            </span>
            <button
              type="button"
              onClick={handleModalClose}
              aria-label="Close sign in dialog"
              className="w-8 h-8 rounded-lg border border-[#E5E3DC] bg-white text-[#143A28] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Invisible Firebase Phone Auth reCAPTCHA Mount Point */}
        <div id={RECAPTCHA_CONTAINER_ID} data-testid="recaptcha-container" />

        {/* STEP 1: PRE-SIGN-IN INTENT SELECTOR */}
        {step === 1 && (
          <div className="p-6 sm:p-7 space-y-5" data-testid="auth-step-1">
            <div>
              <h2 className="text-[22px] font-bold text-[#143A28] tracking-[-0.02em]">
                What brings you to Agro Connect?
              </h2>
              <p className="text-[13.5px] text-[#55635B] mt-1">
                Choose your primary goal so we save your role and take you directly to the right section after sign-in.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INTENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = intent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`intent-card-${opt.id}`}
                    onClick={() => handleSelectIntent(opt.id)}
                    className={`text-left p-4 rounded-[10px] border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                      active
                        ? 'bg-[#FAF9F5] border-[#143A28]'
                        : 'bg-white border-[#E5E3DC] hover:border-[#2D5A43]/60 hover:bg-[#FAF9F5]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                          active
                            ? 'bg-[#143A28] text-white'
                            : 'bg-[#EFECE3] text-[#143A28]'
                        }`}
                      >
                        <Icon className="w-4.5 h-4.5" />
                      </span>
                      {active && (
                        <CheckCircle2 className="w-4.5 h-4.5 text-[#143A28] shrink-0" />
                      )}
                    </div>
                    <div>
                      <p className="text-[14.5px] font-bold text-[#143A28]">{opt.title}</p>
                      <p className="text-[12px] text-[#55635B] leading-snug mt-0.5">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#EFECE4]">
              <span className="text-[12px] text-[#55635B]">
                {selectedIntentMeta.destination}
              </span>
              <button
                type="button"
                data-testid="auth-continue-step2"
                onClick={handleContinueToStep2}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                Continue to Sign In
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: REAL FIREBASE MULTI-METHOD AUTHENTICATION */}
        {step === 2 && (
          <div className="p-6 sm:p-7 space-y-5" data-testid="auth-step-2">
            <div className="flex items-center justify-between gap-3 bg-[#FAF9F5] border border-[#E5E3DC] rounded-lg px-3.5 py-2.5">
              <div className="text-[12.5px] text-[#2B3A32]">
                Selected role:{' '}
                <strong className="text-[#143A28]">
                  {selectedIntentMeta.title} ({mapIntentToRoleLabel(intent)})
                </strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetRecaptcha();
                  setConfirmationResult(null);
                  setError('');
                  setStep(1);
                }}
                className="text-[12px] font-semibold text-[#2D5A43] hover:text-[#143A28] inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change
              </button>
            </div>

            {/* Clean Missing Config Validation Notice (never crashes silently) */}
            {!isFirebaseConfigured && (
              <div
                role="status"
                data-testid="firebase-config-warning"
                className="p-3.5 rounded-lg bg-[#FEF9EC] border border-[#E7C97E] text-[#6E4D08] text-[12.5px] flex items-start gap-2.5 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-[#B57E14] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#573C05]">
                    Firebase environment keys required to complete live sign-in
                  </p>
                  <p className="mt-0.5">
                    Add your Firebase project values for{' '}
                    <span className="font-mono text-[11.5px]">
                      {missingFirebaseEnvKeys.join(', ')}
                    </span>{' '}
                    in your environment secrets, then reload the app.
                  </p>
                </div>
              </div>
            )}

            {/* 1. Continue with Google */}
            <button
              type="button"
              disabled={submitting}
              data-testid="auth-google-btn"
              onClick={handleGoogleClick}
              className="w-full py-2.5 px-4 rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#FAF9F5] hover:border-[#143A28] text-[14px] font-semibold text-[#1A241E] inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4.5 h-4.5 animate-spin text-[#143A28]" />
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.28A7.21 7.21 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.38l4.01-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.26 6.62l4.01 3.1C6.22 6.86 8.87 4.75 12 4.75z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[#E5E3DC]" />
              <span className="text-[11.5px] text-[#6B7870] uppercase tracking-[0.08em]">
                or sign in with phone / email
              </span>
              <div className="flex-1 h-px bg-[#E5E3DC]" />
            </div>

            {/* Method Toggle: Phone OTP vs Email & Password */}
            <div className="grid grid-cols-2 gap-1.5 bg-[#F2F0E8] p-1 rounded-lg border border-[#E5E3DC]">
              <button
                type="button"
                data-testid="auth-tab-phone"
                onClick={() => {
                  setError('');
                  setResetMessage('');
                  setAuthMethod('phone');
                }}
                className={`py-2 rounded-md text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMethod === 'phone'
                    ? 'bg-white text-[#143A28] border border-[#E5E3DC]'
                    : 'text-[#55635B]'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                Phone Number (OTP)
              </button>
              <button
                type="button"
                data-testid="auth-tab-email"
                onClick={() => {
                  setError('');
                  setResetMessage('');
                  setAuthMethod('email');
                }}
                className={`py-2 rounded-md text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMethod === 'email'
                    ? 'bg-white text-[#143A28] border border-[#E5E3DC]'
                    : 'text-[#55635B]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                Email &amp; Password
              </button>
            </div>

            {/* 2. Phone Number (OTP) Flow */}
            {authMethod === 'phone' && (
              <form onSubmit={handleVerifyPhoneOtp} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="auth-phone-name"
                    className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                  >
                    Your Name (saved to your profile)
                  </label>
                  <input
                    id="auth-phone-name"
                    type="text"
                    value={phoneName}
                    onChange={(e) => setPhoneName(e.target.value)}
                    placeholder="e.g. K. Mallesham"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] focus:outline-none focus:border-[#143A28]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-phone-input"
                    className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                  >
                    Mobile Number (+91 India)
                  </label>
                  <div className="flex gap-2">
                    <span className="px-3 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#EFECE3] font-mono text-[13.5px] font-semibold text-[#143A28] shrink-0">
                      +91
                    </span>
                    <input
                      id="auth-phone-input"
                      type="tel"
                      maxLength={10}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="9848012345"
                      className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] focus:outline-none focus:border-[#143A28]"
                    />
                    <button
                      type="button"
                      disabled={sendingOtp || submitting}
                      onClick={handleSendOtp}
                      data-testid="auth-send-otp-btn"
                      className="px-3.5 py-2.5 rounded-lg border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[12.5px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      {sendingOtp && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {confirmationResult ? 'Resend OTP' : 'Send OTP'}
                    </button>
                  </div>
                </div>

                {confirmationResult && (
                  <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#2D5A43]/40 space-y-2">
                    <label
                      htmlFor="auth-otp-input"
                      className="block text-[12.5px] font-semibold text-[#143A28]"
                    >
                      Enter 6-Digit SMS Verification Code
                    </label>
                    <input
                      id="auth-otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-44 px-3.5 py-2 rounded-lg border border-[#143A28] bg-white font-mono text-[15px] tracking-[0.25em] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!confirmationResult || submitting}
                  data-testid="auth-verify-otp-btn"
                  className="w-full py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-45 inline-flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Verifying OTP...' : 'Verify OTP & Continue'}
                </button>
              </form>
            )}

            {/* 3. Email & Password Flow */}
            {authMethod === 'email' && (
              <form onSubmit={handleEmailAuth} className="space-y-3.5">
                <div className="flex items-center gap-4 border-b border-[#EFECE4] pb-2 text-[13px]">
                  <button
                    type="button"
                    data-testid="email-mode-signin"
                    onClick={() => {
                      setError('');
                      setResetMessage('');
                      setEmailTab('signin');
                    }}
                    className={`font-semibold pb-1 cursor-pointer ${
                      emailTab === 'signin'
                        ? 'text-[#143A28] border-b-2 border-[#143A28]'
                        : 'text-[#6B7870]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    data-testid="email-mode-signup"
                    onClick={() => {
                      setError('');
                      setResetMessage('');
                      setEmailTab('signup');
                    }}
                    className={`font-semibold pb-1 cursor-pointer ${
                      emailTab === 'signup'
                        ? 'text-[#143A28] border-b-2 border-[#143A28]'
                        : 'text-[#6B7870]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {emailTab === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-email-name"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-email-name"
                      type="text"
                      value={emailName}
                      onChange={(e) => setEmailName(e.target.value)}
                      placeholder="e.g. Venkat Reddy"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] focus:outline-none focus:border-[#143A28]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email-input"
                    className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@villagefarm.in"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] focus:outline-none focus:border-[#143A28]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="auth-pass-input"
                      className="text-[12.5px] font-semibold text-[#143A28]"
                    >
                      Password
                    </label>
                    {emailTab === 'signin' && (
                      <button
                        type="button"
                        disabled={sendingReset}
                        onClick={handleForgotPassword}
                        className="text-[11.5px] font-medium text-[#2D5A43] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {sendingReset ? 'Sending reset...' : 'Forgot password?'}
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-pass-input"
                    type="password"
                    autoComplete={emailTab === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] focus:outline-none focus:border-[#143A28]"
                  />
                </div>

                {resetMessage && (
                  <p
                    role="status"
                    className="text-[12.5px] text-[#143A28] bg-[#FAF9F5] border border-[#2D5A43]/40 rounded-lg px-3 py-2"
                  >
                    {resetMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="auth-email-submit-btn"
                  className="w-full py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting
                    ? 'Authenticating...'
                    : emailTab === 'signin'
                      ? 'Sign In with Email'
                      : 'Create Agro Connect Account'}
                </button>
              </form>
            )}

            {/* Friendly Error Banner */}
            {error && (
              <div
                role="alert"
                data-testid="auth-error-banner"
                className="text-[12.5px] text-[#8C2222] bg-[#FDF2F2] border border-[#F2BDBD] rounded-lg px-3.5 py-2.5 flex items-start gap-2 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 text-[#B83232] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
