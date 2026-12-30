import { expect, test } from "bun:test";
import "fake-indexeddb/auto";
import { completed, cachePreview, positiveInt, progressKey, recentHistory, removeProgress, saveProgress } from "./src/lib/history";

test("history imports old entries, updates one episode at a time and preserves metadata on resume", async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const legacy = JSON.stringify({
    movie_7: { id: 7, timestamp: 100, progress: 15 },
    tv_8_s1_e1: { contentId: "8", contentType: "tv", season: 1, episode: 1, updatedAt: 200 },
    broken: null,
  });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => legacy } });
  try {
    expect((await recentHistory()).map((item) => item.key)).toEqual(["tv_8_s1_e1", "movie_7"]);
    const playback = { contentId: "8", contentType: "tv", season: 1, episode: 2 } as const;
    const preview = { title: "Example", artwork: "/image.jpg" };
    await cachePreview("movie_7", preview);
    expect((await recentHistory())[1]).toMatchObject({ ...preview, updatedAt: 100 });
    await saveProgress(playback, undefined, preview);
    await saveProgress(playback, { progress: 30, timestamp: 30, duration: 100 });
    await saveProgress(playback);
    expect((await recentHistory())[0]).toMatchObject({ ...preview, progress: 30, key: "tv_8_s1_e2" });
    await removeProgress(progressKey(playback));
    await cachePreview(progressKey(playback), preview);
    expect((await recentHistory()).map((item) => item.key)).toEqual(["tv_8_s1_e1", "movie_7"]);
    await Promise.all(Array.from({ length: 15 }, (_, index) => saveProgress({ ...playback, episode: index + 2 })));
    expect(await recentHistory()).toHaveLength(10);
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("invalid episode numbers fall back to the current episode", () => {
  for (const input of [0, -1, "0.25", null, Infinity, {}, "abc"]) expect(positiveInt(input, 3)).toBe(3);
  expect(positiveInt("12")).toBe(12);
});

test("completion requires a known duration and leaves unfinished titles resumable", () => {
  expect(completed({ progress: 95, duration: 100 })).toBe(true);
  expect(completed({ progress: 94, duration: 100 })).toBe(false);
  expect(completed({ progress: 100, duration: 0 })).toBe(false);
});
