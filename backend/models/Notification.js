import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    role: {
      type: String,
      enum: ["customer", "restaurant", "rider", "admin"],
      required: true
    },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    reason: { type: String, default: null },
    status: { type: String, default: null },
    relatedEntityId: { type: String, default: null },
    isRead: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const Notification =
  mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
