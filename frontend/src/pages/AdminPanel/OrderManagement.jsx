import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, ArrowRight } from "lucide-react";
import { api } from "../../services/api";
import { AdminLayout } from "../../components/Admin/AdminLayout";
import { OrderStatusBadge } from "../../components/OrderStatusBadge";
import { PaginationControls } from "../../components/Admin/PaginationControls";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";

const PAGE_SIZE = 10;

export const OrderManagement = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.admin.getOrders();
      if (res.success) setOrders(res.data || []);
    } catch (err) {
      setError(err.message || "Unable to load platform orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const active = !["DELIVERED", "CANCELLED"].includes(order.status);
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && active) ||
        (statusFilter === "UNASSIGNED" && active && !order.riderId) ||
        order.status === statusFilter;
      const matchesPayment =
        paymentFilter === "ALL" ||
        (paymentFilter === "COD"
          ? order.payment?.method === "COD"
          : order.payment?.status === paymentFilter);
      const matchesSearch =
        !q ||
        [order.orderNumber, order.customerName, order.restaurantName, order.riderName].some((v) =>
          String(v || "").toLowerCase().includes(q)
        );
      return matchesStatus && matchesPayment && matchesSearch;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, paymentFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const activeCount = orders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length;
  const deliveredCount = orders.filter((o) => o.status === "DELIVERED").length;
  const unassignedCount = orders.filter(
    (o) => !o.riderId && !["DELIVERED", "CANCELLED"].includes(o.status)
  ).length;

  return (
    <AdminLayout
      title="Order Management"
      subtitle="Monitor live food orders, rider assignments, and fulfillment lifecycles across FDS."
      actions={
        <button type="button" className="btn btn-dark btn-sm" onClick={fetchOrders} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      }
    >
      <PageFeedback message={error} />

      <div className="admin-kpi-grid">
        {[
          ["ALL", "Total Orders", orders.length, "#065f46"],
          ["ACTIVE", "Active Orders", activeCount, "#d97706"],
          ["DELIVERED", "Delivered", deliveredCount, "#15803d"],
          ["UNASSIGNED", "Awaiting Rider", unassignedCount, "#dc2626"]
        ].map(([key, label, value, color]) => (
          <button
            key={key}
            type="button"
            className="admin-kpi-card"
            aria-pressed={statusFilter === key}
            onClick={() => setStatusFilter(key)}
            style={{
              textAlign: "left",
              borderColor: statusFilter === key ? "#10b981" : undefined,
              background: statusFilter === key ? "#ecfdf5" : "#ffffff"
            }}
          >
            <span className="admin-kpi-label">{label}</span>
            <span className="admin-kpi-value" style={{ color }}>{value}</span>
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: "16px 20px" }}>
        <div className="dashboard-controls" style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "12px" }}>
          <div style={{ flex: 1, minWidth: "220px" }}>
            <label htmlFor="admin-orders-search">Search Orders</label>
            <input
              id="admin-orders-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order #, customer, restaurant, or rider..."
            />
          </div>
          <div>
            <label htmlFor="admin-orders-status">Fulfillment Status</label>
            <select id="admin-orders-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="UNASSIGNED">Awaiting Rider</option>
              <option value="PLACED">Placed</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PREPARING">Preparing</option>
              <option value="READY_FOR_PICKUP">Ready for Pickup</option>
              <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-orders-payment">Payment Status</label>
            <select id="admin-orders-payment" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
              <option value="ALL">All Payments</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="COD">Cash on Delivery</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <PageLoading label="Loading platform orders..." />
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <div className="responsive-table">
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "var(--gray-50)", borderBottom: "1px solid var(--gray-200)", fontSize: "0.78rem", color: "var(--gray-500)", textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 16px" }}>Order</th>
                  <th style={{ padding: "12px 16px" }}>Customer</th>
                  <th style={{ padding: "12px 16px" }}>Restaurant</th>
                  <th style={{ padding: "12px 16px" }}>Rider</th>
                  <th style={{ padding: "12px 16px" }}>Total</th>
                  <th style={{ padding: "12px 16px" }}>Payment</th>
                  <th style={{ padding: "12px 16px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Tracking</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((order) => (
                  <tr key={order._id} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.875rem" }}>
                    <td style={{ padding: "12px 16px", fontWeight: 700 }}>
                      <div>#{order.orderNumber}</div>
                      <div style={{ fontSize: "0.72rem", color: "var(--gray-400)" }}>
                        {order.createdAt ? new Date(order.createdAt).toLocaleString() : ""}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>{order.customerName}</td>
                    <td style={{ padding: "12px 16px" }}>{order.restaurantName}</td>
                    <td style={{ padding: "12px 16px" }}>
                      {order.riderName || <span style={{ color: "var(--gray-400)" }}>Unassigned</span>}
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: 700 }}>₹{order.pricing?.total}</td>
                    <td style={{ padding: "12px 16px", fontSize: "0.8rem" }}>
                      <div>{order.payment?.method || "—"}</div>
                      <div style={{ color: "var(--gray-500)" }}>{order.payment?.status || "—"}</div>
                    </td>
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
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan="8" style={{ padding: "28px", textAlign: "center", color: "var(--gray-500)" }}>
                      No orders match the selected search and filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            currentPage={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </AdminLayout>
  );
};
