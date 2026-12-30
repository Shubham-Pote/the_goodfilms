import { LRUCache } from "lru-cache";
import { Router } from "express";
import { config } from "../config.js";

const catalog = Router();
const responses = new LRUCache<string, string>({
  max: 512,
  maxSize: 16 * 1024 * 1024,
  maxEntrySize: 512 * 1024,
  sizeCalculation: (body, key) => Buffer.byteLength(body) + Buffer.byteLength(key),
  ttl: 5 * 60_000,
});

// Share concurrent requests for the same public catalog data across viewers.
const pending = new Map<string, ReturnType<typeof fetchCatalog>>();

async function fetchCatalog(url: URL) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    await response.body?.cancel();
    return { status: response.status, body: JSON.stringify({ error: "Catalog request failed" }) };
  }
  const data = await response.json();
  if (!data || typeof data !== "object" || ("success" in data && data.success === false)) throw new Error("Invalid catalog data");
  return { status: 200, body: JSON.stringify(data) };
}

catalog.get([
  "/trending/all/day", "/search/multi", "/discover/movie", "/discover/tv",
  "/movie/now_playing", "/movie/popular", "/movie/top_rated", "/movie/upcoming",
  "/tv/popular", "/tv/top_rated", "/tv/airing_today", "/tv/on_the_air",
  /^\/(movie|tv)\/\d+(\/(credits|similar))?$/,
  /^\/tv\/\d+\/season\/\d+$/,
], async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!config.TMDB_API_KEY) {
    res.status(503).json({ error: "Catalog is not configured" });
    return;
  }
  const url = new URL("https://api.themoviedb.org/3" + req.path);
  const query = req.query;
  for (const key of ["query", "with_genres", "with_original_language", "sort_by", "vote_count.gte", "append_to_response"]) {
    const value = query[key];
    if (value !== undefined && (typeof value !== "string" || value.length > 512)) {
      res.status(400).json({ error: "Invalid catalog parameter" });
      return;
    }
    if (typeof value === "string") url.searchParams.set(key, value);
  }
  const key = url.pathname + url.search;
  const cacheable = !url.searchParams.has("query") && !req.path.toLowerCase().startsWith("/search/");
  const cached = cacheable ? responses.get(key) : undefined;
  if (cached !== undefined) {
    const seconds = Math.max(0, Math.floor(responses.getRemainingTTL(key) / 1000));
    res.set("Cache-Control", `public, max-age=${Math.min(60, seconds)}, s-maxage=${seconds}`).type("json").send(cached);
    return;
  }

  try {
    let request = pending.get(key);
    if (!request) {
      if (pending.size >= 48) {
        res.set("Retry-After", "2").status(503).json({ error: "Catalog busy" });
        return;
      }
      url.searchParams.set("api_key", config.TMDB_API_KEY);
      request = fetchCatalog(url).then((result) => {
        if (cacheable && result.status === 200) responses.set(key, result.body);
        return result;
      }).finally(() => pending.delete(key));
      pending.set(key, request);
    }
    const { status, body } = await request;
    if (cacheable && status === 200) res.set("Cache-Control", "public, max-age=60, s-maxage=300");
    res.status(status).type("json").send(body);
  } catch {
    res.set("Cache-Control", "no-store").status(502).json({ error: "Catalog unavailable" });
  }
});

export default catalog;
