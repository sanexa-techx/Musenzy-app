# MUSENZY

MUSENZY is an Android music discovery and streaming app built with Expo SDK 54, React Native and TypeScript.

## Implemented in this repository

- Home, Search, Explore and Library screens.
- Remote music search against the deployed MUSENZY API.
- Streaming remote search results through the API's `/stream/:id` endpoint using `expo-audio`.
- Playback controls for remote results, including play/pause, seek, next/previous, shuffle/repeat and lock-screen metadata.
- Supabase email/password authentication and persisted user-library items.
- Android preview builds configured as installable APKs.

## Stack

- Expo SDK 54, React Native 0.81, React 19
- Expo Router 6
- Expo Audio and Reanimated 4 / Worklets
- Supabase JS with AsyncStorage session persistence
- MUSENZY API: `https://musenzy-api.onrender.com`

## Environment variables

Configure these in the EAS `preview` and `production` environments:

- `EXPO_PUBLIC_SUPABASE_URL`: the Supabase project URL.
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: exactly one valid Supabase publishable key (not duplicated, not a service-role/secret key).

The last failed EAS build log showed the publishable-key value duplicated end-to-end. Correct that value in the EAS environment before building. Do not paste secret credentials into source code or commit them.

For local development, copy `.env.example` to `.env` and set the same variables.

## Install and validate

Use Node.js 22.16.0:

```bash
yarn install
npx expo install --check
npm run typecheck
npx expo-doctor
npx expo config --type public
```

## Android preview APK

```bash
eas build --platform android --profile preview
```

The `preview` profile creates an internal-distribution APK. Production builds are configured as Android App Bundles.

## Supabase database

Review `supabase/schema.sql` and apply it to the intended Supabase project using the Supabase SQL Editor. It defines profiles, catalogue tables, playlists, listening history, settings, shared sessions and `user_library_items` with row-level security.

A schema file in this repository does not prove that the SQL has been applied to the live project. Verify the tables and policies in Supabase before relying on account/library features.

## Music API

The app currently calls the deployed API directly for search and streaming. The API's current provider is Audius; it is not a YouTube extractor. Search availability and playable tracks depend on the provider catalogue and track rights. A successful API response does not replace real-device playback testing.

## Known limitations

- The built-in Home/Explore catalogue is demonstration data. Those entries do not have actual audio streams.
- Sleep timer and device selection are currently UI placeholders.
- Playlists, lyrics, audio-quality switching and synchronized listening are not implemented end-to-end.
- Background audio and Android lock-screen/media-notification behavior require a fresh native APK and physical-device verification.
- Supabase authentication and library persistence require valid EAS variables and the database schema to be applied to the correct project.

Do not describe MUSENZY as a complete Spotify replacement until the remaining features and real-device behavior are implemented and tested.
