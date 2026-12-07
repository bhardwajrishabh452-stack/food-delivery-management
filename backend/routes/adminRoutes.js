import express from "express";
import {
  adminLogin,
  approveRestaurant,
  approveRider,
  getAdminAccounts,
  getAdminCustomers,
  getAdminOrders,
  getAdminRestaurants,
  getAdminRiders,
  getAdminStats,
  getPendingRestaurants,
  getPendingRiders,
  rejectRestaurant,
  rejectRider,
  setAccountActive,
  setAccountApproval,
  suspendRider
} from "../controllers/adminController.js";
import { serveAdminDocument } from "../controllers/uploadController.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

const adminLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many administrator sign-in attempts. Please try again later."
});

router.post("/login", adminLoginLimiter, adminLogin);

router.get("/stats", protect, requireRole("admin"), getAdminStats);

router.get("/restaurants", protect, requireRole("admin"), getAdminRestaurants);
router.get("/restaurants/pending", protect, requireRole("admin"), getPendingRestaurants);
router.patch("/restaurants/:id/approve", protect, requireRole("admin"), approveRestaurant);
router.patch("/restaurants/:id/reject", protect, requireRole("admin"), rejectRestaurant);

router.get("/riders", protect, requireRole("admin"), getAdminRiders);
router.get("/riders/pending", protect, requireRole("admin"), getPendingRiders);
router.patch("/riders/:id/approve", protect, requireRole("admin"), approveRider);
router.patch("/riders/:id/reject", protect, requireRole("admin"), rejectRider);
router.patch("/riders/:id/suspend", protect, requireRole("admin"), suspendRider);

router.get("/customers", protect, requireRole("admin"), getAdminCustomers);
router.get("/orders", protect, requireRole("admin"), getAdminOrders);
router.get("/documents/:documentId", protect, requireRole("admin"), serveAdminDocument);

router.get("/accounts", protect, requireRole("admin"), getAdminAccounts);
router.patch("/accounts/:id/status", protect, requireRole("admin"), setAccountActive);
router.patch("/accounts/:id/approval", protect, requireRole("admin"), setAccountApproval);

export default router;
