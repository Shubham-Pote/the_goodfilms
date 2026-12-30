import { Router } from "express";
import { authenticateSession, isAdmin, requireTrustedOrigin } from "../middlewares/authMiddleware.js";
import {
  getLiveEvents,
  getLiveEvent,
  createLiveEvent,
  updateLiveEvent,
  deleteLiveEvent,
  addStreamToEvent,
  deleteStream
} from "../controllers/liveController.js";

const router = Router();
router.use(authenticateSession);

// Registered users only:
router.get("/", getLiveEvents);
router.get("/:id", getLiveEvent);

// Admin only routes
router.use(requireTrustedOrigin, isAdmin);
router.post("/", createLiveEvent);
router.put("/:id", updateLiveEvent);
router.delete("/:id", deleteLiveEvent);

// Streams
router.post("/:eventId/streams", addStreamToEvent);
router.delete("/streams/:streamId", deleteStream);

export default router;
