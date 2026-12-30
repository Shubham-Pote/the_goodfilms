import { z } from "zod";

export const signupSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
  gender: z.enum(["Male", "Female"]),
  profilePicture: z.string().optional(),
});

export const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

export const progressSchema = z.object({
  contentId: z.union([z.string(), z.number()]).transform(String), // TMDB sends numbers, we store as strings
  contentType: z.enum(["movie", "tv", "anime"]),
  progress: z.number().min(0).max(100),
  timestamp: z.number().optional(),
  duration: z.number().optional(),
  season: z.number().optional(),
  episode: z.number().optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProgressInput = z.infer<typeof progressSchema>;

export const liveEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().optional(),
  thumbnail: z.string().optional(),
  status: z.enum(["UPCOMING", "LIVE", "ENDED"]).default("UPCOMING"),
});

const streamUrl = z.url({ protocol: /^https?$/ }).refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password;
}, "Use an HTTP or HTTPS URL without embedded credentials");
const header = z.string().regex(/^[^\r\n]*$/, "Invalid header value").optional();

export const liveStreamSchema = z.object({
  name: z.string().trim().min(1, "Stream name is required"),
  streamUrl,
  streamType: z.enum(["DASH", "HLS"]),
  drmScheme: z.string().optional(),
  drmKeyId: z.string().optional(),
  drmKey: z.string().optional(),
  licenseUrl: streamUrl.optional(),
  referer: header,
  cookie: header,
  origin: header,
  userAgent: header,
}).refine((data) => data.drmScheme !== "ClearKey" || (data.drmKeyId && data.drmKey),
  "ClearKey requires both an ID and a key")
  .refine((data) => data.drmScheme !== "Widevine" || data.licenseUrl,
    "Widevine requires a license URL");

export type LiveEventInput = z.infer<typeof liveEventSchema>;
export type LiveStreamInput = z.infer<typeof liveStreamSchema>;
