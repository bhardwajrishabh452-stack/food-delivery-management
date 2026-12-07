import React from "react";
import { X, Store, User, Mail, Phone, MapPin, FileText, Clock, CheckCircle2, XCircle } from "lucide-react";
import { ApplicationStatusBadge } from "../../components/Admin/AdminLayout";

export const RestaurantDetails = ({
  restaurant,
  onClose,
  onPreviewDocument,
  onApprove,
  onReject,
  onToggleOpen,
  saving = false
}) => {
  if (!restaurant) return null;

  const docs = restaurant.documents || {};
  const history = restaurant.approvalHistory || [];

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={`Details for ${restaurant.name}`}>
      <div className="modal-content" style={{ maxWidth: "680px", width: "100%" }}>
        <div
          style={{
            background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
            color: "#ffffff",
            padding: "18px 22px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Store size={20} color="#34d399" />
            <div>
              <h3 style={{ fontSize: "1.15rem", fontWeight: 800 }}>{restaurant.name}</h3>
              <div style={{ fontSize: "0.78rem", opacity: 0.85 }}>
                {(restaurant.cuisine || []).join(" · ") || "Multi-Cuisine"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close restaurant details"
            style={{ background: "rgba(255,255,255,0.16)", color: "#ffffff", borderRadius: "8px", padding: "6px" }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "22px", maxHeight: "76vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Status & Summary */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px", background: "var(--gray-50)", borderRadius: "12px", border: "1px solid var(--gray-200)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <ApplicationStatusBadge status={restaurant.status} />
              <span className={`badge ${restaurant.isOpen ? "badge-success" : "badge-warning"}`}>
                {restaurant.isOpen ? "Service Open" : "Service Closed"}
              </span>
            </div>
            <div style={{ fontSize: "0.825rem", color: "var(--gray-600)" }}>
              Commission: <b>{restaurant.commissionRate || 15}%</b> &bull; Rating: <b>{restaurant.rating ?? 0}</b>
            </div>
          </div>

          {restaurant.rejectionReason && (
            <div className="page-feedback page-feedback-error" style={{ margin: 0 }}>
              <b>Rejection Reason:</b> {restaurant.rejectionReason}
            </div>
          )}

          {/* Owner & Address Details */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
            <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "8px" }}>
                Owner Information
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.875rem" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><User size={14} color="#065f46" /> <b>{restaurant.ownerName}</b></span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><Mail size={14} color="#065f46" /> {restaurant.ownerEmail || "Catalog listing"}</span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><Phone size={14} color="#065f46" /> {restaurant.ownerPhone || "Not provided"}</span>
              </div>
            </div>

            <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "8px" }}>
                Location &amp; Profile
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.875rem" }}>
                <span style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <MapPin size={14} color="#065f46" style={{ marginTop: "3px", flexShrink: 0 }} />
                  <span>{restaurant.address?.street || "N/A"}, {restaurant.address?.city || "N/A"}</span>
                </span>
                <span style={{ color: "var(--gray-500)", fontSize: "0.8rem" }}>{restaurant.tagline}</span>
              </div>
            </div>
          </div>

          {/* Uploaded Documents */}
          <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "10px" }}>
              Verification Documents
            </div>
            {!docs.businessLicense && !docs.restaurantPhoto ? (
              <div style={{ fontSize: "0.85rem", color: "var(--gray-500)" }}>
                No verification documents attached to this registration.
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                {docs.businessLicense && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onPreviewDocument(docs.businessLicense, `${restaurant.name} – Business License`)}
                  >
                    <FileText size={14} /> Preview Business / FSSAI License
                  </button>
                )}
                {docs.restaurantPhoto && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onPreviewDocument(docs.restaurantPhoto, `${restaurant.name} – Storefront Photo`)}
                  >
                    <FileText size={14} /> Preview Storefront Photo
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Audit History */}
          {history.length > 0 && (
            <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "10px" }}>
                Approval Audit Trail
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {history.map((entry, idx) => (
                  <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "0.825rem" }}>
                    <Clock size={14} color="#065f46" style={{ marginTop: "3px" }} />
                    <div>
                      <b>{entry.action.toUpperCase()}</b> ({entry.status})
                      {entry.adminName ? ` by ${entry.adminName}` : ""}
                      {entry.reason ? ` — Reason: ${entry.reason}` : ""}
                      <div style={{ fontSize: "0.74rem", color: "var(--gray-400)" }}>
                        {new Date(entry.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions Footer */}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "10px", paddingTop: "10px", borderTop: "1px solid var(--gray-200)" }}>
            {restaurant.status === "approved" && onToggleOpen && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={saving}
                onClick={() => onToggleOpen(restaurant)}
              >
                {restaurant.isOpen ? "Close Service" : "Open Service"}
              </button>
            )}
            {restaurant.status !== "approved" && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={saving}
                onClick={() => onApprove(restaurant)}
              >
                <CheckCircle2 size={14} /> Approve Restaurant
              </button>
            )}
            {restaurant.status !== "rejected" && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: "#dc2626", color: "#ffffff" }}
                disabled={saving}
                onClick={() => onReject(restaurant)}
              >
                <XCircle size={14} /> Reject Registration
              </button>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
