import { expect, mock, spyOn, test } from "bun:test";
import express from "express";
import { once } from "node:events";

test("media proxy checks the configured origin and relays byte ranges with server headers", async () => {
  const findUnique = async () => ({
    id: "1", eventId: "1", name: "Test", streamType: "HLS", streamUrl: "https://media.example/main.m3u8",
    cookie: "fixture", createdAt: new Date(), referer: null, origin: null, userAgent: null,
    licenseUrl: null, drmScheme: null, drmKey: null, drmKeyId: null,
  });
  mock.module("./src/db.js", () => ({ prisma: { liveStream: { findUnique } } }));
  const { default: proxy } = await import("./src/routes/proxyRoutes");
  const server = express().use(proxy).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing test port");
  const base = `http://127.0.0.1:${address.port}/?streamId=1&url=`;
  const request = fetch;
  const upstream = spyOn(globalThis, "fetch").mockResolvedValue(
    new Response("abc", { status: 206, headers: { "content-range": "bytes 0-2/9" } }),
  );
  try {
    expect((await request(base + "https://other.example/")).status).toBe(403);
    expect(upstream).toHaveBeenCalledTimes(0);
    const response = await request(base + "https://media.example/part.ts&cookie=ignored", {
      headers: { range: "bytes=0-2" },
    });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 0-2/9");
    expect(await response.text()).toBe("abc");
    const options = upstream.mock.calls[0]?.[1];
    expect(options?.redirect).toBe("error");
    const headers = new Headers(options?.headers);
    expect(headers.get("range")).toBe("bytes=0-2");
    expect(headers.get("cookie")).toBe("fixture");
  } finally {
    upstream.mockRestore();
    mock.restore();
    server.close();
  }
});
