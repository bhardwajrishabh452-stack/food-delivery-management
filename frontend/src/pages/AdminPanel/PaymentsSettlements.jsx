import React, { useEffect, useState } from "react";
import { RefreshCw, DollarSign, CheckCircle2 } from "lucide-react";
import { api } from "../../services/api";
import { AdminLayout } from "../../components/Admin/AdminLayout";
import { ConfirmActionModal } from "../../components/Admin/ConfirmActionModal";
import { PageFeedback, PageLoading } from "../../components/PageFeedback";

export const PaymentsSettlements = () => {
  const [orders, setOrders] = useState([]);
  const [settlementData, setSettlementData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedRest, setSelectedRest] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadFinance = async () => {
    try {
      setLoading(true);
      setError("");
      const [ordersRes, settRes] = await Promise.all([
        api.admin.getOrders(),
        api.settlements.getOverview()
      ]);
      if (ordersRes.success) setOrders(ordersRes.data || []);
      if (settRes.success) setSettlementData(settRes.data);
    } catch (err) {
      setError(err.message || "Unable to load payments and settlements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, []);

  const handleRecordSettlement = async (notes) => {
    if (!selectedRest) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const res = await api.settlements.process({
        entityType: "restaurant",
        entityId: selectedRest.restaurantId,
        amount: selectedRest.netPayable,
        notes: notes || `Settlement recorded for ${selectedRest.restaurantName}`
      });
      if (res.success) {
        setNotice(res.message || "Settlement recorded successfully.");
        setSelectedRest(null);
        await loadFinance();
      }
    } catch (err) {
      setError(err.message || "Unable to record settlement.");
    } finally {
      setSaving(false);
    }
  };

  const summary = settlementData?.summary || {
    totalGMV: 0,
    totalPlatformCommission: 0,
    pendingPayouts: 0,
    settledPayouts: 0
  };
  const restaurants = settlementData?.restaurants || [];
  const ledger = settlementData?.settlementsLedger || [];

  return (
    <AdminLayout
      title="Payments & Settlements"
      subtitle="Platform commission engine, vendor payout balances, and order payment records."
      actions={
        <button type="button" className="btn btn-dark btn-sm" onClick={loadFinance} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      }
    >
      <PageFeedback message={error} />
      <PageFeedback message={notice} type="success" />

      {loading && !settlementData ? (
        <PageLoading label="Loading payment and settlement records..." />
      ) : (
        <>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Gross Revenue (GMV)</span>
              <span className="admin-kpi-value" style={{ color: "#065f46" }}>₹{summary.totalGMV || 0}</span>
            </div>
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Platform Commission</span>
              <span className="admin-kpi-value" style={{ color: "#15803d" }}>₹{summary.totalPlatformCommission || 0}</span>
            </div>
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Pending Vendor Payouts</span>
              <span className="admin-kpi-value" style={{ color: "#d97706" }}>₹{summary.pendingPayouts || 0}</span>
            </div>
            <div className="admin-kpi-card">
              <span className="admin-kpi-label">Recorded Settlements</span>
              <span className="admin-kpi-value" style={{ color: "#0f766e" }}>₹{summary.settledPayouts || 0}</span>
            </div>
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--gray-200)" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b" }}>
                Restaurant Commission &amp; Payable Balances
              </h2>
            </div>
            <div className="responsive-table">
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "var(--gray-50)", borderBottom: "1px solid var(--gray-200)", fontSize: "0.78rem", color: "var(--gray-500)", textTransform: "uppercase" }}>
                    <th style={{ padding: "12px 16px" }}>Restaurant</th>
                    <th style={{ padding: "12px 16px" }}>Orders</th>
                    <th style={{ padding: "12px 16px" }}>Subtotal</th>
                    <th style={{ padding: "12px 16px" }}>Commission</th>
                    <th style={{ padding: "12px 16px" }}>Net Payable</th>
                    <th style={{ padding: "12px 16px", textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {restaurants.map((r) => (
                    <tr key={r.restaurantId} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.875rem" }}>
                      <td style={{ padding: "12px 16px", fontWeight: 700 }}>{r.restaurantName}</td>
                      <td style={{ padding: "12px 16px" }}>{r.ordersCount}</td>
                      <td style={{ padding: "12px 16px" }}>₹{r.subtotal}</td>
                      <td style={{ padding: "12px 16px", color: "#dc2626", fontWeight: 600 }}>- ₹{r.commission}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 800, color: "#15803d" }}>₹{r.netPayable}</td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={r.netPayable <= 0}
                          onClick={() => setSelectedRest(r)}
                        >
                          <DollarSign size={13} /> Record Settlement
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--gray-200)" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#064e3b" }}>
                Settlement Ledger &amp; Recent Order Payments
              </h2>
            </div>
            <div className="responsive-table">
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "var(--gray-50)", borderBottom: "1px solid var(--gray-200)", fontSize: "0.78rem", color: "var(--gray-500)", textTransform: "uppercase" }}>
                    <th style={{ padding: "12px 16px" }}>Vendor / Order</th>
                    <th style={{ padding: "12px 16px" }}>Reference</th>
                    <th style={{ padding: "12px 16px" }}>Amount</th>
                    <th style={{ padding: "12px 16px" }}>Status</th>
                    <th style={{ padding: "12px 16px" }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((s) => (
                    <tr key={s._id} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.875rem" }}>
                      <td style={{ padding: "12px 16px", fontWeight: 700 }}>{s.entityName}</td>
                      <td style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: "0.8rem" }}>{s.payoutReference}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 800, color: "#15803d" }}>₹{s.payoutAmount}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} /> {s.status}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", color: "var(--gray-500)", fontSize: "0.8rem" }}>
                        {s.settledAt ? new Date(s.settledAt).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))}
                  {orders.slice(0, 5).map((o) => (
                    <tr key={`pay-${o._id}`} style={{ borderBottom: "1px solid var(--gray-100)", fontSize: "0.85rem" }}>
                      <td style={{ padding: "12px 16px" }}>Order #{o.orderNumber} ({o.restaurantName})</td>
                      <td style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: "0.78rem" }}>{o.payment?.transactionId || o.payment?.method}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 700 }}>₹{o.pricing?.total}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <span className={`badge ${o.payment?.status === "COMPLETED" ? "badge-success" : "badge-warning"}`}>
                          {o.payment?.status || "PENDING"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", color: "var(--gray-500)", fontSize: "0.8rem" }}>
                        {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <ConfirmActionModal
        open={Boolean(selectedRest)}
        title="Record Restaurant Settlement"
        description={`Record simulated settlement of ₹${selectedRest?.netPayable || 0} for "${selectedRest?.restaurantName}"?`}
        confirmLabel={`Confirm Settlement (₹${selectedRest?.netPayable || 0})`}
        reasonLabel="Settlement Notes"
        reasonPlaceholder="Weekly commission cycle note..."
        submitting={saving}
        onConfirm={handleRecordSettlement}
        onCancel={() => setSelectedRest(null)}
      />
    </AdminLayout>
  );
};
