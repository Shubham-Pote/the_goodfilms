import { Router } from "express";
import { authenticateSession, requireTrustedOrigin } from "../middlewares/authMiddleware.js";
import { ProfileController } from "../controllers/profileController.js";

const router = Router();

router.get("/", authenticateSession, ProfileController.getProfile);
router.patch("/", authenticateSession, requireTrustedOrigin, ProfileController.updateProfile);

export default router;
