const isDevelopment = process.env.NODE_ENV !== "production";
const defaultApiBase = isDevelopment
  ? "http://localhost:8080"
  : "https://the-goodfilmsbe.onrender.com";

let apiBase = defaultApiBase;
try {
  apiBase = process.env.BUN_PUBLIC_API_BASE_URL || defaultApiBase;
} catch {
  // Bun leaves unset public variables as process.env references in development.
}
export const API_BASE = apiBase.replace(/\/+$/, "");

export function apiUrl(path: string): string {
  // Ensure the path always starts with a single slash
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${cleanPath}`;
}