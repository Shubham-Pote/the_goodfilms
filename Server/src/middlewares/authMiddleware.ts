import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth.js";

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
    res.status(401).json({ error: "Access denied, invalid session" });
  }
};

export const isAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Access denied. Admins only." });
    return;
  }
  next();
};
