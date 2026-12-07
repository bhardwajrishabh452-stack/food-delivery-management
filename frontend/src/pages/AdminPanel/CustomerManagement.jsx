import React, { useEffect, useMemo, useState } from "react";
import { RefreshCw, Ban, CheckCircle2 } from "lucide-react";
import { api } from "../../services/api";
import { AdminLayout } from "../../components/Admin/AdminLayout";
import { ConfirmActionModal } from "../../components/Admin/ConfirmActionModal";
import { PaginationControls } from "../../components/Admin/PaginationControls";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";

const PAGE_SIZE = 8;

export const CustomerManagement = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [modalAction, setModalAction] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.admin.getCustomers();
      if (res.success) setCustomers(res.data || []);
    } catch (err) {
      setError(err.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? c.isActive : !c.isActive);
      const matchesSearch =
        !q ||
        [c.name, c.email, c.phone].some((v) => String(v || "").toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [customers, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const handleToggleActive = async () => {
    if (!modalAction) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const nextActive = !modalAction.isActive;
      const res = await api.admin.setAccountActive(modalAction._id, nextActive);
      if (res.success) {
        setCustomers((prev) =>
          prev.map((c) => (c._id === modalAction._id ? { ...c, isActive: nextActive } : c))
        );
        setNotice(`${modalAction.name}'s account has been ${nextActive ? "enabled" : "disabled"}.`);
      }
      setModalAction(null);
    } catch (err) {
      setError(err.message || "Unable to update customer account.");
    } finally {
      setSaving(false);
    }
  };

  const activeCount = customers.filter((c) => c.isActive).length;

  return (
    <AdminLayout
      title="Customer Management"
      subtitle="View registered FDS customers, order volume, and manage account access."
      actions={
        <button type="button" className="btn btn-dark btn-sm" onClick={fetchCustomers} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      }
    >
      <PageFeedback message={error} />
      <PageFeedback message={notice} type="success" />

      <div className="admin-kpi-grid">
        <div className="admin-kpi-card">
          <span className="admin-kpi-label">Total Customers</span>
          <span className="admin-kpi-value" style={{ color: "#065f46" }}>{customers.length}</span>
        </div>
        <div className="admin-kpi-card">
          <span className="admin-kpi-label">Active Accounts</span>
          <span className="admin-kpi-value" style={{ color: "#15803d" }}>{activeCount}</span>
        </div>
        <div className="admin-kpi-card">
          <span className="admin-kpi-label">Disabled Accounts</span>
          <span className="admin-kpi-value" style={{ color: "#dc2626" }}>{customers.length - activeCount}</span>
        </div>
      </div>

      <div className="card" style={{ padding: "16px 20px" }}>
        <div className="dashboard-controls" style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "12px" }}>
          <div style={{ flex: 1, minWidth: "220px" }}>
            <label htmlFor="admin-customer-search">Search Customers</label>
            <input
              id="admin-customer-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, email, or phone..."
            />
          </div>
          <div>
            <label htmlFor="admin-customer-status">Account Status</label>
            <select id="admin-customer-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Customers</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <PageLoading label="Loading customer accounts..." />
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <div className="responsive-table">
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "var(--gray-50)", borderBottom: "1px solid var(--gray-200)", fontSize: "0.78rem", color: "var(--gray-500)", textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 16px" }}>Customer</th>
                  <th style={{ padding: "12px 16px" }}>Phone</th>
                  <th style={{ padding: "12px 16px" }}>Orders</th>
                  <th style={{ padding: "12px 16px" }}>Total Spend</th>
                  <th style={{ padding: "12px 16px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((c) => (
                  <tr key={c._id} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.875rem" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "var(--dark)" }}>{c.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--gray-500)" }}>{c.email}</div>
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--gray-600)" }}>{c.phone || "—"}</td>
                    <td style={{ padding: "14px 16px", fontWeight: 700 }}>{c.orderCount}</td>
                    <td style={{ padding: "14px 16px", fontWeight: 700 }}>₹{c.totalSpent}</td>
                    <td style={{ padding: "14px 16px" }}>
                      <span className={`badge ${c.isActive ? "badge-success" : "badge-non-veg"}`}>
                        {c.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={c.isActive ? { color: "#dc2626", borderColor: "#fecaca" } : { color: "#15803d", borderColor: "#86efac" }}
                        onClick={() => setModalAction(c)}
                      >
                        {c.isActive ? <><Ban size={13} /> Disable</> : <><CheckCircle2 size={13} /> Enable</>}
                      </button>
                    </td>
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ padding: "28px", textAlign: "center", color: "var(--gray-500)" }}>
                      No customers match this search and filter.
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

      <ConfirmActionModal
        open={Boolean(modalAction)}
        title={modalAction?.isActive ? "Disable Customer Account" : "Enable Customer Account"}
        description={
          modalAction?.isActive
            ? `Disable "${modalAction?.name}" (${modalAction?.email})? They will be prevented from signing in or placing orders.`
            : `Re-enable "${modalAction?.name}" (${modalAction?.email})?`
        }
        confirmLabel={modalAction?.isActive ? "Disable Account" : "Enable Account"}
        confirmVariant={modalAction?.isActive ? "danger" : "primary"}
        reasonLabel=""
        submitting={saving}
        onConfirm={handleToggleActive}
        onCancel={() => setModalAction(null)}
      />
    </AdminLayout>
  );
};
