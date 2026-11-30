"use client";

import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";

const NATIVE_AUTH_CALLBACK_URL = "com.prepquill.ai://auth/callback";

let client: SupabaseClient | null | undefined;

export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabaseBrowser(): SupabaseClient | null {
  if (typeof window === "undefined" || !hasSupabaseConfig()) return null;
  if (client !== undefined) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  client = createClient(url, key, {
    auth: {
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

export function getAuthCallbackUrl(flow: "signup" | "recovery" = "signup"): string {
  const callbackUrl = Capacitor.isNativePlatform()
    ? NATIVE_AUTH_CALLBACK_URL
    : `${window.location.origin}/auth/callback`;
  return flow === "recovery" ? `${callbackUrl}?flow=recovery` : callbackUrl;
}

export async function getSupabaseSession() {
  const supabase = getSupabaseBrowser();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function getSupabaseAuthHeaders(): Promise<Record<string, string>> {
  const session = await getSupabaseSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : {};
}

export async function registerWithEmail(email: string, password: string, name: string) {
  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error("Supabase is not configured for this app.");

  const emailRedirectTo = getAuthCallbackUrl();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
      emailRedirectTo,
    },
  });
  if (error) throw error;
  return { session: data.session, confirmationRequired: !data.session };
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error("Supabase is not configured for this app.");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session;
}

export async function resendSignupConfirmation(
  email: string,
  type: "signup" | "email_change" = "signup"
) {
  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error("Supabase is not configured for this app.");
  const { error } = await supabase.auth.resend({
    type,
    email,
    options: { emailRedirectTo: getAuthCallbackUrl() },
  });
  if (error) throw error;
}

export async function verifySignupEmailCode(
  email: string,
  token: string,
  type: "signup" | "email_change" = "signup"
) {
  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error("Supabase is not configured for this app.");
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: token.trim(),
    type,
  });
  if (error) throw error;
  return data.session;
}

export async function sendPasswordResetEmail(email: string) {
  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error("Supabase is not configured for this app.");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: getAuthCallbackUrl("recovery"),
  });
  if (error) throw error;
}

export async function exchangeAuthCodeFromUrl(url: string) {
  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error("Supabase is not configured for this app.");
  const callbackUrl = new URL(url);
  const callbackError = callbackUrl.searchParams.get("error_description") ??
    callbackUrl.searchParams.get("error");
  if (callbackError) throw new Error(callbackError);
  const code = callbackUrl.searchParams.get("code");
  if (!code) throw new Error("The authentication link is missing its PKCE code.");

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
  return {
    flow: callbackUrl.searchParams.get("flow") === "recovery" ? "recovery" as const : "signup" as const,
    session: data.session,
  };
}

export async function completeAuthRedirectFromUrl(url: string) {
  const callbackUrl = new URL(url);
  const callbackError = callbackUrl.searchParams.get("error_description") ??
    callbackUrl.searchParams.get("error");
  if (callbackError) throw new Error(callbackError);

  if (callbackUrl.searchParams.has("code")) {
    const result = await exchangeAuthCodeFromUrl(url);
    if (typeof window !== "undefined" && window.location.href === callbackUrl.href) {
      callbackUrl.searchParams.delete("code");
      window.history.replaceState(
        window.history.state,
        "",
        `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`
      );
    }
    return result;
  }

  const hashParams = new URLSearchParams(callbackUrl.hash.replace(/^#/, ""));
  const hashError = hashParams.get("error_description") ?? hashParams.get("error");
  if (hashError) throw new Error(hashError);
  const accessToken = hashParams.get("access_token");
  const refreshToken = hashParams.get("refresh_token");
  if (!accessToken || !refreshToken) {
    throw new Error("The authentication link is missing its PKCE code.");
  }

  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error("Supabase is not configured for this app.");
  const { data, error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;
  if (typeof window !== "undefined" && window.location.href === url) {
    window.history.replaceState(window.history.state, "", `${callbackUrl.pathname}${callbackUrl.search}`);
  }
  return {
    flow: callbackUrl.searchParams.get("flow") === "recovery" || hashParams.get("type") === "recovery"
      ? "recovery" as const
      : "signup" as const,
    session: data.session,
  };
}

export async function signOutFromSupabase() {
  const supabase = getSupabaseBrowser();
  if (!supabase) return;
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
}
