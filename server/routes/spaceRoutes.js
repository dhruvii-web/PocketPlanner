import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  createOrAppendSpace,
  deleteSpace,
  deleteSpaceMessage,
  getSpaces,
} from "../controllers/spaceController.js";

const router = express.Router();

router.route("/").get(protect, getSpaces).post(protect, createOrAppendSpace);
router.delete("/:id", protect, deleteSpace);
router.delete("/:id/messages/:messageId", protect, deleteSpaceMessage);

export default router;
