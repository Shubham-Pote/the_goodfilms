import catalog from "./catalog.js";
import { Router } from "express";
import profileRoutes from "./profileRoutes.js";
import movieRoutes from "./movieRoutes.js";
import liveRoutes from "./liveRoutes.js";

const router = Router();

router.use("/catalog", catalog);
// Authentication itself is handled by Better Auth at /api/auth/*.
router.use("/profile", profileRoutes);
router.use("/movies", movieRoutes);
router.use("/live", liveRoutes);

export default router;
