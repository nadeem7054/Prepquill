# Prepquill

Prepquill supports offline practice without Gemini or Supabase credentials. Interview questions, progress, bookmarks, and preparation status are saved locally; when Supabase is configured, the app also syncs them to the cloud. Local feedback uses key-concept coverage and is not Gemini-generated feedback.

## Run locally in a browser

```powershell
npm install
npm run dev:local
```

Open `http://localhost:3000`.

## Enable Supabase cloud storage

The currently configured Supabase project has the database schema applied, Email sign-in enabled, email confirmation required, and anonymous sign-ins disabled. Its Site URL is `http://localhost:3000`, with these Redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/callback?flow=recovery`
   - `http://localhost:3000/login` (keep this for verification links sent by older web builds)
   - `com.prepquill.ai://auth/callback`
   - `com.prepquill.ai://auth/callback?flow=recovery`

When deploying the web app, change the Site URL to its HTTPS origin and add `https://<your-deployed-domain>/auth/callback`, `https://<your-deployed-domain>/auth/callback?flow=recovery`, and `https://<your-deployed-domain>/login` to the Redirect URLs. Add preview domains explicitly if needed.

For a different Supabase project, enable Email sign-in and email confirmation, configure the local/native URLs above, then run `supabase-schema.sql` in its SQL Editor. The script creates the user-owned profiles, session, answer, chat, message, bookmark, and learned-question tables, enables RLS, backfills any existing session answers, and adds sessions/chats/messages to the Realtime publication. It is safe to rerun after schema updates.

Add the project URL and publishable/anon key to `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-legacy-anon-key
   GEMINI_API_KEY=your-gemini-api-key
   ```

   The Gemini key is read only by server API routes; never prefix it with `NEXT_PUBLIC_` or store it in a Supabase table. The Supabase anon key is designed to be public and is protected by row-level security. The app does not use a service-role key; remove it from this app's runtime environment unless a separate trusted server task requires it.

Restart the Next.js server with `npm run dev`. New users create an email-and-password account at `/login`; after verification, the app establishes the session and syncs local practice history without asking them to sign in again. The app accepts Supabase signup OTP codes with `verifyOtp` and also supports confirmation links.

Supabase's default email sender currently uses a confirmation link, and its template is locked until custom SMTP is configured (or the project is upgraded). To send a code, configure SMTP under **Authentication → Emails → SMTP Settings**, then edit **Authentication → Emails → Templates → Confirm sign up** to include `{{ .Token }}`. Until that is done, users should tap the confirmation link in the email; the app handles both paths. Do not put SMTP credentials in the client or commit them to this repository.

The app falls back to local storage when Supabase is not configured. Use `npm run dev:local` for offline scoring without Gemini; Supabase sync remains available when its credentials are configured.

## Run on Android with Capacitor

Install Android Studio and its Android SDK first. Make sure a JDK is available to Gradle and `ANDROID_HOME` points to the Android SDK. Create an emulator in Android Studio or connect an Android device with USB debugging enabled.

Build the static, API-free app and sync it into the native Android project:

```powershell
npm install
npm run cap:sync
```

Open the native project in Android Studio:

```powershell
npm run cap:open
```

Or build and launch directly on an available emulator/device:

```powershell
npm run cap:run:android
```

The Android application ID is `com.prepquill.ai`. The Capacitor config pins the Android WebView origin scheme to `https` (`https://localhost`); the separate email-auth deep-link callback is `com.prepquill.ai://auth/callback`, registered in `AndroidManifest.xml` and handled through `@capacitor/app`. To enable Supabase account sync in the Android build, provide the public Supabase URL and anon key in the build environment before running `npm run cap:sync`. The Capacitor build packages static app pages and excludes Next.js API routes, so Gemini-backed features (including Hindi/Hinglish generation and feedback) require a hosted Next.js backend. Offline practice continues to work in English. Keep the Gemini key on that server; never commit `.env.local` or place secrets in the Android app. This repository has no iOS native project; if one is added, register the same `com.prepquill.ai` URL scheme in its URL Types.
