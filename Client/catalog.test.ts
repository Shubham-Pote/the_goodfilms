import "fake-indexeddb/auto";
import { searchResults } from "./src/lib/search";
import { expect, spyOn, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import { catalogQuery, hasPoster } from "./src/lib/tmdb";

test("catalog consumers share fresh results and can retry a failed request", async () => {
  const client = new QueryClient();
  const upstream = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(Response.json({ results: [] }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ results: [] }));
  try {
    const trending = catalogQuery("/trending/all/day");
    await Promise.all([client.fetchQuery(trending), client.fetchQuery(trending)]);
    await client.fetchQuery(trending);
    expect(upstream).toHaveBeenCalledTimes(1);
    const search = catalogQuery("/search/multi", { query: "A&B" });
    await expect(client.fetchQuery(search)).rejects.toThrow("Catalog request failed");
    expect(await client.fetchQuery(search)).toEqual({ results: [] });
    expect(upstream).toHaveBeenCalledTimes(3);
    expect(String(upstream.mock.calls[1]?.[0])).toContain("query=A%26B");
  } finally {
    upstream.mockRestore();
    client.clear();
  }
});

test("poster rows exclude people and titles without artwork", () => {
  const title = { id: 1, poster_path: "/art" };
  expect([title, { ...title, media_type: "person" }, { id: 2 }].filter(hasPoster)).toEqual([title]);
});

test("exact titles and prefixes rank first while keeping other matches", () => {
  const results = ["Other", "The Cafe", "Cafe Society", "Caf\u00e9"].map((title, id) => ({ title, id, poster_path: "/poster" }));
  expect(searchResults(results, " CAFe ").map((item) => item.id)).toEqual([3, 2, 0, 1]);
});

test("catalog persistence restores a fresh response without fetching it again", async () => {
  const upstream = spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({ results: [{ id: 2 }] }));
  const client = new QueryClient();
  try {
    const query = catalogQuery("/movie/popular");
    await client.fetchQuery(query);
    const { catalogCache } = await import("./src/lib/catalogCache");
    const saved = client.getQueryCache().find(query);
    if (!saved) throw new Error("Missing query");
    await catalogCache.persistQuery(saved);
    client.clear();
    expect(await client.fetchQuery(query)).toEqual({ results: [{ id: 2 }] });
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(catalogQuery("/search/multi", { query: "test" }).persister).toBeUndefined();
  } finally {
    upstream.mockRestore();
    client.clear();
  }
});
