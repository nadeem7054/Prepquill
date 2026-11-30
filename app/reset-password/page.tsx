"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowser, getSupabaseSession } from "../../lib/supabaseBrowser";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    let active = true;
    getSupabaseSession()
      .then((session) => {
        if (!active) return;
        if (session && !session.user.is_anonymous) setReady(true);
        else setErrorMessage("This reset link is invalid or expired. Request a new one.");
      })
      .catch((error) => {
        console.error("Could not verify the password reset session:", error);
        if (active) setErrorMessage("This reset link is invalid or expired. Request a new one.");
      });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    if (password.length < 8) {
      setErrorMessage("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("The passwords do not match.");
      return;
    }
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setErrorMessage("Supabase is not configured for this app.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setStatusMessage("Your password has been updated.");
      router.replace("/dashboard");
    } catch (error) {
      console.error("Could not update the account password:", error);
      setErrorMessage(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="login-page">
      <div className="content-card login-card">
        <p className="section-kicker">Account security</p>
        <h1>Set a new password</h1>
        {ready ? (
          <form className="login-form" onSubmit={submit}>
            <label>
              New password
              <input
                autoComplete="new-password"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </label>
            <label>
              Confirm new password
              <input
                autoComplete="new-password"
                minLength={8}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                type="password"
                value={confirmPassword}
              />
            </label>
            {errorMessage && <p className="login-message error-banner" role="alert">{errorMessage}</p>}
            {statusMessage && <p className="login-message success" role="status">{statusMessage}</p>}
            <button className="primary-button login-submit" disabled={busy} type="submit">
              {busy ? "Updating…" : "Update password"}
            </button>
          </form>
        ) : (
          <>
            <p className="login-intro" role={errorMessage ? "alert" : "status"}>
              {errorMessage || "Checking the password reset link…"}
            </p>
            {errorMessage && <Link className="primary-button" href="/login">Request a new link</Link>}
          </>
        )}
      </div>
    </section>
  );
}
