import { hasPoster, type CatalogItem } from "./tmdb";

function normalize(value: string) {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ");
}

export function searchResults(items: CatalogItem[], query: string) {
  const term = normalize(query);
  const matches = items.filter(hasPoster);
  if (!term) return matches;
  // Keep provider relevance within each group, including translated titles.
  const exact: CatalogItem[] = [];
  const prefix: CatalogItem[] = [];
  const other: CatalogItem[] = [];
  for (const item of matches) {
    const title = normalize(item.title || item.name || "");
    if (title === term) exact.push(item);
    else if (title.startsWith(term)) prefix.push(item);
    else other.push(item);
  }
  return [...exact, ...prefix, ...other];
}

export function recentSearches(userId?: string): string[] {
  if (!userId) return [];
  try {
    const values = JSON.parse(sessionStorage.getItem("search:" + userId) || "[]");
    return Array.isArray(values) ? values.filter((term) => typeof term === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function rememberSearch(userId?: string, term?: string) {
  if (!userId) return;
  try {
    const key = "search:" + userId;
    if (term === undefined) {
      sessionStorage.removeItem(key);
    } else if (term.trim() && term.length <= 200) {
      const rest = recentSearches(userId).filter((value) => normalize(value) !== normalize(term));
      sessionStorage.setItem(key, JSON.stringify([term.trim(), ...rest].slice(0, 5)));
    }
  } catch {
    // Search still works with storage disabled.
  }
}
