import React, { useEffect, useMemo, useState } from "react";
import { RefreshCw, Eye, CheckCircle2, XCircle, Ban } from "lucide-react";
import { api } from "../../services/api";
import { AdminLayout, ApplicationStatusBadge } from "../../components/Admin/AdminLayout";
import { ConfirmActionModal } from "../../components/Admin/ConfirmActionModal";
import { DocumentPreviewModal } from "../../components/Admin/DocumentPreviewModal";
import { PaginationControls } from "../../components/Admin/PaginationControls";
import { RiderDetails } from "./RiderDetails";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";

const PAGE_SIZE = 8;

export const RiderList = ({
  initialStatus = "all",
  pageTitle = "Delivery Rider Management",
  pageSubtitle = "Inspect rider verification documents, approve applications, and manage active fleet status."
}) => {
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [selectedRider, setSelectedRider] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [modalAction, setModalAction] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setStatusFilter(initialStatus);
    setPage(1);
  }, [initialStatus]);

  const fetchRiders = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.admin.getRiders();
      if (res.success) {
        setRiders(res.data || []);
      }
    } catch (err) {
      setError(err.message || "Unable to load delivery riders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiders();
  }, []);

  const filteredRiders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return riders.filter((rider) => {
      const matchesStatus = statusFilter === "all" || rider.status === statusFilter;
      const matchesSearch =
        !q ||
        [
          rider.name,
          rider.email,
          rider.phone,
          rider.drivingLicenseNumber,
          rider.vehicleDetails?.number,
          rider.vehicleDetails?.type
        ].some((v) => String(v || "").toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [riders, search, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRiders.slice(start, start + PAGE_SIZE);
  }, [filteredRiders, page]);

  const handleConfirmAction = async (reason) => {
    if (!modalAction) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const { mode, item } = modalAction;
      let res;
      if (mode === "approve") {
        res = await api.admin.approveRider(item._id);
      } else if (mode === "reject") {
        res = await api.admin.rejectRider(item._id, reason);
      } else if (mode === "suspend") {
        res = await api.admin.suspendRider(item._id, true, reason);
      } else if (mode === "reactivate") {
        res = await api.admin.suspendRider(item._id, false, reason);
      }

      if (res?.success) {
        setRiders((prev) => prev.map((entry) => (entry._id === item._id ? res.data : entry)));
        if (selectedRider?._id === item._id) {
          setSelectedRider(res.data);
        }
        setNotice(res.message || "Rider status updated.");
      }
      setModalAction(null);
    } catch (err) {
      setError(err.message || "Unable to complete rider update.");
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    all: riders.length,
    pending: riders.filter((r) => r.status === "pending").length,
    approved: riders.filter((r) => r.status === "approved").length,
    rejected: riders.filter((r) => r.status === "rejected").length,
    suspended: riders.filter((r) => r.status === "suspended").length
  };

  return (
    <AdminLayout
      title={pageTitle}
      subtitle={pageSubtitle}
      actions={
        <button type="button" className="btn btn-dark btn-sm" onClick={fetchRiders} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      }
    >
      <PageFeedback message={error} />
      <PageFeedback message={notice} type="success" />

      {/* Status KPI Filter Cards */}
      <div className="admin-kpi-grid">
        {[
          ["all", "All Riders", counts.all, "#065f46"],
          ["pending", "Pending Approval", counts.pending, "#d97706"],
          ["approved", "Approved", counts.approved, "#15803d"],
          ["rejected", "Rejected", counts.rejected, "#dc2626"],
          ["suspended", "Suspended", counts.suspended, "#475569"]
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

      {/* Search & Filter */}
      <div className="card" style={{ padding: "16px 20px" }}>
        <div className="dashboard-controls" style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "12px" }}>
          <div style={{ flex: 1, minWidth: "240px" }}>
            <label htmlFor="admin-rider-search">Search Delivery Riders</label>
            <input
              id="admin-rider-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, email, phone, driving license, or vehicle number..."
            />
          </div>
          <div>
            <label htmlFor="admin-rider-status">Rider Status</label>
            <select id="admin-rider-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
      </div>

      {/* Riders Table */}
      {loading ? (
        <PageLoading label="Loading rider applications..." />
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <div className="responsive-table">
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "var(--gray-50)", borderBottom: "1px solid var(--gray-200)", fontSize: "0.78rem", color: "var(--gray-500)", textTransform: "uppercase" }}>
                  <th style={{ padding: "12px 16px" }}>Rider</th>
                  <th style={{ padding: "12px 16px" }}>Contact</th>
                  <th style={{ padding: "12px 16px" }}>Vehicle &amp; License</th>
                  <th style={{ padding: "12px 16px" }}>Trips</th>
                  <th style={{ padding: "12px 16px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((rider) => (
                  <tr key={rider._id} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.875rem" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "var(--dark)" }}>{rider.name}</div>
                      <div style={{ fontSize: "0.76rem", color: "var(--gray-500)" }}>
                        {rider.address?.city || "Location not set"}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: "0.82rem", color: "var(--gray-600)" }}>
                      <div>{rider.email}</div>
                      <div>{rider.phone || "—"}</div>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: "0.82rem" }}>
                      <div style={{ fontWeight: 600 }}>
                        {rider.vehicleDetails?.type || "—"} &bull; {rider.vehicleDetails?.number || "—"}
                      </div>
                      <div style={{ color: "var(--gray-500)" }}>
                        DL: {rider.drivingLicenseNumber || "Not provided"}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", fontWeight: 700 }}>{rider.tripsCompleted || 0}</td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                        <ApplicationStatusBadge status={rider.status} />
                        {rider.status === "approved" && (
                          <span style={{ fontSize: "0.72rem", color: rider.isAvailable ? "#15803d" : "var(--gray-500)", fontWeight: 600 }}>
                            {rider.isAvailable ? "● Online" : "○ Offline"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedRider(rider)}
                        >
                          <Eye size={13} /> Review
                        </button>
                        {rider.status === "pending" && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setModalAction({ mode: "approve", item: rider })}
                            >
                              <CheckCircle2 size={13} /> Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ color: "#dc2626", borderColor: "#fecaca" }}
                              onClick={() => setModalAction({ mode: "reject", item: rider })}
                            >
                              <XCircle size={13} /> Reject
                            </button>
                          </>
                        )}
                        {rider.status === "rejected" && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setModalAction({ mode: "approve", item: rider })}
                          >
                            <CheckCircle2 size={13} /> Approve
                          </button>
                        )}
                        {rider.status === "approved" && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: "#b45309", borderColor: "#fcd34d" }}
                            onClick={() => setModalAction({ mode: "suspend", item: rider })}
                          >
                            <Ban size={13} /> Suspend
                          </button>
                        )}
                        {rider.status === "suspended" && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setModalAction({ mode: "reactivate", item: rider })}
                          >
                            <CheckCircle2 size={13} /> Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ padding: "32px", textAlign: "center", color: "var(--gray-500)" }}>
                      No riders match your search and status filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            currentPage={page}
            totalItems={filteredRiders.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      <RiderDetails
        rider={selectedRider}
        onClose={() => setSelectedRider(null)}
        onPreviewDocument={(docMeta, title) => setPreviewDoc({ docMeta, title })}
        onApprove={(item) => setModalAction({ mode: "approve", item })}
        onReject={(item) => setModalAction({ mode: "reject", item })}
        onSuspend={(item, suspend) =>
          setModalAction({ mode: suspend ? "suspend" : "reactivate", item })
        }
        saving={saving}
      />

      <DocumentPreviewModal
        documentMeta={previewDoc?.docMeta}
        title={previewDoc?.title}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmActionModal
        open={Boolean(modalAction)}
        title={
          modalAction?.mode === "approve"
            ? "Approve Delivery Rider"
            : modalAction?.mode === "reject"
              ? "Reject Rider Registration"
              : modalAction?.mode === "suspend"
                ? "Suspend Delivery Rider"
                : "Reactivate Delivery Rider"
        }
        description={
          modalAction?.mode === "approve"
            ? `Approve "${modalAction?.item?.name}"? They will be notified and permitted to go online and accept deliveries.`
            : modalAction?.mode === "reject"
              ? `Reject "${modalAction?.item?.name}"? Provide a rejection reason for the applicant.`
              : modalAction?.mode === "suspend"
                ? `Suspend "${modalAction?.item?.name}"? They will be taken offline and blocked from receiving new deliveries.`
                : `Reactivate "${modalAction?.item?.name}" so they can sign in and resume deliveries?`
        }
        confirmLabel={
          modalAction?.mode === "approve"
            ? "Approve Rider"
            : modalAction?.mode === "reject"
              ? "Reject Rider"
              : modalAction?.mode === "suspend"
                ? "Suspend Rider"
                : "Reactivate Rider"
        }
        confirmVariant={
          modalAction?.mode === "reject"
            ? "danger"
            : modalAction?.mode === "suspend"
              ? "warning"
              : "primary"
        }
        requireReason={modalAction?.mode === "reject"}
        reasonLabel={
          modalAction?.mode === "reject"
            ? "Rejection Reason"
            : modalAction?.mode === "suspend"
              ? "Suspension Reason"
              : ""
        }
        submitting={saving}
        onConfirm={handleConfirmAction}
        onCancel={() => setModalAction(null)}
      />
    </AdminLayout>
  );
};
