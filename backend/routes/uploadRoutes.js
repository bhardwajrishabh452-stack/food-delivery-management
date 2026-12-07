import express from "express";
import { uploadVerificationDocument } from "../controllers/uploadController.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

const uploadLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 30,
  message: "Too many document uploads. Please try again later."
});

router.post(
  "/verification",
  uploadLimiter,
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    limit: "2mb"
  }),
  uploadVerificationDocument
);

export default router;
