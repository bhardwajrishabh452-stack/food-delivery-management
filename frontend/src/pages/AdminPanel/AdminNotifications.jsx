import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import { api } from "../../services/api";
import { AdminLayout } from "../../components/Admin/AdminLayout";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";

export const AdminNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.notifications.getAll();
      if (res.success) setNotifications(res.data || []);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.notifications.markRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      setError(err.message || "Unable to mark notification as read.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setError("");
      await api.notifications.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setNotice("All notifications marked as read.");
    } catch (err) {
      setError(err.message || "Unable to update notifications.");
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AdminLayout
      title="Notifications Center"
      subtitle="Alerts for new restaurant & delivery rider registration requests."
      actions={
        <>
          {unreadCount > 0 && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleMarkAllRead}>
              <CheckCheck size={14} /> Mark All Read ({unreadCount})
            </button>
          )}
          <button type="button" className="btn btn-dark btn-sm" onClick={fetchNotifications} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </>
      }
    >
      <PageFeedback message={error} />
      <PageFeedback message={notice} type="success" />

      {loading ? (
        <PageLoading label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <div className="card" style={{ padding: "48px 24px", textAlign: "center", color: "var(--gray-500)" }}>
          <Bell size={34} color="var(--gray-400)" style={{ margin: "0 auto 10px" }} />
          <div style={{ fontWeight: 700, fontSize: "1.05rem", color: "var(--dark)" }}>No notifications yet</div>
          <p style={{ fontSize: "0.875rem", marginTop: "4px" }}>
            New restaurant and delivery rider registrations will appear here automatically.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {notifications.map((n) => (
            <div
              key={n._id}
              className="card"
              style={{
                padding: "16px 20px",
                borderLeft: n.isRead ? "4px solid var(--gray-200)" : "4px solid #10b981",
                background: n.isRead ? "#ffffff" : "#ecfdf5",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px"
              }}
            >
              <div>
                <div style={{ fontWeight: 800, color: "var(--dark)", fontSize: "0.95rem" }}>{n.title}</div>
                <div style={{ color: "var(--gray-600)", fontSize: "0.875rem", marginTop: "4px" }}>{n.message}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginTop: "6px" }}>
                  {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
                </div>
              </div>
              {!n.isRead && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => handleMarkRead(n._id)}>
                  Mark as Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};
