import { expect, spyOn, test } from "bun:test";
import express from "express";
import { once } from "node:events";

test("catalog forwards supported queries and keeps credentials upstream", async () => {
  const env = { ...process.env };
  Object.assign(process.env, {
    DATABASE_URL: "postgresql://localhost/test",
    JWT_SECRET: "x".repeat(64),
    TMDB_API_KEY: "fixture",
    PORT: "8080",
  });
  const { default: catalog } = await import("./src/routes/catalog");
  for (const key of ["DATABASE_URL", "JWT_SECRET", "TMDB_API_KEY", "PORT"]) {
    if (env[key] === undefined) delete process.env[key];
    else process.env[key] = env[key];
  }
  const server = express().use("/api/catalog", catalog).listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing test port");
  const request = fetch;
  const base = `http://127.0.0.1:${address.port}/api/catalog`;
  const upstream = spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ results: [] }));
  try {
    const response = await request(base + "/search/multi?query=A%26B&api_key=other&extra=1");
    expect(await response.json()).toEqual({ results: [] });
    expect(String(upstream.mock.calls[0]?.[0])).toBe("https://api.themoviedb.org/3/search/multi?query=A%26B&api_key=fixture");
    expect((await request(base + "/account")).status).toBe(404);
    expect(upstream).toHaveBeenCalledTimes(1);
    upstream.mockResolvedValueOnce(new Response("fixture", { status: 429 }));
    const failed = await request(base + "/tv/42/season/0");
    expect(failed.status).toBe(429);
    expect(await failed.text()).not.toContain("fixture");
  } finally {
    upstream.mockRestore();
    server.close();
  }
});
