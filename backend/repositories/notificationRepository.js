import { db } from "../models/store.js";
import { clone } from "./clone.js";

export const listNotificationsByUser = (userId) =>
  clone(
    db.notifications
      .filter((entry) => String(entry.userId) === String(userId))
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
  );

export const listAllNotifications = () =>
  clone(
    [...db.notifications].sort((a, b) =>
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    )
  );

export const createNotification = (notification) => {
  db.notifications.unshift(clone(notification));
  return clone(notification);
};

export const markNotificationRead = (notificationId, userId) => {
  const index = db.notifications.findIndex(
    (entry) => String(entry._id) === String(notificationId) && String(entry.userId) === String(userId)
  );
  if (index < 0) return null;
  db.notifications[index] = {
    ...db.notifications[index],
    isRead: true,
    updatedAt: new Date().toISOString()
  };
  return clone(db.notifications[index]);
};

export const markAllNotificationsRead = (userId) => {
  const now = new Date().toISOString();
  let updatedCount = 0;
  db.notifications = db.notifications.map((entry) => {
    if (String(entry.userId) === String(userId) && !entry.isRead) {
      updatedCount += 1;
      return { ...entry, isRead: true, updatedAt: now };
    }
    return entry;
  });
  return updatedCount;
};
