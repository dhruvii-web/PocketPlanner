import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  createReminder,
  deleteReminder,
  getReminders,
  updateReminder,
} from "../controllers/reminderController.js";

const router = express.Router();

router.route("/").get(protect, getReminders).post(protect, createReminder);
router.route("/:id").put(protect, updateReminder).delete(protect, deleteReminder);

export default router;
