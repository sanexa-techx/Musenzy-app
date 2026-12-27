export const MUSENZY_API_BASE_URL = (
  process.env.EXPO_PUBLIC_MUSENZY_API_URL || "https://musenzy-api.onrender.com"
).replace(/\/+$/, "");

export type SearchTrack = {
  id?: string;
  title: string;
  artist?: string;
  thumbnail?: string;
  thumbnailCandidates?: string[];
  duration?: number | string;
  videoId?: string;
  source?: string;
  url?: string;
};

export async function searchTracks(query: string): Promise<SearchTrack[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  if (clean.length > 120) throw new Error("Search query is too long.");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch(
      `${MUSENZY_API_BASE_URL}/search?q=${encodeURIComponent(clean)}`,
      { headers: { Accept: "application/json" }, signal: controller.signal }
    );
    if (!response.ok) {
      throw new Error(`Music search failed (HTTP ${response.status}).`);
    }
    const payload: unknown = await response.json();
    if (Array.isArray(payload)) return payload as SearchTrack[];
    if (payload && typeof payload === "object") {
      const data = payload as Record<string, unknown>;
      for (const key of ["results", "items", "tracks", "data"]) {
        if (Array.isArray(data[key])) return data[key] as SearchTrack[];
      }
    }
    return [];
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Music search timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
