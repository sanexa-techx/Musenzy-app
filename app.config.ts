import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? "MUSENZY",
  slug: config.slug ?? "musenzy",
  icon: "./assets/musenzy-icon.png",
  android: {
    ...config.android,
    adaptiveIcon: {
      foregroundImage: "./assets/musenzy-icon.png",
      backgroundColor: "#000000"
    }
  },
  runtimeVersion: { policy: "appVersion" },
  updates: {
    url: "https://u.expo.dev/c4a4143b-1ac4-4810-88a5-3ef32ef9553d",
    enabled: true,
    checkAutomatically: "ON_LOAD",
    fallbackToCacheTimeout: 0
  },
  plugins: ["expo-router", ["expo-audio", { enableBackgroundPlayback: true }]],
  extra: {
    ...config.extra,
    eas: { ...config.extra?.eas, projectId: "c4a4143b-1ac4-4810-88a5-3ef32ef9553d" },
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  }
});
