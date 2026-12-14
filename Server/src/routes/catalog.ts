import { Router } from "express";
import { config } from "../config.js";

const catalog = Router();

catalog.get([
  "/trending/all/day", "/search/multi", "/discover/movie", "/discover/tv",
  "/movie/now_playing", "/movie/popular", "/movie/top_rated", "/movie/upcoming",
  "/tv/popular", "/tv/top_rated", "/tv/airing_today", "/tv/on_the_air",
  /^\/(movie|tv)\/\d+(\/(credits|similar))?$/,
  /^\/tv\/\d+\/season\/\d+$/,
], async (req, res) => {
  if (!config.TMDB_API_KEY) {
    res.status(503).json({ error: "Catalog is not configured" });
    return;
  }
  const url = new URL("https://api.themoviedb.org/3" + req.path);
  for (const key of ["query", "with_genres", "with_original_language", "sort_by", "vote_count.gte", "append_to_response"]) {
    const value = req.query[key];
    if (typeof value === "string") url.searchParams.set(key, value);
  }
  url.searchParams.set("api_key", config.TMDB_API_KEY);
  try {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      res.status(response.status).json({ error: "Catalog request failed" });
      return;
    }
    res.json(await response.json());
  } catch {
    res.status(502).json({ error: "Catalog unavailable" });
  }
});

export default catalog;
