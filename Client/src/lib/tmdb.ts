import { apiUrl } from "./api";

export const TMDB_IMG = "https://image.tmdb.org/t/p";

export function tmdbUrl(path: string, params?: Record<string, string>): string {
  const url = new URL(apiUrl("/api/catalog" + path), window.location.origin);
  for (const [name, value] of Object.entries(params ?? {})) {
    url.searchParams.set(name, value);
  }
  return url.href;
}
