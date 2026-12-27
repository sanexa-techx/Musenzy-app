import { supabase } from "./supabase";

export const MUSENZY_API_BASE_URL = (
  process.env.EXPO_PUBLIC_MUSENZY_API_URL || "https://musenzy-api.onrender.com"
).replace(/\/+$/, "");

export type SearchTrack = {
  id?: string;
  title: string;
  artist?: string;
  thumbnail?: string;
  duration?: number | string;
  videoId?: string;
  source?: string;
  url?: string;
};

export async function searchTracks(query: string): Promise<SearchTrack[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const { data, error } = await supabase.functions.invoke("music-search", {
    body: { q: clean }
  });
  if (error) throw new Error(error.message || "Music search failed");

  const payload = data?.results;
  if (Array.isArray(payload)) return payload as SearchTrack[];
  if (payload && typeof payload === "object") {
    for (const key of ["results", "items", "tracks", "data"]) {
      const value = (payload as Record<string, unknown>)[key];
      if (Array.isArray(value)) return value as SearchTrack[];
    }
  }
  return [];
}
