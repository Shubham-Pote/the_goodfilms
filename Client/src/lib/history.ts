import { openDB, type DBSchema } from "idb";
import type { CatalogItem } from "./tmdb";

export type ContentType = "movie" | "tv" | "anime";
export type Playback = { contentId: string; contentType: ContentType; season: number; episode: number };
export type Position = { progress: number; duration: number; timestamp: number };
export type Preview = { title?: string; artwork?: string };
export type HistoryEntry = Playback & Partial<Position> & Preview & {
  key: string;
  updatedAt: number;
};

interface HistoryDB extends DBSchema {
  progress: { key: string; value: HistoryEntry; indexes: { updatedAt: number } };
}

export function positiveInt(value: unknown, fallback = 1) {
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

export function completed(item: Partial<Position>) {
  return !!item.duration && item.duration > 0 && (item.progress ?? 0) / item.duration >= 0.95;
}

export function progressKey({ contentType, contentId, season, episode }: Playback) {
  const key = `${contentType}_${contentId}`;
  return contentType === "tv" ? `${key}_s${season}_e${episode}` : key;
}

export function titlePreview(item: CatalogItem): Preview {
  return { title: item.title || item.name, artwork: item.backdrop_path || item.poster_path || undefined };
}

function legacyEntries(): HistoryEntry[] {
  const stored = JSON.parse(localStorage.getItem("video_progress") || "{}");
  return Object.entries(stored).flatMap(([key, value]) => {
    if (!value || typeof value !== "object") return [];
    const item = value as Partial<HistoryEntry> & { id?: number };
    const contentId = String(item.contentId ?? item.id);
    const contentType = item.contentType ?? "movie";
    if (!/^\d+$/.test(contentId) || !["movie", "tv", "anime"].includes(contentType)) return [];
    return [{
      key, contentId, contentType,
      title: typeof item.title === "string" ? item.title : undefined,
      artwork: typeof item.artwork === "string" ? item.artwork : undefined,
      progress: item.progress ?? (item.timestamp && item.duration && item.timestamp <= item.duration ? item.timestamp : 0),
      duration: item.duration, timestamp: item.timestamp,
      season: positiveInt(item.season), episode: positiveInt(item.episode),
      updatedAt: new Date(item.updatedAt || item.timestamp || 0).getTime() || 0,
    }];
  });
}

function connect() {
  return openDB<HistoryDB>("goodfilms-history", 1, {
    upgrade(db) {
      const store = db.createObjectStore("progress", { keyPath: "key" });
      store.createIndex("updatedAt", "updatedAt");
      // Import in the upgrade transaction, leaving the original history intact.
      try {
        for (const entry of legacyEntries()) void store.put(entry);
      } catch {
        // Unreadable legacy storage must not prevent new progress from being saved.
      }
    },
    terminated() { connection = undefined; },
  }).catch(() => null);
}

let connection: ReturnType<typeof connect> | undefined;
async function database() {
  if (typeof indexedDB === "undefined") return null;
  return connection ??= connect();
}

export const historyQuery = {
  queryKey: ["watch-history"], queryFn: recentHistory, gcTime: 0, retry: false,
};

export async function recentHistory(): Promise<HistoryEntry[]> {
  const db = await database();
  if (!db) return legacyEntries().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 10);
  const entries: HistoryEntry[] = [];
  const index = db.transaction("progress").store.index("updatedAt");
  let cursor = await index.openCursor(null, "prev");
  while (cursor && entries.length < 10) {
    entries.push(cursor.value);
    cursor = await cursor.continue();
  }
  return entries;
}

export async function saveProgress(playback: Playback, position?: Position, preview?: Preview) {
  const key = progressKey(playback);
  const updatedAt = Date.now();
  const db = await database();
  const changes = {
    ...playback, ...position, key, updatedAt,
    ...(typeof preview?.title === "string" && { title: preview.title }),
    ...(typeof preview?.artwork === "string" && { artwork: preview.artwork }),
  };
  if (!db) {
    const stored = JSON.parse(localStorage.getItem("video_progress") || "{}");
    stored[key] = { ...stored[key], ...changes };
    localStorage.setItem("video_progress", JSON.stringify(stored));
    return;
  }
  const tx = db.transaction("progress", "readwrite");
  const previous = await tx.store.get(key);
  await Promise.all([tx.store.put({ ...previous, ...changes }), tx.done]);
}

export async function cachePreview(key: string, preview: Preview) {
  const db = await database();
  if (!db || !preview.title) return;
  const tx = db.transaction("progress", "readwrite");
  const current = await tx.store.get(key);
  // Metadata may arrive after the viewer removed or resumed this entry.
  if (current && !current.title) await tx.store.put({ ...current, ...preview });
  await tx.done;
}

export async function removeProgress(key: string) {
  const db = await database();
  if (db) return db.delete("progress", key);
  const stored = JSON.parse(localStorage.getItem("video_progress") || "{}");
  delete stored[key];
  localStorage.setItem("video_progress", JSON.stringify(stored));
}
