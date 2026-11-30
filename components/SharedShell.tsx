"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, ReactNode } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { InterviewProvider, useInterview } from "../lib/InterviewContext";
import { flushOfflineQueue, getQueuedWrites } from "../lib/offlineQueue";
import { localMode } from "../lib/localMode";
import {
  exchangeAuthCodeFromUrl,
  getSupabaseBrowser,
  getSupabaseSession,
  hasSupabaseConfig,
  signOutFromSupabase,
} from "../lib/supabaseBrowser";

const links = [
  ["/", "Home"],
  ["/setup?mode=test", "Practice"],
  ["/coding-practice", "Coding practice"],
  ["/dashboard", "Dashboard"],
];

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const interview = useInterview();
  const currentPath = pathname.replace(/\/+$/, "") || "/";
  const isStandaloneAuth = currentPath === "/login" ||
    currentPath === "/auth/callback" ||
    currentPath === "/reset-password";
  const [dark, setDark] = useState(false);
  const [shellReady, setShellReady] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "offline">(
    "saved"
  );
  const [showSaveStatus, setShowSaveStatus] = useState(false);
  const [toast, setToast] = useState("");
  const saveStatusTimer = useRef<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  const displayToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast("");
      toastTimer.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("theme");
    const shouldDark = saved === "dark";
    setDark(shouldDark);
    document.documentElement.classList.toggle("dark", shouldDark);
    const initialStatus = localMode || navigator.onLine ? "saved" : "offline";
    setSaveStatus(initialStatus);
    setShowSaveStatus(initialStatus === "offline");
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let disposed = false;
    let listener: { remove: () => Promise<void> } | undefined;
    App.addListener("backButton", ({ canGoBack }) => {
      if (pathname === "/") {
        void App.minimizeApp();
      } else if (canGoBack) {
        router.back();
      } else {
        router.replace("/");
      }
    }).then((handle) => {
      if (disposed) void handle.remove();
      else listener = handle;
    }).catch((error) => {
      console.error("Could not register Android back navigation:", error);
    });

    return () => {
      disposed = true;
      void listener?.remove();
    };
  }, [pathname, router]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let disposed = false;
    let listener: { remove: () => Promise<void> } | undefined;
    const processedCallbacks = new Set<string>();
    const handleAuthUrl = async (url: string) => {
      let callbackUrl: URL;
      try {
        callbackUrl = new URL(url);
      } catch {
        return;
      }
      if (
        callbackUrl.protocol !== "com.prepquill.ai:" ||
        callbackUrl.hostname !== "auth" ||
        callbackUrl.pathname !== "/callback" ||
        processedCallbacks.has(url)
      ) {
        return;
      }
      processedCallbacks.add(url);
      try {
        const { flow } = await exchangeAuthCodeFromUrl(url);
        if (!disposed) router.replace(flow === "recovery" ? "/reset-password" : "/login?verified=1");
      } catch (error) {
        console.error("Could not complete the native Supabase authentication callback:", error);
        if (!disposed) {
          router.replace("/login");
          displayToast(error instanceof Error ? error.message : "The authentication link could not be completed.");
        }
      }
    };

    App.addListener("appUrlOpen", ({ url }) => {
      void handleAuthUrl(url);
    }).then((handle) => {
      if (disposed) void handle.remove();
      else listener = handle;
    }).catch((error) => {
      console.error("Could not register the native authentication callback listener:", error);
    });

    App.getLaunchUrl().then((launch) => {
      if (launch?.url) void handleAuthUrl(launch.url);
    }).catch((error) => {
      console.error("Could not read the app launch URL:", error);
    });

    return () => {
      disposed = true;
      void listener?.remove();
    };
  }, [displayToast, router]);

  useEffect(() => {
    const displayStatus = (status: "saved" | "saving" | "offline") => {
      setSaveStatus(status);
      setShowSaveStatus(true);
      if (saveStatusTimer.current !== null) {
        window.clearTimeout(saveStatusTimer.current);
        saveStatusTimer.current = null;
      }
      if (status === "saved") {
        saveStatusTimer.current = window.setTimeout(() => {
          setShowSaveStatus(false);
          saveStatusTimer.current = null;
        }, 2500);
      }
    };
    const updateStatus = (event: Event) => {
      displayStatus((event as CustomEvent<"saved" | "saving" | "offline">).detail);
    };
    const showToast = (event: Event) => {
      displayToast((event as CustomEvent<string>).detail);
    };
    const offline = () => {
      displayStatus("offline");
    };
    const online = async () => {
      if (hasSupabaseConfig() && !accountEmail) {
        displayStatus("offline");
        return;
      }
      displayStatus("saving");
      try {
        await flushOfflineQueue();
        displayStatus("saved");
      } catch (error) {
        console.error("Could not sync queued data after reconnecting:", error);
        displayStatus("offline");
      }
    };
    window.addEventListener("save-status", updateStatus);
    window.addEventListener("app-toast", showToast);
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    const timer = hasSupabaseConfig() && accountEmail ? window.setInterval(() => {
      flushOfflineQueue().catch(() => displayStatus("offline"));
    }, 30000) : undefined;
    return () => {
      window.removeEventListener("save-status", updateStatus);
      window.removeEventListener("app-toast", showToast);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      if (timer !== undefined) window.clearInterval(timer);
      if (saveStatusTimer.current !== null) window.clearTimeout(saveStatusTimer.current);
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, [accountEmail, displayToast]);

  useEffect(() => {
    if (!hasSupabaseConfig() || currentPath !== "/") {
      setShellReady(true);
      return;
    }
    const accessChoice = window.localStorage.getItem("prepquill-access-choice");
    if (accessChoice === "guest" || accessChoice === "account") {
      setShellReady(true);
      return;
    }
    router.replace("/login");
  }, [currentPath, router]);

  useEffect(() => {
    if (!hasSupabaseConfig()) return;
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAccountEmail(session && !session.user.is_anonymous ? session.user.email ?? "" : "");
    });

    getSupabaseSession().then((session) => {
      if (!active) return;
      setAccountEmail(session && !session.user.is_anonymous ? session.user.email ?? "" : "");
    }).catch((error) => {
      console.error("Could not read the Supabase account session:", error);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await flushOfflineQueue();
      if (getQueuedWrites().length) {
        displayToast("Pending practice data could not sync. Reconnect before signing out.");
        return;
      }
      await signOutFromSupabase();
      const personalKeys = [
        "interview-history",
        "interview-sessions",
        "interview-streak",
        "interview-last-practice-date",
        "prepquill-user-profile",
        "interview-selection",
        "unfinished-interview",
        "question-review-schedule",
        "bookmarked-questions",
        "prepquill-daily-reminder",
        "prepquill-access-choice",
      ];
      personalKeys.forEach((key) => window.localStorage.removeItem(key));
      Object.keys(window.localStorage)
        .filter((key) => key.startsWith("learned:"))
        .forEach((key) => window.localStorage.removeItem(key));
      interview.resetAccountData();
      setAccountEmail("");
      router.replace("/login");
    } catch (error) {
      console.error("Could not safely sign out:", error);
      displayToast(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setSigningOut(false);
    }
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("theme", next ? "dark" : "light");
  }

  return (
    <div className={`site-shell${isStandaloneAuth ? " auth-site-shell" : ""}`}>
      {shellReady && !isStandaloneAuth && (
        <nav className="top-nav" aria-label="Main navigation">
          <Link href="/" className="brand" aria-label="Prepquill home">
            <img className="brand-mark" src="/prepquill-symbol.svg" alt="" />
            <span>Prepquill</span>
          </Link>
          <div className="nav-links">
            {links.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={currentPath === href.split("?")[0] ? "active" : ""}
              >
                {label}
              </Link>
            ))}
          </div>
          {hasSupabaseConfig() && accountEmail ? (
            <div className="nav-account">
              <span className="account-email" title={accountEmail}>{accountEmail}</span>
              <button type="button" className="account-action" onClick={signOut} disabled={signingOut}>
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : hasSupabaseConfig() ? (
            <Link className="account-link" href="/login">Sign in</Link>
          ) : (
            <span className="local-account-label">Local mode</span>
          )}
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? "☀️" : "🌙"}
          </button>
          {showSaveStatus && saveStatus !== "offline" && (
            <span className={`save-indicator ${saveStatus}`} aria-live="polite">
              {saveStatus === "saved" ? "Saved ✓" : saveStatus === "saving" ? "Saving…" : "Offline"}
            </span>
          )}
        </nav>
      )}
      {isStandaloneAuth && (
        <button
          type="button"
          className="theme-toggle auth-theme-toggle"
          onClick={toggleTheme}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {dark ? "☀️" : "🌙"}
        </button>
      )}
      <main className={isStandaloneAuth ? "auth-page-content" : "page-content"}>
        {shellReady || isStandaloneAuth
          ? children
          : (
            <div className="app-bootstrap" role="status" aria-label="Opening Prepquill">
              <img src="/prepquill-symbol.svg" alt="" />
              <span>Prepquill</span>
            </div>
          )}
      </main>
      {toast && <div className="app-toast" role="status">{toast}</div>}
      {shellReady && !isStandaloneAuth && (
        <footer className="site-footer">
          <span>Prepquill</span>
          <span>Prepare smarter. Interview better.</span>
        </footer>
      )}
    </div>
  );
}

export default function SharedShell({ children }: { children: ReactNode }) {
  return (
    <InterviewProvider>
      <Shell>{children}</Shell>
    </InterviewProvider>
  );
}
