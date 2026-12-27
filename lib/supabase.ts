import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { createClient } from "@supabase/supabase-js";

const extra = Constants.expoConfig?.extra ?? {};
const configuredUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || extra.supabaseUrl;
const configuredKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || extra.supabasePublishableKey;

// Keep the demo app bootable when EAS environment variables have not yet been
// configured. Backend operations will return an authorization/configuration
// error until a real publishable key is supplied; never embed a secret key here.
const url = configuredUrl || "https://dhaksrfqnkrqpwtdetau.supabase.co";
const publishableKey = configuredKey || "sb_publishable_NOT_CONFIGURED";

export const isSupabaseConfigured = Boolean(configuredUrl && configuredKey);

if (!isSupabaseConfigured) {
  console.warn("MUSENZY backend is not configured. Add the Supabase URL and publishable key to the EAS build environment.");
}

export const supabase = createClient(url, publishableKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});
