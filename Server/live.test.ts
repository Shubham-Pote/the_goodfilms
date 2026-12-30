import { expect, test } from "bun:test";
import { liveEventSchema, liveStreamSchema } from "./src/schemas";

test("live events reject blank titles and streams validate the selected source", () => {
  expect(liveEventSchema.safeParse({ title: "  " }).success).toBe(false);
  const stream = { name: "Main", streamType: "HLS", streamUrl: "https://media.example/main.m3u8" };
  expect(liveStreamSchema.safeParse(stream).success).toBe(true);
  expect(liveStreamSchema.safeParse({ ...stream, drmScheme: "Widevine" }).success).toBe(false);
  expect(liveStreamSchema.safeParse({ ...stream, drmScheme: "ClearKey" }).success).toBe(false);
  expect(liveStreamSchema.safeParse({ ...stream, origin: "bad\r\nvalue" }).success).toBe(false);
  expect(liveStreamSchema.safeParse({ ...stream, streamUrl: "file:///example" }).success).toBe(false);
});
