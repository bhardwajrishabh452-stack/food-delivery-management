import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import {
  LayoutDashboard,
  Store,
  ClipboardCheck,
  Bike,
  UserCheck,
  Users,
  ShoppingBag,
  CreditCard,
  BarChart3,
  Bell,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Tag
} from "lucide-react";

export const ApplicationStatusBadge = ({ status }) => {
  const styles = {
    approved: { bg: "#dcfce7", color: "#166534", border: "#86efac", label: "Approved" },
    pending: { bg: "#fef3c7", color: "#92400e", border: "#fcd34d", label: "Pending" },
    rejected: { bg: "#fee2e2", color: "#991b1b", border: "#fca5a5", label: "Rejected" },
    suspended: { bg: "#e2e8f0", color: "#334155", border: "#cbd5e1", label: "Suspended" }
  };
  const cfg = styles[status] || styles.pending;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 10px",
        borderRadius: "9999px",
        fontSize: "0.75rem",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.4px",
        background: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`
      }}
    >
      {cfg.label}
    </span>
  );
};

export const AdminLayout = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState({
    pendingRestaurants: 0,
    pendingRiders: 0,
    unreadNotifications: 0
  });

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    const loadCounts = async () => {
      try {
        const res = await api.admin.getStats();
        if (active && res.success) {
          setCounts({
            pendingRestaurants: res.data.pendingRestaurants || 0,
            pendingRiders: res.data.pendingRiders || 0,
            unreadNotifications: res.data.unreadNotifications || 0
          });
        }
      } catch {
        // ignore background badge refresh failures
      }
    };
    loadCounts();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  const navItems = [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/admin/restaurants", label: "Restaurant Management", icon: Store, end: true },
    {
      to: "/admin/restaurants/approvals",
      label: "Restaurant Approvals",
      icon: ClipboardCheck,
      badge: counts.pendingRestaurants
    },
    { to: "/admin/riders", label: "Rider Management", icon: Bike, end: true },
    {
      to: "/admin/riders/approvals",
      label: "Rider Approvals",
      icon: UserCheck,
      badge: counts.pendingRiders
    },
    { to: "/admin/customers", label: "Customer Management", icon: Users },
    { to: "/admin/orders", label: "Order Management", icon: ShoppingBag },
    { to: "/admin/payments", label: "Payments & Settlements", icon: CreditCard },
    { to: "/admin/coupons", label: "Coupons & Offers", icon: Tag },
    { to: "/admin/reports", label: "Reports & Analytics", icon: BarChart3 },
    {
      to: "/admin/notifications",
      label: "Notifications",
      icon: Bell,
      badge: counts.unreadNotifications
    },
    { to: "/admin/profile", label: "Admin Profile", icon: ShieldCheck }
  ];

  return (
    <div className="admin-shell">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Responsive Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Admin Portal navigation">
        <div className="admin-sidebar-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div className="admin-brand-badge">
              <ShieldCheck size={20} color="#34d399" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: "1rem", color: "#ffffff" }}>FDS Admin</div>
              <div style={{ fontSize: "0.72rem", color: "#a7f3d0" }}>Operations Portal</div>
            </div>
          </div>
          <button
            type="button"
            className="admin-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="admin-nav-badge">{item.badge}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <button
            type="button"
            onClick={handleLogout}
            className="admin-logout-btn"
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-workspace">
        <div className="admin-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 style={{ fontSize: "1.45rem", fontWeight: 800, color: "#064e3b", lineHeight: 1.2 }}>
                {title}
              </h1>
              {subtitle && (
                <p style={{ fontSize: "0.85rem", color: "var(--gray-500)", marginTop: "2px" }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            {actions}
            <div className="admin-user-chip">
              <ShieldCheck size={15} color="#065f46" />
              <span>{user?.name || "Platform Administrator"}</span>
            </div>
          </div>
        </div>

        <div className="admin-body">{children}</div>
      </div>
    </div>
  );
};
