import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { PageLoading } from "./components/PageFeedback";
import { api } from "./services/api";

// Pages
import { HomePage } from "./pages/Customer/HomePage";
import { RestaurantDetailPage } from "./pages/Customer/RestaurantDetailPage";
import { CartPage } from "./pages/Customer/CartPage";
import { CheckoutPage } from "./pages/Customer/CheckoutPage";
import { LiveTrackingPage } from "./pages/Customer/LiveTrackingPage";
import { MyOrdersPage } from "./pages/Customer/MyOrdersPage";

// Restaurant Panel
import { RestaurantDashboard } from "./pages/RestaurantPanel/RestaurantDashboard";
import { MenuManagement } from "./pages/RestaurantPanel/MenuManagement";
import { RestaurantEarnings } from "./pages/RestaurantPanel/RestaurantEarnings";

// Delivery Panel
import { DeliveryDashboard } from "./pages/DeliveryPanel/DeliveryDashboard";

// Admin Portal
import { AdminLoginPage } from "./pages/AdminPanel/AdminLoginPage";
import { AdminDashboard } from "./pages/AdminPanel/AdminDashboard";
import { RestaurantList } from "./pages/AdminPanel/RestaurantList";
import { RestaurantApprovals } from "./pages/AdminPanel/RestaurantApprovals";
import { RiderList } from "./pages/AdminPanel/RiderList";
import { RiderApprovals } from "./pages/AdminPanel/RiderApprovals";
import { CustomerManagement } from "./pages/AdminPanel/CustomerManagement";
import { OrderManagement } from "./pages/AdminPanel/OrderManagement";
import { PaymentsSettlements } from "./pages/AdminPanel/PaymentsSettlements";
import { ReportsAnalytics } from "./pages/AdminPanel/ReportsAnalytics";
import { AdminNotifications } from "./pages/AdminPanel/AdminNotifications";
import { AdminProfile } from "./pages/AdminPanel/AdminProfile";
import { SettlementsDashboard } from "./pages/AdminPanel/SettlementsDashboard";
import { CouponManagement } from "./pages/AdminPanel/CouponManagement";
import { RestaurantOperations } from "./pages/AdminPanel/RestaurantOperations";
import { PaymentsDashboard } from "./pages/AdminPanel/PaymentsDashboard";
import { AccountManagement } from "./pages/AdminPanel/AccountManagement";

// Auth
import { LoginPage } from "./pages/Auth/LoginPage";
import { RegisterPage } from "./pages/Auth/RegisterPage";

const PendingApprovalScreen = ({ user }) => {
  const { refreshUser, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let active = true;
    api.notifications.getAll()
      .then((res) => {
        if (active && res.success) setNotifications(res.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?._id]);

  const handleRefresh = async () => {
    try {
      setChecking(true);
      await refreshUser();
    } finally {
      setChecking(false);
    }
  };

  const isRejected = user.status === "rejected";

  return (
    <div className="card" style={{ maxWidth: "660px", margin: "48px auto", padding: "32px" }}>
      <div style={{ textAlign: "center", marginBottom: "20px" }}>
        <span className={`badge ${isRejected ? "badge-non-veg" : "badge-warning"}`} style={{ marginBottom: "10px" }}>
          {isRejected ? "Application Rejected" : "Pending Platform Approval"}
        </span>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--dark)" }}>
          {isRejected ? "Registration Not Approved" : "Account Pending Approval"}
        </h1>
        <p style={{ color: "var(--gray-500)", marginTop: "8px", fontSize: "0.95rem" }}>
          {isRejected
            ? `Your ${user.role === "restaurant" ? "restaurant" : "delivery rider"} application was reviewed by the platform administrator and could not be approved.`
            : `Your ${user.role === "restaurant" ? "restaurant" : "delivery rider"} registration has been submitted and is currently awaiting platform administrator verification.`}
        </p>
      </div>

      {user.rejectionReason && (
        <div className="page-feedback page-feedback-error">
          <b>Rejection Reason:</b> {user.rejectionReason}
        </div>
      )}

      {notifications.length > 0 && (
        <div style={{ marginBottom: "22px" }}>
          <h2 style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--gray-600)", marginBottom: "10px", textTransform: "uppercase" }}>
            Status Notifications
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {notifications.slice(0, 4).map((note) => (
              <div
                key={note._id}
                style={{
                  padding: "12px 14px",
                  borderRadius: "10px",
                  background: "var(--gray-50)",
                  border: "1px solid var(--gray-200)",
                  fontSize: "0.875rem"
                }}
              >
                <div style={{ fontWeight: 700, color: "var(--dark)" }}>{note.title}</div>
                <div style={{ color: "var(--gray-600)", marginTop: "2px" }}>{note.message}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px" }}>
        <button type="button" onClick={handleRefresh} disabled={checking} className="btn btn-primary">
          {checking ? "Checking..." : "Check Approval Status"}
        </button>
        <Link to="/" className="btn btn-outline">Return to Explore</Link>
        <button type="button" onClick={logout} className="btn btn-outline">Sign Out</button>
      </div>
    </div>
  );
};

const RoleGate = ({ roles, children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  const isAdminRoute = roles.length === 1 && roles[0] === "admin";

  if (loading) return <PageLoading label="Checking account access..." />;

  if (!user) {
    if (isAdminRoute) {
      return <Navigate to="/admin/login" replace state={{ from: returnTo }} />;
    }
    return (
      <div className="card" style={{ maxWidth: "640px", margin: "48px auto", padding: "28px", textAlign: "center" }}>
        <h1>Sign in required</h1>
        <p style={{ color: "var(--gray-500)", margin: "12px 0 20px" }}>Create an account or sign in to access this view.</p>
        <Link to="/login" state={{ from: returnTo }} className="btn btn-primary">Sign In</Link>
        <Link to="/register" style={{ display: "inline-block", marginLeft: "12px", color: "var(--primary)", fontWeight: 700 }}>
          Create Account
        </Link>
      </div>
    );
  }

  if (!roles.includes(user.role)) {
    return (
      <div className="card" style={{ maxWidth: "640px", margin: "48px auto", padding: "28px", textAlign: "center" }}>
        <h1>Dashboard access restricted</h1>
        <p style={{ color: "var(--gray-500)", margin: "12px 0 20px" }}>
          This view is available to {roles.join(" or ")} accounts.
        </p>
        <Link to="/" className="btn btn-primary">Return to Explore</Link>
      </div>
    );
  }

  if (["restaurant", "rider"].includes(user.role) && user.isApproved === false) {
    return <PendingApprovalScreen user={user} />;
  }

  return children;
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <CartProvider>
          <div className="app-container">
            {/* Main Navigation */}
            <Navbar />

            {/* Viewport content */}
            <main className="main-content">
              <Routes>
                {/* Customer Endpoints */}
                <Route path="/" element={<HomePage />} />
                <Route path="/restaurant/:id" element={<RestaurantDetailPage />} />
                <Route path="/cart" element={<RoleGate roles={["customer"]}><CartPage /></RoleGate>} />
                <Route path="/checkout" element={<RoleGate roles={["customer"]}><CheckoutPage /></RoleGate>} />
                <Route path="/track/:id" element={<RoleGate roles={["customer", "restaurant", "rider", "admin"]}><LiveTrackingPage /></RoleGate>} />
                <Route path="/my-orders" element={<RoleGate roles={["customer"]}><MyOrdersPage /></RoleGate>} />

                {/* Restaurant Panel */}
                <Route path="/restaurant-panel" element={<RoleGate roles={["restaurant"]}><RestaurantDashboard /></RoleGate>} />
                <Route path="/restaurant-panel/menu" element={<RoleGate roles={["restaurant"]}><MenuManagement /></RoleGate>} />
                <Route path="/restaurant-panel/earnings" element={<RoleGate roles={["restaurant"]}><RestaurantEarnings /></RoleGate>} />

                {/* Delivery Panel */}
                <Route path="/delivery-panel" element={<RoleGate roles={["rider"]}><DeliveryDashboard /></RoleGate>} />

                {/* Admin Portal Routes */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin/dashboard" element={<RoleGate roles={["admin"]}><AdminDashboard /></RoleGate>} />
                <Route path="/admin/restaurants" element={<RoleGate roles={["admin"]}><RestaurantList /></RoleGate>} />
                <Route path="/admin/restaurants/approvals" element={<RoleGate roles={["admin"]}><RestaurantApprovals /></RoleGate>} />
                <Route path="/admin/riders" element={<RoleGate roles={["admin"]}><RiderList /></RoleGate>} />
                <Route path="/admin/riders/approvals" element={<RoleGate roles={["admin"]}><RiderApprovals /></RoleGate>} />
                <Route path="/admin/customers" element={<RoleGate roles={["admin"]}><CustomerManagement /></RoleGate>} />
                <Route path="/admin/orders" element={<RoleGate roles={["admin"]}><OrderManagement /></RoleGate>} />
                <Route path="/admin/payments" element={<RoleGate roles={["admin"]}><PaymentsSettlements /></RoleGate>} />
                <Route path="/admin/coupons" element={<RoleGate roles={["admin"]}><CouponManagement /></RoleGate>} />
                <Route path="/admin/reports" element={<RoleGate roles={["admin"]}><ReportsAnalytics /></RoleGate>} />
                <Route path="/admin/notifications" element={<RoleGate roles={["admin"]}><AdminNotifications /></RoleGate>} />
                <Route path="/admin/profile" element={<RoleGate roles={["admin"]}><AdminProfile /></RoleGate>} />

                {/* Legacy Admin Panel aliases preserved */}
                <Route path="/admin-panel" element={<RoleGate roles={["admin"]}><AdminDashboard /></RoleGate>} />
                <Route path="/admin-panel/accounts" element={<RoleGate roles={["admin"]}><AccountManagement /></RoleGate>} />
                <Route path="/admin-panel/restaurants" element={<RoleGate roles={["admin"]}><RestaurantOperations /></RoleGate>} />
                <Route path="/admin-panel/menus" element={<RoleGate roles={["admin"]}><MenuManagement /></RoleGate>} />
                <Route path="/admin-panel/payments" element={<RoleGate roles={["admin"]}><PaymentsDashboard /></RoleGate>} />
                <Route path="/admin-panel/settlements" element={<RoleGate roles={["admin"]}><SettlementsDashboard /></RoleGate>} />
                <Route path="/admin-panel/coupons" element={<RoleGate roles={["admin"]}><CouponManagement /></RoleGate>} />

                {/* Authentication */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

            {/* Footer */}
            <Footer />
          </div>
        </CartProvider>
      </AuthProvider>
    </Router>
  );
}
