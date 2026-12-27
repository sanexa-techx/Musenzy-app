import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { createClient } from "@supabase/supabase-js";

const extra = Constants.expoConfig?.extra ?? {};
const configuredUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || extra.supabaseUrl || "https://dhaksrfqnkrqpwtdetau.supabase.co";
const configuredKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || extra.supabasePublishableKey || "sb_publishable_FChPiOv7_4Ra93c106DsVg_a1wT7v-J";

// These are public client credentials. Never put the service-role key in the app.
const url = configuredUrl;
const publishableKey = configuredKey;

export const isSupabaseConfigured = Boolean(url && publishableKey);

export const supabase = createClient(url, publishableKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});
