import React, { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { api } from "../../services/api";
import { AdminLayout } from "../../components/Admin/AdminLayout";
import { DonutBreakdownChart, HorizontalBarChart } from "../../components/Admin/AdminCharts";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";

export const ReportsAnalytics = () => {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");
      const [statsRes, ordersRes] = await Promise.all([
        api.admin.getStats(),
        api.admin.getOrders()
      ]);
      if (statsRes.success) setStats(statsRes.data);
      if (ordersRes.success) setOrders(ordersRes.data || []);
    } catch (err) {
      setError(err.message || "Unable to load analytics reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const exportCsv = () => {
    const header = ["OrderNumber", "Customer", "Restaurant", "Rider", "Subtotal", "Total", "Status", "CreatedAt"];
    const rows = orders.map((o) => [
      o.orderNumber,
      `"${String(o.customerName || "").replace(/"/g, '""')}"`,
      `"${String(o.restaurantName || "").replace(/"/g, '""')}"`,
      `"${String(o.riderName || "Unassigned").replace(/"/g, '""')}"`,
      o.pricing?.subtotal || 0,
      o.pricing?.total || 0,
      o.status,
      o.createdAt || ""
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fds-orders-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const revenueBreakdown = stats
    ? [
        { label: "Total Revenue (GMV)", value: Math.round(stats.totalRevenue || 0), color: "#065f46" },
        { label: "Food Subtotal", value: Math.round(stats.totalFoodSubtotal || 0), color: "#10b981" },
        { label: "Platform Commission", value: Math.round(stats.platformCommission || 0), color: "#f59e0b" }
      ]
    : [];

  return (
    <AdminLayout
      title="Reports & Analytics"
      subtitle="Operational metrics, onboarding funnel charts, and downloadable order reports."
      actions={
        <>
          <button type="button" className="btn btn-outline btn-sm" onClick={exportCsv} disabled={orders.length === 0}>
            <Download size={14} /> Export Orders CSV
          </button>
          <button type="button" className="btn btn-dark btn-sm" onClick={loadReports} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </>
      }
    >
      <PageFeedback message={error} />

      {loading && !stats ? (
        <PageLoading label="Generating analytics reports..." />
      ) : (
        <>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Restaurant Approval Rate</span>
              <span className="admin-kpi-value" style={{ color: "#065f46" }}>
                {stats.totalRestaurants > 0
                  ? `${Math.round((stats.approvedRestaurants / stats.totalRestaurants) * 100)}%`
                  : "0%"}
              </span>
              <span className="admin-kpi-sub">{stats.approvedRestaurants} of {stats.totalRestaurants} approved</span>
            </div>
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Rider Approval Rate</span>
              <span className="admin-kpi-value" style={{ color: "#15803d" }}>
                {stats.totalRiders > 0
                  ? `${Math.round((stats.approvedRiders / stats.totalRiders) * 100)}%`
                  : "0%"}
              </span>
              <span className="admin-kpi-sub">{stats.approvedRiders} of {stats.totalRiders} approved</span>
            </div>
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Order Completion Rate</span>
              <span className="admin-kpi-value" style={{ color: "#0f766e" }}>
                {stats.totalOrders > 0
                  ? `${Math.round((stats.deliveredOrders / stats.totalOrders) * 100)}%`
                  : "0%"}
              </span>
              <span className="admin-kpi-sub">{stats.deliveredOrders} delivered orders</span>
            </div>
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Average Order Value</span>
              <span className="admin-kpi-value" style={{ color: "#065f46" }}>
                ₹{stats.totalOrders > 0 ? Math.round((stats.totalRevenue / stats.totalOrders) * 100) / 100 : 0}
              </span>
              <span className="admin-kpi-sub">Across non-cancelled orders</span>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px" }}>
            <HorizontalBarChart
              title="Revenue & Commission Summary (₹)"
              subtitle="Comparison of GMV, food sales, and platform commission"
              items={revenueBreakdown}
            />
            {stats?.charts && (
              <>
                <DonutBreakdownChart
                  title="Restaurant Onboarding Pipeline"
                  subtitle="Status breakdown of restaurant partners"
                  items={stats.charts.restaurantBreakdown}
                />
                <DonutBreakdownChart
                  title="Rider Verification Pipeline"
                  subtitle="Status breakdown of delivery riders"
                  items={stats.charts.riderBreakdown}
                />
              </>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
};
