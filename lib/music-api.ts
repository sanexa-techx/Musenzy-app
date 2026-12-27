const API_BASE = process.env.EXPO_PUBLIC_MUSENZY_API_URL ?? "https://musenzy-api.onrender.com";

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
  if (!clean) return [];
  const response = await fetch(`${API_BASE}/search?q=${encodeURIComponent(clean)}`);
  if (!response.ok) throw new Error(`Music search failed (${response.status})`);
  const payload: unknown = await response.json();
  if (Array.isArray(payload)) return payload as SearchTrack[];
  if (payload && typeof payload === "object") {
    const data = payload as Record<string, unknown>;
    for (const key of ["results", "items", "tracks", "data"]) {
      if (Array.isArray(data[key])) return data[key] as SearchTrack[];
    }
  }
  return [];
}
