import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import { AdminLayout, ApplicationStatusBadge } from "../../components/Admin/AdminLayout";
import { DonutBreakdownChart, HorizontalBarChart } from "../../components/Admin/AdminCharts";
import { ConfirmActionModal } from "../../components/Admin/ConfirmActionModal";
import { OrderStatusBadge } from "../../components/OrderStatusBadge";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";
import {
  Store,
  Clock,
  CheckCircle2,
  XCircle,
  Bike,
  Users,
  ShoppingBag,
  DollarSign,
  RefreshCw,
  ArrowRight
} from "lucide-react";

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [pendingRestaurants, setPendingRestaurants] = useState([]);
  const [pendingRiders, setPendingRiders] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalAction, setModalAction] = useState(null);

  const loadDashboard = async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      setError("");
      const [statsRes, restRes, riderRes, ordersRes] = await Promise.all([
        api.admin.getStats(),
        api.admin.getPendingRestaurants(),
        api.admin.getPendingRiders(),
        api.admin.getOrders()
      ]);

      if (statsRes.success) setStats(statsRes.data);
      if (restRes.success) setPendingRestaurants(restRes.data || []);
      if (riderRes.success) setPendingRiders(riderRes.data || []);
      if (ordersRes.success) setRecentOrders((ordersRes.data || []).slice(0, 6));
    } catch (err) {
      setError(err.message || "Unable to load admin dashboard metrics.");
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(true);
  }, []);

  const handleConfirmAction = async (reason) => {
    if (!modalAction) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const { kind, mode, item } = modalAction;
      if (kind === "restaurant") {
        if (mode === "approve") {
          const res = await api.admin.approveRestaurant(item._id);
          setNotice(res.message || `${item.name} approved.`);
        } else {
          const res = await api.admin.rejectRestaurant(item._id, reason);
          setNotice(res.message || `${item.name} rejected.`);
        }
      } else if (kind === "rider") {
        if (mode === "approve") {
          const res = await api.admin.approveRider(item._id);
          setNotice(res.message || `${item.name} approved.`);
        } else {
          const res = await api.admin.rejectRider(item._id, reason);
          setNotice(res.message || `${item.name} rejected.`);
        }
      }
      setModalAction(null);
      await loadDashboard(false);
    } catch (err) {
      setError(err.message || "Unable to complete approval action.");
    } finally {
      setSaving(false);
    }
  };

  const kpiCards = stats
    ? [
        {
          label: "Total Restaurants",
          value: stats.totalRestaurants,
          sub: "All registered kitchens",
          icon: Store,
          color: "#065f46",
          to: "/admin/restaurants"
        },
        {
          label: "Pending Restaurants",
          value: stats.pendingRestaurants,
          sub: "Awaiting verification",
          icon: Clock,
          color: "#d97706",
          to: "/admin/restaurants/approvals"
        },
        {
          label: "Approved Restaurants",
          value: stats.approvedRestaurants,
          sub: "Live on customer storefront",
          icon: CheckCircle2,
          color: "#15803d",
          to: "/admin/restaurants"
        },
        {
          label: "Rejected Restaurants",
          value: stats.rejectedRestaurants,
          sub: "Declined applications",
          icon: XCircle,
          color: "#dc2626",
          to: "/admin/restaurants"
        },
        {
          label: "Total Delivery Riders",
          value: stats.totalRiders,
          sub: "Registered fleet partners",
          icon: Bike,
          color: "#065f46",
          to: "/admin/riders"
        },
        {
          label: "Pending Rider Approvals",
          value: stats.pendingRiders,
          sub: "Awaiting ID & license review",
          icon: Clock,
          color: "#d97706",
          to: "/admin/riders/approvals"
        },
        {
          label: "Approved Riders",
          value: stats.approvedRiders,
          sub: "Eligible for order dispatch",
          icon: CheckCircle2,
          color: "#15803d",
          to: "/admin/riders"
        },
        {
          label: "Rejected Riders",
          value: stats.rejectedRiders,
          sub: `${stats.suspendedRiders || 0} suspended`,
          icon: XCircle,
          color: "#dc2626",
          to: "/admin/riders"
        },
        {
          label: "Total Customers",
          value: stats.totalCustomers,
          sub: "Registered ordering users",
          icon: Users,
          color: "#0f766e",
          to: "/admin/customers"
        },
        {
          label: "Total Orders",
          value: stats.totalOrders,
          sub: `${stats.activeOrders || 0} active · ${stats.deliveredOrders || 0} delivered`,
          icon: ShoppingBag,
          color: "#065f46",
          to: "/admin/orders"
        },
        {
          label: "Total Revenue",
          value: `₹${stats.totalRevenue}`,
          sub: `Platform commission: ₹${stats.platformCommission}`,
          icon: DollarSign,
          color: "#047857",
          to: "/admin/payments"
        }
      ]
    : [];

  return (
    <AdminLayout
      title="Platform Operations Dashboard"
      subtitle="Centralized overview of restaurant onboarding, rider fleet verification, orders, and revenue."
      actions={
        <button type="button" className="btn btn-dark btn-sm" onClick={() => loadDashboard(true)} disabled={loading}>
          <RefreshCw size={14} /> {loading ? "Refreshing..." : "Refresh"}
        </button>
      }
    >
      <PageFeedback message={error} />
      <PageFeedback message={notice} type="success" />

      {loading && !stats ? (
        <PageLoading label="Loading platform dashboard statistics..." />
      ) : (
        <>
          {/* 11 KPI Cards */}
          <section aria-label="Dashboard statistics" className="admin-kpi-grid">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.label} to={card.to} className="admin-kpi-card card-hover">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span className="admin-kpi-label">{card.label}</span>
                    <Icon size={18} color={card.color} />
                  </div>
                  <div className="admin-kpi-value" style={{ color: card.color }}>
                    {card.value}
                  </div>
                  <div className="admin-kpi-sub">{card.sub}</div>
                </Link>
              );
            })}
          </section>

          {/* Analytics Charts */}
          {stats?.charts && (
            <section
              aria-label="Analytics charts"
              style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}
            >
              <DonutBreakdownChart
                title="Restaurant Onboarding Status"
                subtitle="Approval pipeline across all registered restaurants"
                items={stats.charts.restaurantBreakdown}
              />
              <DonutBreakdownChart
                title="Delivery Rider Fleet Status"
                subtitle="Verification & active standing across registered riders"
                items={stats.charts.riderBreakdown}
              />
              <HorizontalBarChart
                title="Order Lifecycle Distribution"
                subtitle="Live order volume by current fulfillment status"
                items={stats.charts.orderBreakdown.map((entry) => ({
                  ...entry,
                  color:
                    entry.label === "DELIVERED"
                      ? "#10b981"
                      : entry.label === "CANCELLED"
                        ? "#ef4444"
                        : "#065f46"
                }))}
              />
            </section>
          )}

          {/* Pending Approvals Quick Queues */}
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "18px" }}>
            <div className="card" style={{ padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <div>
                  <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b" }}>
                    Pending Restaurant Approvals ({pendingRestaurants.length})
                  </h2>
                  <p style={{ fontSize: "0.8rem", color: "var(--gray-500)" }}>
                    Verify details before kitchens go live.
                  </p>
                </div>
                <Link to="/admin/restaurants/approvals" className="btn btn-outline btn-sm">
                  View All <ArrowRight size={13} />
                </Link>
              </div>

              {pendingRestaurants.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "var(--gray-500)", fontSize: "0.875rem", background: "var(--gray-50)", borderRadius: "10px" }}>
                  No pending restaurant registrations right now.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {pendingRestaurants.slice(0, 4).map((rest) => (
                    <div
                      key={rest._id}
                      style={{
                        padding: "12px",
                        borderRadius: "10px",
                        border: "1px solid var(--gray-200)",
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px"
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--dark)" }}>{rest.name}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--gray-500)" }}>
                          {rest.ownerName} &bull; {rest.address?.city}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <ApplicationStatusBadge status={rest.status} />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setModalAction({ kind: "restaurant", mode: "approve", item: rest })}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: "#dc2626", borderColor: "#fecaca" }}
                          onClick={() => setModalAction({ kind: "restaurant", mode: "reject", item: rest })}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <div>
                  <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b" }}>
                    Pending Rider Approvals ({pendingRiders.length})
                  </h2>
                  <p style={{ fontSize: "0.8rem", color: "var(--gray-500)" }}>
                    Review license &amp; identity verification.
                  </p>
                </div>
                <Link to="/admin/riders/approvals" className="btn btn-outline btn-sm">
                  View All <ArrowRight size={13} />
                </Link>
              </div>

              {pendingRiders.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "var(--gray-500)", fontSize: "0.875rem", background: "var(--gray-50)", borderRadius: "10px" }}>
                  No pending rider registrations right now.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {pendingRiders.slice(0, 4).map((rider) => (
                    <div
                      key={rider._id}
                      style={{
                        padding: "12px",
                        borderRadius: "10px",
                        border: "1px solid var(--gray-200)",
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px"
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: "var(--dark)" }}>{rider.name}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--gray-500)" }}>
                          {rider.vehicleDetails?.type || "Rider"} &bull; {rider.vehicleDetails?.number || "N/A"}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <ApplicationStatusBadge status={rider.status} />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setModalAction({ kind: "rider", mode: "approve", item: rider })}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: "#dc2626", borderColor: "#fecaca" }}
                          onClick={() => setModalAction({ kind: "rider", mode: "reject", item: rider })}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Recent Platform Orders */}
          <section className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--gray-200)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b" }}>Recent Orders</h2>
                <p style={{ fontSize: "0.8rem", color: "var(--gray-500)" }}>Latest customer transactions across FDS</p>
              </div>
              <Link to="/admin/orders" className="btn btn-outline btn-sm">
                Manage Orders <ArrowRight size={13} />
              </Link>
            </div>

            <div className="responsive-table">
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "var(--gray-50)", borderBottom: "1px solid var(--gray-200)", fontSize: "0.78rem", color: "var(--gray-500)", textTransform: "uppercase" }}>
                    <th style={{ padding: "12px 16px" }}>Order</th>
                    <th style={{ padding: "12px 16px" }}>Customer</th>
                    <th style={{ padding: "12px 16px" }}>Restaurant</th>
                    <th style={{ padding: "12px 16px" }}>Total</th>
                    <th style={{ padding: "12px 16px" }}>Status</th>
                    <th style={{ padding: "12px 16px", textAlign: "right" }}>Track</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order._id} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.875rem" }}>
                      <td style={{ padding: "12px 16px", fontWeight: 700 }}>#{order.orderNumber}</td>
                      <td style={{ padding: "12px 16px" }}>{order.customerName}</td>
                      <td style={{ padding: "12px 16px" }}>{order.restaurantName}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 700 }}>₹{order.pricing?.total}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <Link to={`/track/${order._id}`} className="btn btn-outline btn-sm">
                          Track <ArrowRight size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ padding: "24px", textAlign: "center", color: "var(--gray-500)" }}>
                        No orders have been placed yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <ConfirmActionModal
        open={Boolean(modalAction)}
        title={
          modalAction?.mode === "approve"
            ? `Approve ${modalAction?.kind === "restaurant" ? "Restaurant" : "Delivery Rider"}`
            : `Reject ${modalAction?.kind === "restaurant" ? "Restaurant" : "Delivery Rider"}`
        }
        description={
          modalAction?.mode === "approve"
            ? `Confirm approval for "${modalAction?.item?.name}"? They will receive an instant notification and gain live platform access.`
            : `Please provide a rejection reason for "${modalAction?.item?.name}". This reason will be sent to the applicant.`
        }
        confirmLabel={modalAction?.mode === "approve" ? "Confirm Approval" : "Confirm Rejection"}
        confirmVariant={modalAction?.mode === "approve" ? "primary" : "danger"}
        requireReason={modalAction?.mode === "reject"}
        reasonLabel={modalAction?.mode === "reject" ? "Rejection Reason" : ""}
        submitting={saving}
        onConfirm={handleConfirmAction}
        onCancel={() => setModalAction(null)}
      />
    </AdminLayout>
  );
};
