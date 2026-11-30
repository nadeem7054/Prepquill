"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { completeAuthRedirectFromUrl } from "../../../lib/supabaseBrowser";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    completeAuthRedirectFromUrl(window.location.href)
      .then(({ flow, session }) => {
        if (!session) throw new Error("The authentication link did not create an account session.");
        if (active) router.replace(flow === "recovery" ? "/reset-password" : "/login?verified=1");
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : "The authentication link could not be completed.");
        }
      });
    return () => { active = false; };
  }, [router]);

  return (
    <section className="login-page">
      <div className="content-card login-card">
        <p className="section-kicker">Account security</p>
        <h1>{errorMessage ? "Link could not be verified" : "Verifying your account…"}</h1>
        {errorMessage
          ? <p className="login-message error-banner" role="alert">{errorMessage}</p>
          : <p className="login-intro" role="status">Please keep this page open while we securely finish signing you in.</p>}
        {errorMessage && <a className="primary-button" href="/login">Return to sign in</a>}
      </div>
    </section>
  );
}
