import { Router } from "express";
import { pipeline } from "node:stream/promises";
import { prisma } from "../db.js";

const router = Router();

router.all("/", async (req, res) => {
  const { streamId, url } = req.query;
  if (typeof streamId !== "string" || typeof url !== "string" || !URL.canParse(url)) {
    return res.status(400).json({ error: "A stream and URL are required" });
  }
  const target = new URL(url);
  if (!["https:", "http:"].includes(target.protocol) || target.username || target.password) {
    return res.sendStatus(400);
  }

  const controller = new AbortController();
  res.on("close", () => controller.abort());
  try {
    const stream = await prisma.liveStream.findUnique({
      where: { id: streamId },
      select: { streamUrl: true, licenseUrl: true, referer: true, origin: true, cookie: true, userAgent: true },
    });
    if (!stream) return res.sendStatus(404);

    const isLicense = stream.licenseUrl && target.href === new URL(stream.licenseUrl).href;
    const isMedia = target.origin === new URL(stream.streamUrl).origin;
    if (!isLicense && !isMedia) return res.sendStatus(403);
    if (req.method !== "GET" && req.method !== "HEAD" && !(isLicense && req.method === "POST")) {
      return res.sendStatus(405);
    }

    const headers = new Headers({ "User-Agent": stream.userAgent || "Mozilla/5.0" });
    if (stream.referer) headers.set("Referer", stream.referer);
    if (stream.origin) headers.set("Origin", stream.origin);
    if (stream.cookie) headers.set("Cookie", stream.cookie);
    if (req.headers.range) headers.set("Range", req.headers.range);
    if (req.headers["content-type"]) headers.set("Content-Type", req.headers["content-type"]);

    const response = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === "POST" ? req.body : undefined,
      redirect: "error",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]),
    });
    res.status(response.status).set({
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    });
    for (const name of ["content-type", "content-range", "accept-ranges"]) {
      const value = response.headers.get(name);
      if (value) res.set(name, value);
    }
    if (!response.body) return res.end();
    await pipeline(response.body, res);
  } catch {
    if (!res.headersSent && !res.destroyed) res.status(502).json({ error: "Stream unavailable" });
  }
});

export default router;
