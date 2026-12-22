import { Router, type Request, type Response, type NextFunction } from "express";
import { authenticateSession } from "../middlewares/authMiddleware.js";
import { ProfileController } from "../controllers/profileController.js";
import { trustedOrigins } from "../auth.js";

const router = Router();

/**
 * Cookie-authenticated mutations need an explicit origin check in addition to
 * the session cookie's SameSite policy.
 */
function requireTrustedOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (origin && !trustedOrigins.includes(origin.replace(/\/+$/, ""))) {
    res.status(403).json({ error: "Origin not allowed" });
    return;
  }
  next();
}

router.get("/", authenticateSession, ProfileController.getProfile);
router.patch("/", authenticateSession, requireTrustedOrigin, ProfileController.updateProfile);

export default router;
