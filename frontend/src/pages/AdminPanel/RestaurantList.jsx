import React, { useEffect, useMemo, useState } from "react";
import { RefreshCw, Eye, CheckCircle2, XCircle, Power } from "lucide-react";
import { api } from "../../services/api";
import { AdminLayout, ApplicationStatusBadge } from "../../components/Admin/AdminLayout";
import { ConfirmActionModal } from "../../components/Admin/ConfirmActionModal";
import { DocumentPreviewModal } from "../../components/Admin/DocumentPreviewModal";
import { PaginationControls } from "../../components/Admin/PaginationControls";
import { RestaurantDetails } from "./RestaurantDetails";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";

const PAGE_SIZE = 8;

export const RestaurantList = ({
  initialStatus = "all",
  pageTitle = "Restaurant Management",
  pageSubtitle = "Review registered restaurants, verify documents, and manage service availability."
}) => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [modalAction, setModalAction] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setStatusFilter(initialStatus);
    setPage(1);
  }, [initialStatus]);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.admin.getRestaurants();
      if (res.success) {
        setRestaurants(res.data || []);
      }
    } catch (err) {
      setError(err.message || "Unable to load restaurants.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const filteredRestaurants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return restaurants
      .filter((r) => {
        const matchesStatus = statusFilter === "all" || r.status === statusFilter;
        const matchesSearch =
          !q ||
          [
            r.name,
            r.ownerName,
            r.ownerEmail,
            r.ownerPhone,
            r.address?.city,
            ...(r.cuisine || [])
          ].some((v) => String(v || "").toLowerCase().includes(q));
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      });
  }, [restaurants, search, statusFilter, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, sortBy]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRestaurants.slice(start, start + PAGE_SIZE);
  }, [filteredRestaurants, page]);

  const handleToggleOpen = async (restaurant) => {
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const res = await api.restaurants.update(restaurant._id, { isOpen: !restaurant.isOpen });
      if (res.success) {
        setRestaurants((prev) =>
          prev.map((item) =>
            item._id === restaurant._id ? { ...item, isOpen: res.data.isOpen } : item
          )
        );
        if (selectedRestaurant?._id === restaurant._id) {
          setSelectedRestaurant((prev) => ({ ...prev, isOpen: res.data.isOpen }));
        }
        setNotice(`${restaurant.name} is now ${res.data.isOpen ? "open" : "closed"}.`);
      }
    } catch (err) {
      setError(err.message || "Unable to update restaurant service status.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmAction = async (reason) => {
    if (!modalAction) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const { mode, item } = modalAction;
      const res =
        mode === "approve"
          ? await api.admin.approveRestaurant(item._id)
          : await api.admin.rejectRestaurant(item._id, reason);

      if (res.success) {
        setRestaurants((prev) =>
          prev.map((entry) => (entry._id === item._id ? res.data : entry))
        );
        if (selectedRestaurant?._id === item._id) {
          setSelectedRestaurant(res.data);
        }
        setNotice(res.message || "Restaurant status updated.");
      }
      setModalAction(null);
    } catch (err) {
      setError(err.message || "Unable to update restaurant application.");
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    all: restaurants.length,
    pending: restaurants.filter((r) => r.status === "pending").length,
    approved: restaurants.filter((r) => r.status === "approved").length,
    rejected: restaurants.filter((r) => r.status === "rejected").length
  };

  return (
    <AdminLayout
      title={pageTitle}
      subtitle={pageSubtitle}
      actions={
        <button type="button" className="btn btn-dark btn-sm" onClick={fetchRestaurants} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      }
    >
      <PageFeedback message={error} />
      <PageFeedback message={notice} type="success" />

      {/* Summary Filter Cards */}
      <div className="admin-kpi-grid">
        {[
          ["all", "All Restaurants", counts.all, "#065f46"],
          ["pending", "Pending Approval", counts.pending, "#d97706"],
          ["approved", "Approved", counts.approved, "#15803d"],
          ["rejected", "Rejected", counts.rejected, "#dc2626"]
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

      {/* Search & Filters */}
      <div className="card" style={{ padding: "16px 20px" }}>
        <div className="dashboard-controls" style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "12px" }}>
          <div style={{ flex: 1, minWidth: "220px" }}>
            <label htmlFor="admin-rest-search">Search Restaurants</label>
            <input
              id="admin-rest-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Restaurant, owner, email, phone, city, cuisine..."
            />
          </div>
          <div>
            <label htmlFor="admin-rest-status">Application Status</label>
            <select id="admin-rest-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div>
            <label htmlFor="admin-rest-sort">Sort By</label>
            <select id="admin-rest-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="name">Name (A-Z)</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Data Table */}
      {loading ? (
        <PageLoading label="Loading restaurant applications..." />
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <div className="responsive-table">
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "var(--gray-50)", borderBottom: "1px solid var(--gray-200)", fontSize: "0.78rem", color: "var(--gray-500)", textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 16px" }}>Restaurant</th>
                  <th style={{ padding: "12px 16px" }}>Owner</th>
                  <th style={{ padding: "12px 16px" }}>Contact</th>
                  <th style={{ padding: "12px 16px" }}>Location</th>
                  <th style={{ padding: "12px 16px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((rest) => (
                  <tr key={rest._id} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.875rem" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "var(--dark)" }}>{rest.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--gray-500)" }}>
                        {(rest.cuisine || []).join(" · ")}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", fontWeight: 600 }}>{rest.ownerName}</td>
                    <td style={{ padding: "14px 16px", fontSize: "0.82rem", color: "var(--gray-600)" }}>
                      <div>{rest.ownerEmail || "—"}</div>
                      <div>{rest.ownerPhone || "—"}</div>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: "0.82rem", color: "var(--gray-600)" }}>
                      {rest.address?.city || "—"}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                        <ApplicationStatusBadge status={rest.status} />
                        {rest.status === "approved" && (
                          <span style={{ fontSize: "0.72rem", color: rest.isOpen ? "#15803d" : "#b45309", fontWeight: 600 }}>
                            {rest.isOpen ? "● Open" : "○ Closed"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedRestaurant(rest)}
                        >
                          <Eye size={13} /> Details
                        </button>
                        {rest.status !== "approved" && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setModalAction({ mode: "approve", item: rest })}
                          >
                            <CheckCircle2 size={13} /> Approve
                          </button>
                        )}
                        {rest.status !== "rejected" && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: "#dc2626", borderColor: "#fecaca" }}
                            onClick={() => setModalAction({ mode: "reject", item: rest })}
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        )}
                        {rest.status === "approved" && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={saving}
                            onClick={() => handleToggleOpen(rest)}
                            title={rest.isOpen ? "Close Service" : "Open Service"}
                          >
                            <Power size={13} /> {rest.isOpen ? "Close" : "Open"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ padding: "32px", textAlign: "center", color: "var(--gray-500)" }}>
                      No restaurants match the selected search and filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            currentPage={page}
            totalItems={filteredRestaurants.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      <RestaurantDetails
        restaurant={selectedRestaurant}
        onClose={() => setSelectedRestaurant(null)}
        onPreviewDocument={(docMeta, title) => setPreviewDoc({ docMeta, title })}
        onApprove={(item) => setModalAction({ mode: "approve", item })}
        onReject={(item) => setModalAction({ mode: "reject", item })}
        onToggleOpen={handleToggleOpen}
        saving={saving}
      />

      <DocumentPreviewModal
        documentMeta={previewDoc?.docMeta}
        title={previewDoc?.title}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmActionModal
        open={Boolean(modalAction)}
        title={modalAction?.mode === "approve" ? "Approve Restaurant Registration" : "Reject Restaurant Registration"}
        description={
          modalAction?.mode === "approve"
            ? `Approve "${modalAction?.item?.name}"? The restaurant will become visible to customers and its owner will be notified.`
            : `Reject "${modalAction?.item?.name}"? Provide a clear reason so the restaurant owner knows what to update.`
        }
        confirmLabel={modalAction?.mode === "approve" ? "Approve Restaurant" : "Reject Restaurant"}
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
