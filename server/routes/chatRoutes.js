import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  askPocketGuideStandalone,
  createThread,
  deleteThread,
  getThreads,
  renameThread,
  sendMessageToThread,
} from "../controllers/chatController.js";

const router = express.Router();

router.post("/ask", protect, askPocketGuideStandalone);
router.route("/").get(protect, getThreads).post(protect, createThread);
router.route("/:id").put(protect, renameThread).delete(protect, deleteThread);
router.post("/:id/messages", protect, sendMessageToThread);

export default router;
