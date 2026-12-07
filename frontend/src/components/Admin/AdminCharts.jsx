import React from "react";

export const HorizontalBarChart = ({ title, subtitle, items = [] }) => {
  const maxValue = Math.max(1, ...items.map((item) => Number(item.value || 0)));

  return (
    <div className="card" style={{ padding: "22px" }}>
      <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b", marginBottom: "4px" }}>
        {title}
      </h3>
      {subtitle && (
        <p style={{ fontSize: "0.8rem", color: "var(--gray-500)", marginBottom: "16px" }}>
          {subtitle}
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {items.map((item) => {
          const val = Number(item.value || 0);
          const pct = Math.round((val / maxValue) * 100);
          return (
            <div key={item.label}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.825rem", marginBottom: "5px" }}>
                <span style={{ fontWeight: 600, color: "var(--gray-700)" }}>{item.label}</span>
                <span style={{ fontWeight: 800, color: "var(--dark)" }}>{val}</span>
              </div>
              <div style={{ height: "10px", background: "var(--gray-100)", borderRadius: "9999px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: item.color || "#10b981",
                    borderRadius: "9999px",
                    transition: "width 0.35s ease"
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const DonutBreakdownChart = ({ title, subtitle, items = [] }) => {
  const total = items.reduce((sum, item) => sum + Number(item.value || 0), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let accumulatedOffset = 0;

  return (
    <div className="card" style={{ padding: "22px" }}>
      <h3 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b", marginBottom: "4px" }}>
        {title}
      </h3>
      {subtitle && (
        <p style={{ fontSize: "0.8rem", color: "var(--gray-500)", marginBottom: "16px" }}>
          {subtitle}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "24px" }}>
        <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={title}>
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke="#e2e8f0"
            strokeWidth="18"
          />
          {total > 0 &&
            items.map((item) => {
              const value = Number(item.value || 0);
              if (value <= 0) return null;
              const dashLength = (value / total) * circumference;
              const dashArray = `${dashLength} ${circumference - dashLength}`;
              const offset = -accumulatedOffset;
              accumulatedOffset += dashLength;
              return (
                <circle
                  key={item.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={item.color || "#10b981"}
                  strokeWidth="18"
                  strokeDasharray={dashArray}
                  strokeDashoffset={offset}
                  transform="rotate(-90 70 70)"
                />
              );
            })}
          <text x="70" y="68" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0f172a">
            {total}
          </text>
          <text x="70" y="85" textAnchor="middle" fontSize="11" fontWeight="600" fill="#64748b">
            TOTAL
          </text>
        </svg>

        <div style={{ flex: 1, minWidth: "150px", display: "flex", flexDirection: "column", gap: "8px" }}>
          {items.map((item) => (
            <div key={item.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.85rem" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--gray-700)", fontWeight: 600 }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", background: item.color || "#10b981" }} />
                {item.label}
              </span>
              <span style={{ fontWeight: 800, color: "var(--dark)" }}>{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
