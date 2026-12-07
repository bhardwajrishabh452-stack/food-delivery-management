import React, { useState, useEffect } from "react";
import { X, AlertTriangle, CheckCircle2 } from "lucide-react";

export const ConfirmActionModal = ({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  confirmVariant = "primary",
  requireReason = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Provide a clear reason...",
  submitting = false,
  onConfirm,
  onCancel
}) => {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setValidationError("");
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (requireReason && !trimmed) {
      setValidationError("A reason is required to proceed.");
      return;
    }
    onConfirm(trimmed);
  };

  const confirmStyle =
    confirmVariant === "danger"
      ? { background: "#dc2626", color: "#ffffff" }
      : confirmVariant === "warning"
        ? { background: "#d97706", color: "#ffffff" }
        : { background: "#065f46", color: "#ffffff" };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-content" style={{ maxWidth: "480px" }}>
        <div
          style={{
            padding: "18px 22px",
            borderBottom: "1px solid var(--gray-200)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {confirmVariant === "danger" || confirmVariant === "warning" ? (
              <AlertTriangle size={20} color={confirmVariant === "danger" ? "#dc2626" : "#d97706"} />
            ) : (
              <CheckCircle2 size={20} color="#059669" />
            )}
            <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--dark)" }}>{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            style={{ background: "transparent", color: "var(--gray-500)" }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "22px" }}>
          <p style={{ fontSize: "0.9rem", color: "var(--gray-600)", marginBottom: "16px", lineHeight: 1.55 }}>
            {description}
          </p>

          {(requireReason || reasonLabel) && (
            <div style={{ marginBottom: "16px" }}>
              <label
                htmlFor="confirm-action-reason"
                style={{ display: "block", fontSize: "0.825rem", fontWeight: 700, color: "var(--gray-700)", marginBottom: "6px" }}
              >
                {reasonLabel} {requireReason ? "*" : "(optional)"}
              </label>
              <textarea
                id="confirm-action-reason"
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setValidationError("");
                }}
                placeholder={reasonPlaceholder}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid var(--gray-300)",
                  fontSize: "0.875rem",
                  resize: "vertical"
                }}
              />
              {validationError && (
                <div style={{ color: "#dc2626", fontSize: "0.8rem", marginTop: "6px" }}>{validationError}</div>
              )}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
            <button type="button" onClick={onCancel} className="btn btn-outline btn-sm" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-sm" style={confirmStyle} disabled={submitting}>
              {submitting ? "Processing..." : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
