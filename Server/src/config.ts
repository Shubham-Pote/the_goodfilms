import { z } from "zod";

export const config = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().regex(/\S/, "Set JWT_SECRET in Server/.env"),
  TMDB_API_KEY: z.string().trim().optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
}).parse(process.env);

if (config.JWT_SECRET.length < 32) {
  console.warn("JWT_SECRET is short. Schedule a rotation to a random 32-byte secret.");
}
if (!config.TMDB_API_KEY) {
  console.warn("Set TMDB_API_KEY in Server/.env to enable the catalog.");
}
