# MUSENZY

Premium music discovery and playback app built with Expo + React Native.

## Mobile experience
- Premium dark interface with electric-green identity
- Home, Search, Explore and Library
- Animated screen transitions and full-screen Now Playing artwork treatment
- Mini-player, queue, shuffle/repeat UI and liked tracks

## Backend foundation
- Supabase Auth client configuration for persistent mobile sessions
- PostgreSQL schema design with Row Level Security for profiles, catalogue, playlists, likes, history, settings and listening-together sessions
- Supabase Edge Function `music-search` deployed with JWT verification
- Search proxy routes to the existing MUSENZY search API
- Mobile Supabase client uses a publishable key only

## Setup
Copy `.env.example` to `.env` and set:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Install dependencies and run:
```bash
npm install
npx expo start
```

## Android APK
```bash
eas build --platform android --profile preview
```
The preview profile is configured to produce an installable APK.

## Database setup
Review and run `supabase/schema.sql` in the Supabase SQL Editor. The connected database-management API currently reports a PostgreSQL authentication failure, so this schema has not yet been applied or verified.

## Important limitations
The current catalogue is demonstration data. The search Edge Function is deployed, but the mobile UI still needs authentication screens and live search wiring before it can call the JWT-protected endpoint. Playback, background audio, lyrics, user sync, and provider licensing remain separate implementation work. No service-role/secret key is included in the mobile app.
