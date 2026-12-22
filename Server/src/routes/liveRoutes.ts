import { Router } from "express";
import { authenticateSession, isAdmin } from "../middlewares/authMiddleware.js";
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

// Registered users only:
router.get("/", authenticateSession, getLiveEvents);
router.get("/:id", authenticateSession, getLiveEvent);

// Admin only routes
router.post("/", authenticateSession, isAdmin, createLiveEvent);
router.put("/:id", authenticateSession, isAdmin, updateLiveEvent);
router.delete("/:id", authenticateSession, isAdmin, deleteLiveEvent);

// Streams
router.post("/:eventId/streams", authenticateSession, isAdmin, addStreamToEvent);
router.delete("/streams/:streamId", authenticateSession, isAdmin, deleteStream);

export default router;
