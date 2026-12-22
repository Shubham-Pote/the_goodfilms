import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().regex(/\S/, "Set JWT_SECRET in Server/.env"),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.url().optional(),
  FRONTEND_URL: z.url().optional(),
  FRONTEND_ORIGINS: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().trim().optional(),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional(),
  RESEND_API_KEY: z.string().trim().optional(),
  EMAIL_FROM: z.string().trim().optional(),
  TMDB_API_KEY: z.string().trim().optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
});

const env = envSchema.parse(process.env);

export const config = {
  ...env,
  // Better Auth needs a signing secret. Prefer its own variable so the two
  // systems can be rotated independently, but keep local setup working.
  BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET ?? env.JWT_SECRET,
};

if (config.BETTER_AUTH_SECRET.length < 32) {
  console.warn("Auth secret is short. Set BETTER_AUTH_SECRET to a random 32-byte secret.");
}
if (!config.TMDB_API_KEY) {
  console.warn("Set TMDB_API_KEY in Server/.env to enable the catalog.");
}
if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET) {
  console.warn("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Server/.env to enable Google sign-in.");
}
