/** @type {import('next').NextConfig} */
const capacitorBuild = process.env.CAPACITOR_BUILD === "1";
const publicSupabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

function isSupabaseSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  const payload = key.split(".")[1];
  if (!payload) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return claims.role === "service_role";
  } catch {
    return false;
  }
}

if (isSupabaseSecretKey(publicSupabaseKey)) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY must be an anon/publishable key, never a service-role or secret key."
  );
}

const nextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: __dirname,
  },
  ...(capacitorBuild
    ? {
        output: "export",
        trailingSlash: true,
        pageExtensions: ["tsx", "jsx"],
        images: { unoptimized: true },
      }
    : {}),
};

module.exports = nextConfig;
