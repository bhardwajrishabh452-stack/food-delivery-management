import React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Mail, Lock, LogOut, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { AdminLayout } from "../../components/Admin/AdminLayout";

export const AdminProfile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <AdminLayout
      title="Administrator Profile"
      subtitle="Account details and security enforcement status for the FDS Admin Portal."
    >
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
        <div className="card" style={{ padding: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "20px" }}>
            <div
              style={{
                width: "54px",
                height: "54px",
                borderRadius: "14px",
                background: "#064e3b",
                color: "#34d399",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <ShieldCheck size={28} />
            </div>
            <div>
              <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--dark)" }}>
                {user?.name || "Platform Administrator"}
              </h2>
              <span className="badge badge-success">Role: Platform Admin</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.9rem", color: "var(--gray-700)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Mail size={16} color="#065f46" />
              <span>{user?.email}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Lock size={16} color="#065f46" />
              <span>JWT Bearer Authentication Active (24h sliding expiry)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-outline"
            style={{ marginTop: "22px", color: "#dc2626", borderColor: "#fecaca" }}
          >
            <LogOut size={16} /> Sign Out of Admin Portal
          </button>
        </div>

        <div className="card" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b", marginBottom: "14px" }}>
            Security Controls Active
          </h3>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.875rem", color: "var(--gray-700)" }}>
            {[
              "Public administrator self-registration is disabled",
              "Server-side JWT + RBAC enforcement on every /api/admin route",
              "Pending & rejected restaurants hidden from customer catalog",
              "Pending, rejected & suspended riders blocked from dispatch",
              "Private verification documents served only to authenticated admins",
              "Full audit history recorded for every approval and rejection"
            ].map((item) => (
              <li key={item} style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                <CheckCircle2 size={16} color="#10b981" style={{ marginTop: "2px", flexShrink: 0 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AdminLayout>
  );
};
