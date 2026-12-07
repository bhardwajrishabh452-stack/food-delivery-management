import {
  listNotificationsByUser,
  markAllNotificationsRead,
  markNotificationRead
} from "../repositories/notificationRepository.js";
import { runInMemoryTransaction } from "../repositories/unitOfWork.js";

export const getMyNotifications = (req, res) => {
  try {
    const notifications = listNotificationsByUser(req.user._id);
    const unreadCount = notifications.filter((entry) => !entry.isRead).length;
    return res.json({
      success: true,
      count: notifications.length,
      unreadCount,
      data: notifications
    });
  } catch (error) {
    console.error("[Notifications] Failed to list notifications", error);
    return res.status(500).json({ success: false, message: "Unable to load notifications" });
  }
};

export const readNotification = async (req, res) => {
  try {
    const updated = await runInMemoryTransaction(
      ["notifications"],
      () => markNotificationRead(req.params.id, req.user._id),
      req.user
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    return res.json({ success: true, data: updated });
  } catch (error) {
    console.error("[Notifications] Failed to mark read", error);
    return res.status(500).json({ success: false, message: "Unable to update notification" });
  }
};

export const readAllNotifications = async (req, res) => {
  try {
    const updatedCount = await runInMemoryTransaction(
      ["notifications"],
      () => markAllNotificationsRead(req.user._id),
      req.user
    );
    return res.json({ success: true, data: { updatedCount } });
  } catch (error) {
    console.error("[Notifications] Failed to mark all read", error);
    return res.status(500).json({ success: false, message: "Unable to update notifications" });
  }
};
