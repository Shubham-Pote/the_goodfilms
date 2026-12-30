import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth, trustedOrigins } from "../auth.js";

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: string;
    username?: string | null;
  };
}

/**
 * Resolves the Better Auth session from the request cookie and exposes the
 * authoritative user id and role. Browser-supplied roles or old JWTs are
 * never trusted.
 */
export const authenticateSession = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      res.status(401).json({ error: "Access denied, no active session" });
      return;
    }

    req.user = {
      id: session.user.id,
      role: session.user.role ?? "USER",
      username: session.user.username ?? null,
    };
    next();
  } catch (error) {
    console.error("Session lookup failed", error);
    res.status(503).json({ error: "Session service temporarily unavailable" });
  }
};

export const isAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Access denied. Admins only." });
    return;
  }
  next();
};

/**
 * Cookie-authenticated mutations need an explicit origin check in addition to
 * the session cookie's SameSite policy.
 */
export function requireTrustedOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (origin && !trustedOrigins.includes(origin.replace(/\/+$/, ""))) {
    res.status(403).json({ error: "Origin not allowed" });
    return;
  }
  next();
}
