import React, { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { api } from "../services/api";

export const UserNotificationsBanner = () => {
  const [unread, setUnread] = useState([]);

  useEffect(() => {
    let active = true;
    api.notifications.getAll()
      .then((res) => {
        if (active && res.success) {
          setUnread((res.data || []).filter((n) => !n.isRead));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const dismiss = async (id) => {
    setUnread((prev) => prev.filter((n) => n._id !== id));
    try {
      await api.notifications.markRead(id);
    } catch {
      // ignore read failure
    }
  };

  if (unread.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "18px" }}>
      {unread.slice(0, 3).map((item) => (
        <div
          key={item._id}
          className={`page-feedback ${item.status === "rejected" ? "page-feedback-error" : "page-feedback-success"}`}
          style={{
            margin: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Bell size={16} />
            <div>
              <strong>{item.title}:</strong> {item.message}
            </div>
          </div>
          <button
            type="button"
            onClick={() => dismiss(item._id)}
            aria-label="Dismiss notification"
            style={{ background: "transparent", color: "inherit", padding: "4px" }}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};
