import { serve } from "bun";
import index from "./index.html";

// When the app is served from its own origin, /api/* is proxied to the API.
// That keeps the Better Auth session cookie first-party in browsers that
// block third-party cookies. Vercel performs the same rewrite in vercel.json.
function resolveUpstream(): string {
  const configured = process.env.API_UPSTREAM_URL || process.env.BUN_PUBLIC_API_BASE_URL;
  const fallback = process.env.NODE_ENV === "production"
    ? "https://the-goodfilms-api.vercel.app"
    : "http://localhost:8080";
  return (configured || fallback).replace(/\/+$/, "");
}

const upstream = resolveUpstream();

async function proxyApi(request: Request): Promise<Response> {
  if (!upstream) {
    return Response.json({ error: "API upstream is not configured" }, { status: 502 });
  }

  const incoming = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  try {
    const response = await fetch(`${upstream}${incoming.pathname}${incoming.search}`, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "manual",
    });

    const responseHeaders = new Headers(response.headers);
    const cookies = response.headers.getSetCookie?.() ?? [];
    if (cookies.length > 0) {
      responseHeaders.delete("set-cookie");
      for (const cookie of cookies) responseHeaders.append("set-cookie", cookie);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("API proxy request failed", error);
    return Response.json({ error: "The API is unavailable. Please try again." }, { status: 502 });
  }
}

const server = serve({
  hostname: "0.0.0.0",
  port: Number(process.env.PORT || 3000),
  routes: {
    "/favicon.ico": new Response(Bun.file(new URL("../public/favicon.ico", import.meta.url))),
    "/apple-touch-icon.png": new Response(Bun.file(new URL("../public/apple-touch-icon.png", import.meta.url))),
    "/social-card.jpg": new Response(Bun.file(new URL("../public/social-card.jpg", import.meta.url))),
    // Proxy API and auth requests to the Express server.
    "/api/*": proxyApi,
    // Serve index.html for all unmatched routes.
    "/*": index,
  },

  development: process.env.NODE_ENV !== "production" && {
    // Enable browser hot reloading in development
    hmr: true,

    // Echo console logs from the browser to the client
    console: true,
  },
});

console.log(`🚀 Server running at ${server.url}`);
