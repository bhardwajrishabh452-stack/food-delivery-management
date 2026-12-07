import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const PaginationControls = ({ currentPage, totalItems, pageSize = 8, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "14px 18px",
        borderTop: "1px solid var(--gray-200)",
        background: "#ffffff"
      }}
    >
      <div style={{ fontSize: "0.825rem", color: "var(--gray-500)" }}>
        Showing <b>{start}</b>–<b>{end}</b> of <b>{totalItems}</b> records
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft size={14} /> Prev
        </button>

        <span style={{ fontSize: "0.825rem", fontWeight: 700, padding: "0 8px", color: "var(--gray-700)" }}>
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};
