// lib/envGuard.ts

/**
 * Helper to ensure required environment variables are present at runtime.
 * Throws a clear error during startup if a variable is missing.
 */
export function assertEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing. Add it to .env.local and restart the server.`);
  }
  return value;
}

// Export the required vars for convenience.
export const GEMINI_API_KEY = assertEnv('GEMINI_API_KEY');
export const SUPABASE_URL = assertEnv('NEXT_PUBLIC_SUPABASE_URL');
