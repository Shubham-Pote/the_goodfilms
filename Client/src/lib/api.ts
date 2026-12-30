const isDevelopment = process.env.NODE_ENV !== "production";
// In production the browser talks to the API through the frontend origin
// (see vercel.json), which keeps the session cookie first-party.
const defaultApiBase = isDevelopment ? "http://localhost:8080" : "";

let configuredBase: string | undefined;
try {
  configuredBase = process.env.BUN_PUBLIC_API_BASE_URL;
} catch {
  // Bun leaves unset public variables as process.env references in development.
}

export const API_BASE = (configuredBase ?? defaultApiBase).replace(/\/+$/, "");

export function apiUrl(path: string): string {
  // Ensure the path always starts with a single slash
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${cleanPath}`;
}

/**
 * Absolute URL on the origin the user is browsing. Better Auth resolves
 * relative callback URLs against the API base, so OAuth redirects back to the
 * frontend need the full origin.
 */
export function appUrl(path = "/"): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (typeof window === "undefined") return cleanPath;
  return `${window.location.origin}${cleanPath}`;
}

export async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.error === "string") return data.error;
    if (typeof data?.message === "string") return data.message;
  } catch {
    // Non-JSON error bodies fall through to the generic message.
  }
  return fallback;
}

export async function requestJson<T>(path: string, fallback: string, options: RequestInit = {}): Promise<T> {
  const timeout = AbortSignal.timeout(15_000);
  const response = await fetch(apiUrl(path), {
    credentials: "include",
    ...options,
    signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
  });
  if (!response.ok) throw new Error(await readError(response, fallback));
  return response.json();
}
