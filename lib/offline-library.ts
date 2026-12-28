import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import type { SearchTrack } from "./music-api";

export type OfflineTrack = SearchTrack & {
  id: string;
  videoId: string;
  localUri: string;
  downloadedAt: string;
};

const STORAGE_KEY = "musenzy:offline-catalogue:v1";
const OFFLINE_DIRECTORY = "musenzy-offline";

export async function listOfflineTracks(): Promise<OfflineTrack[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter((item): item is OfflineTrack => {
      if (!item || typeof item.id !== "string" || typeof item.localUri !== "string") return false;
      try { return new File(item.localUri).exists; } catch { return false; }
    });
    if (valid.length !== parsed.length) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
    return valid;
  } catch (error) {
    console.warn("Could not read offline catalogue", error);
    return [];
  }
}

export async function downloadCatalogueTrack(item: SearchTrack, apiBaseUrl: string): Promise<OfflineTrack> {
  const id = item.videoId || item.id || "";
  if (!id.startsWith("cat_")) throw new Error("Only authorized MUSENZY catalogue tracks can be downloaded.");
  const existing = (await listOfflineTracks()).find(saved => (saved.videoId || saved.id) === id);
  if (existing) return existing;

  const directory = new Directory(Paths.document, OFFLINE_DIRECTORY);
  if (!directory.exists) directory.create();
  const file = await File.downloadFileAsync(
    `${apiBaseUrl}/download/${encodeURIComponent(id)}`,
    directory,
    { idempotent: true }
  );
  if (!file.exists || file.size <= 0) {
    if (file.exists) file.delete();
    throw new Error("The server returned an empty audio file.");
  }

  const saved: OfflineTrack = {
    ...item,
    id,
    videoId: id,
    localUri: file.uri,
    downloadedAt: new Date().toISOString(),
  };
  const updated = [saved, ...(await listOfflineTracks()).filter(entry => (entry.videoId || entry.id) !== id)];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return saved;
}

export async function removeOfflineCatalogueTrack(id: string): Promise<OfflineTrack[]> {
  const items = await listOfflineTracks();
  const target = items.find(item => (item.videoId || item.id) === id);
  if (target) {
    const file = new File(target.localUri);
    if (file.exists) file.delete();
  }
  const updated = items.filter(item => (item.videoId || item.id) !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
