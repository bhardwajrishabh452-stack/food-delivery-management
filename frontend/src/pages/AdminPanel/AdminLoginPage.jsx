import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ShieldCheck, Lock, Mail, ArrowLeft } from "lucide-react";

export const AdminLoginPage = () => {
  const { user, adminLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");
      await adminLogin(email, password);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to authenticate administrator");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "480px", margin: "40px auto 80px" }}>
      <Link
        to="/login"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          color: "var(--gray-600)",
          fontWeight: 600,
          fontSize: "0.875rem",
          marginBottom: "14px"
        }}
      >
        <ArrowLeft size={16} /> Back to Standard Sign In
      </Link>

      <div
        className="card"
        style={{
          overflow: "hidden",
          border: "1px solid #065f46"
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
            color: "#ffffff",
            padding: "28px 32px",
            textAlign: "center"
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: "rgba(255, 255, 255, 0.14)",
              border: "1px solid rgba(255, 255, 255, 0.28)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px"
            }}
          >
            <ShieldCheck size={30} color="#34d399" />
          </div>
          <h1 style={{ fontSize: "1.55rem", fontWeight: 800, marginBottom: "6px" }}>
            FDS Platform Admin Portal
          </h1>
          <p style={{ fontSize: "0.875rem", opacity: 0.9 }}>
            Restricted access for authorized platform administrators.
          </p>
        </div>

        <div style={{ padding: "32px" }}>
          {error && (
            <div
              role="alert"
              style={{
                padding: "10px 12px",
                background: "#fee2e2",
                color: "#b91c1c",
                borderRadius: "8px",
                fontSize: "0.85rem",
                marginBottom: "16px"
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label
                htmlFor="admin-email"
                style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--gray-700)", display: "block", marginBottom: "6px" }}
              >
                Administrator Email
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid var(--gray-300)", borderRadius: "8px", padding: "10px 14px" }}>
                <Mail size={16} color="var(--gray-400)" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@yourdomain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ border: "none", width: "100%", fontSize: "0.9rem" }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--gray-700)", display: "block", marginBottom: "6px" }}
              >
                Administrator Password
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", border: "1px solid var(--gray-300)", borderRadius: "8px", padding: "10px 14px" }}>
                <Lock size={16} color="var(--gray-400)" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder=""
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ border: "none", width: "100%", fontSize: "0.9rem" }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg"
              style={{
                width: "100%",
                marginTop: "6px",
                borderRadius: "10px",
                background: "#065f46"
              }}
            >
              {loading ? "Verifying Credentials..." : "Sign In to Admin Dashboard"}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: "20px", color: "var(--gray-500)", fontSize: "0.78rem", lineHeight: 1.5 }}>
            Public admin registration is disabled. Initial administrator credentials are provisioned securely via server environment variables or the backend seed script.
          </p>
        </div>
      </div>
    </div>
  );
};
