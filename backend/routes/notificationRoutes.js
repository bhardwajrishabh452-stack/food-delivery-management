import express from "express";
import {
  getMyNotifications,
  readAllNotifications,
  readNotification
} from "../controllers/notificationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getMyNotifications);
router.patch("/read-all", protect, readAllNotifications);
router.patch("/:id/read", protect, readNotification);

export default router;
