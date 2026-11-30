# Prepquill

Prepquill is an interview preparation platform for practising technical and behavioural questions by role and experience level. It combines structured question banks, timed interview sessions, progress tracking, bookmarks, and optional AI feedback in a responsive web app that can also be packaged for Android.

## Features

- **Role-specific preparation** — choose a role and experience level, then study relevant questions.
- **Searchable question bank** — find questions by keyword and category, with prepared answers and explanations.
- **Timed practice** — simulate interview pressure with or without a timer.
- **Coding practice** — work through coding problems in a dedicated practice area.
- **AI feedback** — receive feedback on written answers when Gemini is configured.
- **Progress tracking** — monitor streaks, saved sessions, preparation progress, and weak areas.
- **Offline-ready practice** — use local storage without Supabase or Gemini credentials.
- **Cloud sync** — optionally sync progress and account data with Supabase.
- **Android support** — build the app as a native Android package with Capacitor.

## Tech Stack

- Next.js 16 and React 18
- TypeScript
- Tailwind CSS
- Supabase authentication and cloud storage
- Google Gemini API
- Capacitor 8 for Android

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a fully local experience without cloud or AI configuration:

```bash
npm run dev:local
```

## Environment Variables

Copy `.env.example` to `.env.local`:

```dotenv
GEMINI_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

- `GEMINI_API_KEY` enables AI answer feedback and is only read by server-side API routes.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` enable email authentication and cloud sync.

Never use a Supabase service-role or secret key in a `NEXT_PUBLIC_` variable.

## Supabase Setup

1. Create or select a Supabase project.
2. Enable Email authentication.
3. Run `supabase-schema.sql` in the Supabase SQL Editor.
4. Add the project URL and publishable or legacy anon key to `.env.local`.
5. Restart the development server.

Configure the following redirect URLs in Supabase Authentication settings:

- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/callback?flow=recovery`
- `http://localhost:3000/login`
- `com.prepquill.ai://auth/callback`
- `com.prepquill.ai://auth/callback?flow=recovery`

For a deployed web app, replace the local origins with the deployed HTTPS domain.

The app falls back to browser local storage when Supabase is not configured.

## Android Build

Install Android Studio, the Android SDK, and a compatible JDK. Set `ANDROID_HOME` to your Android SDK location.

Build and sync the static app:

```bash
npm run cap:sync
```

Open the Android project in Android Studio:

```bash
npm run cap:open
```

Or build and run on a connected device or emulator:

```bash
npm run cap:run:android
```

The Android application ID is `com.prepquill.ai`.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run dev:local` | Start in local/offline mode |
| `npm run build` | Create a production web build |
| `npm run build:capacitor` | Export the app for Capacitor |
| `npm run cap:sync` | Build and sync the Android project |
| `npm run cap:open` | Open Android Studio |
| `npm run cap:run:android` | Build and launch on Android |

## Project Structure

```text
app/          Next.js routes and pages
components/   Reusable UI components
lib/          State, persistence, and application helpers
public/       Static assets
android/      Capacitor Android project
supabase-schema.sql  Database and row-level-security setup
```
