import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { lastLoginMethod, username } from "better-auth/plugins";
import { verifyPassword } from "better-auth/crypto";
import bcrypt from "bcrypt";
import { prisma } from "./db.js";
import { config } from "./config.js";
import { sendAuthEmail } from "./lib/email.js";

const BCRYPT_HASH = /^\$2[aby]\$\d{2}\$/;

export const trustedOrigins = [
  config.FRONTEND_URL,
  ...(config.FRONTEND_ORIGINS ?? "").split(","),
  "http://localhost:3000",
  "http://localhost:5173",
]
  .map((origin) => origin?.trim().replace(/\/+$/, ""))
  .filter((origin): origin is string => Boolean(origin));

const googleProvider = config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
  ? {
      google: {
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
        prompt: "select_account" as const,
      },
    }
  : {};

export const auth = betterAuth({
  appName: "The Good Films",
  baseURL: config.BETTER_AUTH_URL ?? `http://localhost:${config.PORT}`,
  basePath: "/api/auth",
  secret: config.BETTER_AUTH_SECRET,
  trustedOrigins,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  user: {
    fields: {
      // Keep using the existing avatar column instead of adding a duplicate.
      image: "profilePicture",
    },
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "USER",
        input: false,
      },
      gender: {
        type: "string",
        required: false,
        input: true,
      },
      description: {
        type: "string",
        required: false,
        input: true,
      },
      emailIsPlaceholder: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
    changeEmail: {
      enabled: true,
    },
  },
  emailAndPassword: {
    enabled: true,
    // Legacy accounts may use six-character passwords. New passwords are
    // still hashed with Better Auth's default algorithm.
    minPasswordLength: 6,
    autoSignIn: true,
    password: {
      verify: async ({ hash, password }) => {
        if (BCRYPT_HASH.test(hash)) {
          return bcrypt.compare(password, hash);
        }
        return verifyPassword({ hash, password });
      },
    },
    sendResetPassword: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Reset your The Good Films password",
        text: `Open this link to choose a new password: ${url}`,
      });
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Verify your email for The Good Films",
        text: `Open this link to verify your email: ${url}`,
      });
    },
  },
  socialProviders: googleProvider,
  account: {
    accountLinking: {
      enabled: true,
      // Existing accounts have no verified email, so Google is linked
      // explicitly from the profile instead of by email matching.
      disableImplicitLinking: true,
      // Legacy username accounts carry a private placeholder address, which
      // never matches the Google email. Linking is always explicit from the
      // signed-in profile, so allow connecting a different Google email.
      allowDifferentEmails: true,
      // When a signed-in user connects Google, copy its name and profile
      // picture so the profile reflects the Google account. Local email stays.
      updateUserInfoOnLink: true,
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    lastLoginMethod({
      customResolveMethod: (ctx) => ctx.path === "/sign-in/username" ? "username" : null,
    }),
    username({
      minUsernameLength: 3,
      maxUsernameLength: 30,
      usernameValidator: (value) => /^[A-Za-z0-9_.]+$/.test(value),
    }),
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const email = String(user.email ?? "").toLowerCase();
          const isPlaceholder = email.endsWith("@users.invalid");
          const username = typeof user.username === "string" ? user.username : "";
          const name = String(user.name ?? "").trim() || username || email.split("@")[0] || "Member";
          return {
            data: {
              ...user,
              name,
              // Roles are assigned by the server only, never by request input.
              role: "USER",
              emailIsPlaceholder: isPlaceholder,
              emailVerified: isPlaceholder ? false : user.emailVerified,
            },
          };
        },
      },
      update: {
        before: async (user) => {
          if (typeof user.email === "string") {
            return { data: { ...user, emailIsPlaceholder: user.email.toLowerCase().endsWith("@users.invalid") } };
          }
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/username": { window: 60, max: 10 },
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 10 },
    },
  },
  advanced: {
    cookiePrefix: "the-goodfilms",
    database: {
      generateId: "uuid",
    },
  },
});

export type Session = typeof auth.$Infer.Session;
