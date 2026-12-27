# MUSENZY

Premium music discovery and playback app built with Expo + React Native.

## Experience
- Premium dark interface with electric-green identity
- Home, Search, Explore and Library
- Animated screen transitions and artwork transitions
- Full-screen Now Playing experience with rotating album-art treatment while playing
- Mini-player, queue, shuffle/repeat controls and liked songs
- Android internal APK build profile through EAS Build

## Run
```bash
npm install
npx expo start
```

## Android APK
```bash
eas build --platform android --profile preview
```

The `preview` profile is configured to produce an installable APK.

## Current implementation status
The current catalogue is demonstration data. Playback controls are UI state only; no audio stream is connected yet. Background playback, real provider integrations, lyrics, account sync, and persistent playlists remain separate implementation tasks. Streaming will be connected through authorized providers or user-owned audio sources.

## Android application ID
`com.sanexatech.musenzy`
