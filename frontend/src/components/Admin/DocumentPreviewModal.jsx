import React, { useEffect, useState } from "react";
import { X, Download, FileText, AlertCircle } from "lucide-react";
import { api } from "../../services/api";

export const DocumentPreviewModal = ({ documentMeta, title = "Verification Document", onClose }) => {
  const [blobInfo, setBlobInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!documentMeta?.documentId) return undefined;
    let active = true;
    let createdUrl = null;

    const loadDoc = async () => {
      try {
        setLoading(true);
        setError("");
        const result = await api.admin.fetchDocumentBlobUrl(documentMeta.documentId);
        createdUrl = result.blobUrl;
        if (active) {
          setBlobInfo(result);
        } else {
          URL.revokeObjectURL(result.blobUrl);
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load verification document.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDoc();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [documentMeta?.documentId]);

  if (!documentMeta) return null;

  const isPdf = (blobInfo?.mimeType || documentMeta.mimeType || "").includes("pdf");

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-content" style={{ maxWidth: "740px", width: "100%" }}>
        <div
          style={{
            background: "#064e3b",
            color: "#ffffff",
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <FileText size={18} color="#34d399" />
            <div>
              <div style={{ fontWeight: 700, fontSize: "1rem" }}>{title}</div>
              <div style={{ fontSize: "0.75rem", opacity: 0.85 }}>{documentMeta.fileName}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            style={{ background: "rgba(255,255,255,0.15)", color: "#ffffff", borderRadius: "8px", padding: "6px" }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: "20px", maxHeight: "75vh", overflowY: "auto", background: "#f8fafc" }}>
          {loading && (
            <div className="page-loading">
              <div className="loading-spinner" />
              <span>Decrypting &amp; loading document securely...</span>
            </div>
          )}

          {error && (
            <div className="page-feedback page-feedback-error" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && blobInfo && (
            <div>
              {isPdf ? (
                <iframe
                  src={blobInfo.blobUrl}
                  title={documentMeta.fileName || "Verification PDF"}
                  style={{ width: "100%", height: "460px", border: "1px solid var(--gray-200)", borderRadius: "10px", background: "#ffffff" }}
                />
              ) : (
                <div style={{ textAlign: "center", background: "#ffffff", padding: "12px", borderRadius: "10px", border: "1px solid var(--gray-200)" }}>
                  <img
                    src={blobInfo.blobUrl}
                    alt={documentMeta.fileName || title}
                    style={{ maxWidth: "100%", maxHeight: "460px", objectFit: "contain", borderRadius: "8px" }}
                  />
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "16px" }}>
                <a
                  href={blobInfo.blobUrl}
                  download={documentMeta.fileName || "document"}
                  className="btn btn-outline btn-sm"
                >
                  <Download size={14} /> Download Copy
                </a>
                <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
                  Close Preview
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
