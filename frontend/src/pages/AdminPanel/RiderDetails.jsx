import React from "react";
import { X, Bike, Mail, Phone, MapPin, FileText, Clock, CheckCircle2, XCircle, Ban, ShieldAlert } from "lucide-react";
import { ApplicationStatusBadge } from "../../components/Admin/AdminLayout";

export const RiderDetails = ({
  rider,
  onClose,
  onPreviewDocument,
  onApprove,
  onReject,
  onSuspend,
  saving = false
}) => {
  if (!rider) return null;

  const docs = rider.documents || {};
  const history = rider.approvalHistory || [];

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={`Rider details for ${rider.name}`}>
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
            <Bike size={20} color="#34d399" />
            <div>
              <h3 style={{ fontSize: "1.15rem", fontWeight: 800 }}>{rider.name}</h3>
              <div style={{ fontSize: "0.78rem", opacity: 0.85 }}>
                {rider.vehicleDetails?.type || "Rider"} &bull; {rider.vehicleDetails?.number || "No plate"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close rider details"
            style={{ background: "rgba(255,255,255,0.16)", color: "#ffffff", borderRadius: "8px", padding: "6px" }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "22px", maxHeight: "76vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Status Summary */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "14px", background: "var(--gray-50)", borderRadius: "12px", border: "1px solid var(--gray-200)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <ApplicationStatusBadge status={rider.status} />
              <span className={`badge ${rider.isAvailable ? "badge-success" : "badge-warning"}`}>
                {rider.isAvailable ? "Online" : "Offline"}
              </span>
            </div>
            <div style={{ fontSize: "0.825rem", color: "var(--gray-600)" }}>
              Completed Trips: <b>{rider.tripsCompleted || 0}</b> &bull; Active: <b>{rider.activeDeliveries || 0}</b>
            </div>
          </div>

          {rider.rejectionReason && (
            <div className="page-feedback page-feedback-error" style={{ margin: 0 }}>
              <b>Reason:</b> {rider.rejectionReason}
            </div>
          )}

          {/* Contact & License Info */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "14px" }}>
            <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "8px" }}>
                Contact &amp; Address
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.875rem" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><Mail size={14} color="#065f46" /> {rider.email}</span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><Phone size={14} color="#065f46" /> {rider.phone || "Not provided"}</span>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}><ShieldAlert size={14} color="#d97706" /> Emergency: {rider.emergencyContact || "Not provided"}</span>
                <span style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <MapPin size={14} color="#065f46" style={{ marginTop: "3px", flexShrink: 0 }} />
                  <span>
                    {rider.address?.street || rider.address?.city
                      ? `${rider.address?.street || ""} ${rider.address?.city || ""}`.trim()
                      : "Address not provided"}
                  </span>
                </span>
              </div>
            </div>

            <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "8px" }}>
                Vehicle &amp; License Verification
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "0.875rem" }}>
                <div>Driving License: <b>{rider.drivingLicenseNumber || "Not provided"}</b></div>
                <div>Vehicle Type: <b>{rider.vehicleDetails?.type || "—"}</b></div>
                <div>Registration No: <b>{rider.vehicleDetails?.number || "—"}</b></div>
                <div>Make / Model: <b>{rider.vehicleDetails?.model || "—"}</b></div>
              </div>
            </div>
          </div>

          {/* Uploaded Documents */}
          <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "10px" }}>
              Identity &amp; Verification Documents
            </div>
            {!docs.profilePhoto && !docs.drivingLicense && !docs.identityDocument ? (
              <div style={{ fontSize: "0.85rem", color: "var(--gray-500)" }}>
                No verification documents attached to this registration.
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                {docs.profilePhoto && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onPreviewDocument(docs.profilePhoto, `${rider.name} – Profile Photo`)}
                  >
                    <FileText size={14} /> Preview Profile Photo
                  </button>
                )}
                {docs.drivingLicense && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onPreviewDocument(docs.drivingLicense, `${rider.name} – Driving License`)}
                  >
                    <FileText size={14} /> Preview Driving License
                  </button>
                )}
                {docs.identityDocument && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onPreviewDocument(docs.identityDocument, `${rider.name} – Aadhaar / Identity Document`)}
                  >
                    <FileText size={14} /> Preview Identity Document
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Audit History */}
          {history.length > 0 && (
            <div style={{ padding: "14px", border: "1px solid var(--gray-200)", borderRadius: "12px" }}>
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--gray-400)", textTransform: "uppercase", marginBottom: "10px" }}>
                Verification Audit Trail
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

          {/* Actions */}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "10px", paddingTop: "10px", borderTop: "1px solid var(--gray-200)" }}>
            {rider.status !== "approved" && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={saving}
                onClick={() => onApprove(rider)}
              >
                <CheckCircle2 size={14} /> {rider.status === "suspended" ? "Reactivate Rider" : "Approve Rider"}
              </button>
            )}
            {rider.status === "pending" && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: "#dc2626", color: "#ffffff" }}
                disabled={saving}
                onClick={() => onReject(rider)}
              >
                <XCircle size={14} /> Reject Registration
              </button>
            )}
            {rider.status === "approved" && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: "#d97706", color: "#ffffff" }}
                disabled={saving}
                onClick={() => onSuspend(rider, true)}
              >
                <Ban size={14} /> Suspend Rider
              </button>
            )}
            {rider.status === "suspended" && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={saving}
                onClick={() => onSuspend(rider, false)}
              >
                <CheckCircle2 size={14} /> Reactivate Rider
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
