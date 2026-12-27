# MUSENZY

MUSENZY is a dark, Spotify-inspired Android music discovery app built with Expo, React Native and TypeScript.

## Current app experience

- Home, Search, Explore and Library views in a single Expo Router screen.
- Supabase email/password sign-up, sign-in and sign-out.
- Supabase-backed saved demo-library items for authenticated users.
- Remote music search through the `music-search` Supabase Edge Function.
- Mini-player and full-screen player interface with queue and playback-control visuals.

## Stack

- Expo SDK 54, React Native 0.81 and React 19
- Expo Router 6
- React Native Reanimated 4 with React Native Worklets
- Supabase JS client with AsyncStorage session persistence
- Supabase Edge Function for the MUSENZY search API proxy

## Environment configuration

Set these variables in the Expo/EAS project environment for both `preview` and `production`:

- `EXPO_PUBLIC_SUPABASE_URL` — the Supabase project URL
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — the Supabase publishable key (never a service-role or secret key)

For local development, copy `.env.example` to `.env` and supply the same values.

The app deliberately does not commit a real key in `app.config.ts`. The mobile client uses only the publishable key. Do not put Supabase secret/service-role credentials in any `EXPO_PUBLIC_*` variable.

## Install and run

```bash
npm install
npx expo start
```

## Android APK

```bash
eas build --platform android --profile preview
```

The `preview` profile is configured for an installable APK and Node.js 22.16.0.

## Supabase database

Review `supabase/schema.sql` and apply it to the intended Supabase project using the Supabase SQL Editor. The schema includes profiles, catalogue tables, playlists, likes, listening history, settings, shared sessions and user library items.

**Database status must be verified in the Supabase project.** A schema file in this repository does not mean the SQL has been applied successfully.

## Search integration

The mobile app invokes the `music-search` Edge Function. That function proxies requests to `https://musenzy-api.onrender.com/search` (or the `MUSENZY_SEARCH_API` function secret). Search returns metadata only.

## Known implementation gaps

- The player UI is currently a prototype. There is no integrated audio playback engine, seek/progress tracking, background audio service, Android media notification, or real stream playback.
- Search results can be displayed but are not yet connected to playback.
- Sleep timer and device selection controls are visual placeholders.
- Demo catalogue items and recently played items are local demonstration data, not a complete server catalogue/history implementation.
- Playlist CRUD, synchronized listening sessions, lyrics and audio-quality switching are not yet implemented end-to-end.
- The Supabase SQL schema and Edge Function deployment/configuration must be verified against the live project before relying on backend features.

The app should not be described as a complete music streaming service until these items are implemented and tested.
