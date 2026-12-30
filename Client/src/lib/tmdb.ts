import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { catalogCache } from "./catalogCache";
import type { TitleDetails } from "./title";
import { apiUrl } from "./api";

export const TMDB_IMG = "https://image.tmdb.org/t/p";

export function tmdbUrl(path: string, params?: Record<string, string>): string {
  const url = new URL(apiUrl("/api/catalog" + path), globalThis.location?.origin ?? "http://localhost");
  for (const [name, value] of Object.entries(params ?? {})) {
    url.searchParams.set(name, value);
  }
  return url.href;
}

export interface CatalogItem {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string;
  overview?: string;
  media_type?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
}

export function catalogQuery<T>(path: string, params?: Record<string, string>) {
  const url = tmdbUrl(path, params);
  return queryOptions<T>({
    queryKey: ["catalog", url],
    staleTime: 5 * 60_000,
    persister: path.startsWith("/search/") || new URL(url).searchParams.has("query")
      ? undefined : catalogCache.persisterFn,
    networkMode: "offlineFirst",
    retry: (failures, error) => failures < 1 && (error instanceof TypeError || error.name === "TimeoutError"),
    retryDelay: 500,
    queryFn: async ({ signal }): Promise<T> => {
      const response = await fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      });
      if (!response.ok) throw new Error("Catalog request failed");
      return response.json();
    },
  });
}

export function titleQuery(type: string, id: string | number) {
  return {
    ...catalogQuery<TitleDetails>(`/${type}/${id}`, { append_to_response: "credits,similar" }),
    staleTime: 30 * 60_000,
  };
}

// Shared by all posters in this tab. Never queue work after the viewer moves on.
const starts: number[] = [];
let active = 0;

export async function prefetchTitle(client: QueryClient, type: string, id: number) {
  if (active >= 2) return;
  const query = titleQuery(type, id);
  const state = client.getQueryState(query.queryKey);
  const now = Date.now();
  if (state && (state.fetchStatus !== "idle" ||
    (state.data !== undefined && !state.isInvalidated && now - state.dataUpdatedAt < query.staleTime))) return;

  while (starts.length && now - starts[0]! >= 60_000) starts.shift();
  if (starts.length >= 5) return;
  starts.push(now);
  active++;
  try {
    await client.prefetchQuery({ ...query, retry: false });
  } finally {
    active--;
  }
}

export function posterSources(path: string) {
  return [185, 342, 500, 780].map((width) => `${TMDB_IMG}/w${width}${path} ${width}w`).join(", ");
}

export function useCollection(path: string, enabled = true, params?: Record<string, string>) {
  return useQuery({
    ...catalogQuery<{ results: CatalogItem[] }>(path, params),
    enabled,
    select: (data) => {
      if (!Array.isArray(data.results)) throw new Error("Invalid catalog response");
      return data.results;
    },
  });
}

export function hasPoster(item: CatalogItem) {
  return item.poster_path && (!item.media_type || item.media_type === "movie" || item.media_type === "tv");
}
