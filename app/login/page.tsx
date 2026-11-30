"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { readLocalSessionRecords } from "../../lib/localPractice";
import {
  completeAuthRedirectFromUrl,
  getSupabaseSession,
  hasSupabaseConfig,
  registerWithEmail,
  resendSignupConfirmation,
  sendPasswordResetEmail,
  signInWithEmail,
  verifySignupEmailCode,
} from "../../lib/supabaseBrowser";
import {
  loadCloudProfile,
  saveCloudProfile,
  syncLocalPracticePreferences,
  syncLocalPracticeSessions,
} from "../../lib/supabasePersistence";
import { readUserProfile, writeUserProfile } from "../../lib/userProfile";

type AuthMode = "signup" | "signin" | "forgot";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [canContinue, setCanContinue] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationType, setVerificationType] = useState<"signup" | "email_change">("signup");

  useEffect(() => {
    let active = true;
    const callbackUrl = new URL(window.location.href);
    const hashParams = new URLSearchParams(callbackUrl.hash.replace(/^#/, ""));
    const hasCallback = callbackUrl.searchParams.has("code") ||
      callbackUrl.searchParams.has("error") ||
      callbackUrl.searchParams.has("error_description") ||
      hashParams.has("access_token") ||
      hashParams.has("error") ||
      hashParams.has("error_description");

    if (hasCallback) {
      completeAuthRedirectFromUrl(callbackUrl.href).then(async ({ flow, session }) => {
        if (!active) return;
        if (flow === "recovery") {
          router.replace("/reset-password");
          return;
        }
        if (!session || session.user.is_anonymous) {
          throw new Error("The authentication link did not create an account session.");
        }
        const accountName = typeof session.user.user_metadata.name === "string"
          ? session.user.user_metadata.name
          : "";
        const isUpgradedAnonymous = session.user.user_metadata.prepquill_upgraded_anonymous === true;
        try {
          await completeAccountSetup(session.user.email ?? "", accountName, !isUpgradedAnonymous);
        } catch (error) {
          console.error("Email verified, but account setup did not finish:", error);
          if (active) {
            setErrorMessage(
              `Your account is verified, but some saved data could not sync: ${error instanceof Error ? error.message : "unknown error"}`
            );
            setCanContinue(true);
          }
        }
      }).catch((error) => {
        console.error("Could not complete the email verification link:", error);
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : "Could not verify this account link.");
        }
      });
      return () => { active = false; };
    }

    getSupabaseSession().then(async (session) => {
      if (!active || !session || session.user.is_anonymous) return;
      const accountName = typeof session.user.user_metadata.name === "string"
        ? session.user.user_metadata.name
        : "";
      const isUpgradedAnonymous = session.user.user_metadata.prepquill_upgraded_anonymous === true;
      try {
        await completeAccountSetup(session.user.email ?? "", accountName, !isUpgradedAnonymous);
      } catch (error) {
        console.error("Could not finish account setup:", error);
        if (active) {
          setErrorMessage(
            `You are signed in, but some saved data could not sync: ${error instanceof Error ? error.message : "unknown error"}`
          );
          setCanContinue(true);
        }
      }
    }).catch((error) => {
      console.error("Could not check the current account:", error);
    });
    return () => { active = false; };
  }, [router]);

  function updateLocalProfile(accountEmail: string, accountName: string) {
    const profile = readUserProfile();
    const nextProfile = {
      ...profile,
      email: accountEmail,
      name: accountName || profile.name,
    };
    writeUserProfile(nextProfile);
    return nextProfile;
  }

  async function completeAccountSetup(accountEmail: string, accountName: string, importLocal: boolean) {
    const localProfile = updateLocalProfile(accountEmail, accountName);
    const cloudProfile = await loadCloudProfile();
    const profile = cloudProfile
      ? {
          ...cloudProfile,
          name: localProfile.name || cloudProfile.name,
          email: accountEmail,
          role: localProfile.role || cloudProfile.role,
          level: localProfile.level || cloudProfile.level,
        }
      : localProfile;
    const saved = await saveCloudProfile(profile);
    if (!saved) throw new Error("Your profile could not be saved to Supabase.");
    writeUserProfile(profile);

    if (importLocal) {
      await syncLocalPracticeSessions(readLocalSessionRecords());
    }
    await syncLocalPracticePreferences();
    window.localStorage.setItem("prepquill-access-choice", "account");
    router.replace("/dashboard");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setCanContinue(false);
    setVerificationPending(false);
    if (!hasSupabaseConfig()) {
      setErrorMessage("Cloud accounts are not configured. Add the Supabase project URL and anon key to the app environment.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "forgot") {
        await sendPasswordResetEmail(email.trim());
        setStatusMessage("If an account exists for that email, a password reset link will arrive shortly.");
      } else if (mode === "signup") {
        const result = await registerWithEmail(email.trim(), password, name.trim());
        if (result.confirmationRequired || !result.session || result.session.user.is_anonymous) {
          setVerificationPending(true);
          setVerificationCode("");
          setVerificationType("signup");
          setStatusMessage(`We sent a verification email to ${email.trim()}. Enter its code below or tap the confirmation link; you’ll be signed in automatically.`);
          return;
        }
        try {
          await completeAccountSetup(email.trim(), name.trim(), true);
        } catch (error) {
          console.error("Account created, but profile setup did not finish:", error);
          setErrorMessage(
            `Your account is active, but some saved data could not sync: ${error instanceof Error ? error.message : "unknown error"}`
          );
          setCanContinue(true);
        }
      } else {
        const session = await signInWithEmail(email.trim(), password);
        const accountName = typeof session.user.user_metadata.name === "string"
          ? session.user.user_metadata.name
          : "";
        try {
          await completeAccountSetup(email.trim(), accountName, true);
        } catch (error) {
          console.error("Signed in, but profile setup did not finish:", error);
          setErrorMessage(
            `You are signed in, but some saved data could not sync: ${error instanceof Error ? error.message : "unknown error"}`
          );
          setCanContinue(true);
        }
      }
    } catch (error) {
      console.error("Could not complete the account request:", error);
      setErrorMessage(error instanceof Error ? error.message : "Could not complete your account request.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmailCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setBusy(true);
    try {
      const session = await verifySignupEmailCode(
        email.trim(),
        verificationCode,
        verificationType
      );
      if (!session || session.user.is_anonymous) {
        throw new Error("The code was accepted but did not create an account session. Try signing in.");
      }
      const accountName = typeof session.user.user_metadata.name === "string"
        ? session.user.user_metadata.name
        : name.trim();
      await completeAccountSetup(
        session.user.email ?? email.trim(),
        accountName,
        verificationType === "signup"
      );
    } catch (error) {
      console.error("Could not verify the email code:", error);
      setErrorMessage(error instanceof Error ? error.message : "Could not verify this email code.");
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    setErrorMessage("");
    setStatusMessage("");
    setBusy(true);
    try {
      await resendSignupConfirmation(email.trim(), verificationType);
      setStatusMessage("A new verification email has been sent. Enter its code or tap its confirmation link.");
    } catch (error) {
      console.error("Could not resend the signup verification email:", error);
      setErrorMessage(error instanceof Error ? error.message : "Could not resend the verification email.");
    } finally {
      setBusy(false);
    }
  }

  async function continueToDashboard() {
    router.replace("/dashboard");
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage("");
    setStatusMessage("");
    setVerificationPending(false);
    setShowPassword(false);
  }

  return (
    <section className="login-page">
      <div className="login-brand">
        <img src="/prepquill-symbol.svg" alt="" />
        <span>Prepquill</span>
      </div>
      <div className="content-card login-card">
        <p className="section-kicker">
          {verificationPending ? "EMAIL VERIFICATION" : mode === "signup" ? "GET STARTED" : mode === "forgot" ? "ACCOUNT SECURITY" : "WELCOME BACK"}
        </p>
        <h1>
          {verificationPending
            ? "Check your email"
            : mode === "signup"
              ? "Create your account"
              : mode === "forgot"
                ? "Reset your password"
                : "Login to Prepquill"}
        </h1>
        <p className="login-intro">
          {verificationPending
            ? "Verify your address to finish creating your account. You’ll be signed in automatically."
            : mode === "signup"
              ? "Create an account and keep your learning journey in sync."
              : mode === "forgot"
                ? "Enter your account email and we’ll send a secure password reset link."
                : "Continue your learning journey"}
        </p>

        {!hasSupabaseConfig() ? (
          <div className="login-offline">
            <p>Online accounts need a Supabase project configured for this app.</p>
            <Link className="primary-button" href="/">Continue in local mode</Link>
          </div>
        ) : (
          <>
            <form className="login-form" onSubmit={verificationPending ? verifyEmailCode : submit}>
              {verificationPending ? (
                <>
                  {statusMessage && <p className="login-message success" role="status">{statusMessage}</p>}
                  <label className="login-code-field">
                    <span>6-digit verification code</span>
                    <input
                      className="verification-code-field"
                      autoComplete="one-time-code"
                      autoFocus
                      inputMode="numeric"
                      maxLength={6}
                      minLength={6}
                      onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                      pattern="[0-9]{6}"
                      required
                      value={verificationCode}
                    />
                  </label>
                  {errorMessage && <p className="login-message error-banner" role="alert">{errorMessage}</p>}
                  <button className="primary-button login-submit" disabled={busy} type="submit">
                    {busy ? "Verifying…" : "Verify email and continue"}
                  </button>
                  <button
                    className="login-outline-button"
                    disabled={busy}
                    onClick={resendVerification}
                    type="button"
                  >
                    Resend verification email
                  </button>
                  <button
                    className="login-text-button"
                    disabled={busy}
                    onClick={() => {
                      setVerificationPending(false);
                      setVerificationCode("");
                      setErrorMessage("");
                      setStatusMessage("");
                    }}
                    type="button"
                  >
                    Change email or details
                  </button>
                </>
              ) : (
                <>
                  {mode === "signup" && (
                    <label className="login-field">
                      <span className="login-sr-only">Name</span>
                      <span className="login-field-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="8" r="4" />
                          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
                        </svg>
                      </span>
                      <input
                        autoComplete="name"
                        maxLength={80}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Full name"
                        required
                        value={name}
                      />
                    </label>
                  )}
                  <label className="login-field">
                    <span className="login-sr-only">Email</span>
                    <span className="login-field-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <path d="m4 7 8 6 8-6" />
                      </svg>
                    </span>
                    <input
                      autoComplete="email"
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="Email"
                      required
                      type="email"
                      value={email}
                    />
                  </label>
                  {mode !== "forgot" && (
                    <label className="login-field">
                      <span className="login-sr-only">Password</span>
                      <span className="login-field-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none">
                          <rect x="4" y="10" width="16" height="11" rx="2" />
                          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                        </svg>
                      </span>
                      <input
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        minLength={8}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="Password"
                        required
                        type={showPassword ? "text" : "password"}
                        value={password}
                      />
                      <button
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="login-password-toggle"
                        onClick={() => setShowPassword((visible) => !visible)}
                        type="button"
                      >
                        <svg viewBox="0 0 24 24" fill="none">
                          <path d="M2.5 12s3.4-7 9.5-7 9.5 7 9.5 7-3.4 7-9.5 7-9.5-7-9.5-7Z" />
                          <circle cx="12" cy="12" r="3" />
                          {showPassword && <path d="m4 4 16 16" />}
                        </svg>
                      </button>
                    </label>
                  )}
                  {mode === "signup" && <small className="login-password-hint">Use at least 8 characters.</small>}
                  {mode === "signin" && (
                    <div className="login-forgot-row">
                      <button className="login-text-button" onClick={() => switchMode("forgot")} type="button">
                        Forgot Password?
                      </button>
                    </div>
                  )}
                  {errorMessage && <p className="login-message error-banner" role="alert">{errorMessage}</p>}
                  {statusMessage && <p className="login-message success" role="status">{statusMessage}</p>}
                  <button className="primary-button login-submit" disabled={busy} type="submit">
                    {busy
                      ? "Please wait…"
                      : mode === "signup"
                        ? "Create Account"
                        : mode === "forgot"
                          ? "Send reset link"
                          : "Log In"}
                  </button>
                  {mode === "forgot" && (
                    <button className="login-text-button" onClick={() => switchMode("signin")} type="button">
                      Back to sign in
                    </button>
                  )}
                  {canContinue && (
                    <button className="login-outline-button" onClick={continueToDashboard} type="button">
                      Continue to dashboard
                    </button>
                  )}
                </>
              )}
            </form>

            {!verificationPending && mode === "signin" && (
              <div className="login-alternate">
                <div className="login-divider"><span>OR</span></div>
                <button className="login-outline-button" onClick={() => switchMode("signup")} type="button">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="9" cy="8" r="3.5" />
                    <path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6m-3-3h6" />
                  </svg>
                  Create Account
                </button>
              </div>
            )}

            {!verificationPending && mode === "signup" && (
              <button className="login-text-button login-back-to-signin" onClick={() => switchMode("signin")} type="button">
                Already have an account? Sign in
              </button>
            )}

            {!verificationPending && (
              <div className="login-guest-option">
                <Link
                  className="login-guest-link"
                  href="/"
                  onClick={() => window.localStorage.setItem("prepquill-access-choice", "guest")}
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="9" cy="8" r="3.5" />
                    <path d="M2.5 20a6.5 6.5 0 0 1 13 0m3-8a3.5 3.5 0 0 1 0 6.8M17 20a6 6 0 0 1 4.5 2" />
                  </svg>
                  Continue as Guest
                </Link>
                <p>Your progress stays on this device. Sign in later to sync it.</p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
