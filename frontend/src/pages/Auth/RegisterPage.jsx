import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import { UtensilsCrossed, Upload, CheckCircle2, FileText } from "lucide-react";

const ALLOWED_DOC_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_DOC_BYTES = 2 * 1024 * 1024;

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "customer",
    restaurantName: "",
    restaurantStreet: "",
    restaurantCity: "",
    cuisine: "",
    tagline: "",
    vehicleType: "Motorcycle",
    vehicleNumber: "",
    vehicleModel: "",
    drivingLicenseNumber: "",
    addressStreet: "",
    addressCity: "",
    emergencyContact: ""
  });
  const [documents, setDocuments] = useState({});
  const [uploadingKey, setUploadingKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleDocumentUpload = async (docKey, file) => {
    if (!file) return;
    setError("");
    if (!ALLOWED_DOC_TYPES.includes(file.type)) {
      setError("Documents must be JPEG, PNG, WEBP images or PDF files.");
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setError("Each uploaded document must be 2MB or smaller.");
      return;
    }

    try {
      setUploadingKey(docKey);
      const res = await api.uploads.verification(file);
      if (res.success) {
        setDocuments((prev) => ({
          ...prev,
          [docKey]: res.data
        }));
      }
    } catch (err) {
      setError(err.message || "Failed to upload document.");
    } finally {
      setUploadingKey("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");

      const payload = {
        ...formData,
        ...(formData.role === "restaurant" && {
          documents: {
            ...(documents.businessLicense && { businessLicense: documents.businessLicense }),
            ...(documents.restaurantPhoto && { restaurantPhoto: documents.restaurantPhoto })
          }
        }),
        ...(formData.role === "rider" && {
          documents: {
            ...(documents.profilePhoto && { profilePhoto: documents.profilePhoto }),
            ...(documents.drivingLicense && { drivingLicense: documents.drivingLicense }),
            ...(documents.identityDocument && { identityDocument: documents.identityDocument })
          }
        })
      };

      const user = await register(payload);
      if (user.role === "restaurant") navigate("/restaurant-panel");
      else if (user.role === "rider") navigate("/delivery-panel");
      else navigate("/");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const renderDocInput = (docKey, id, label, required = false, accept = ".jpg,.jpeg,.png,.webp,.pdf") => {
    const uploaded = documents[docKey];
    const isUploading = uploadingKey === docKey;
    return (
      <div
        style={{
          padding: "12px",
          borderRadius: "10px",
          border: "1px dashed var(--gray-300)",
          background: uploaded ? "#f0fdf4" : "var(--gray-50)"
        }}
      >
        <label htmlFor={id} style={{ fontSize: "0.825rem", fontWeight: 700, color: "var(--gray-700)", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
          <span>{label}{required ? " *" : ""}</span>
          {uploaded && (
            <span style={{ color: "#15803d", display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.75rem" }}>
              <CheckCircle2 size={14} /> Uploaded
            </span>
          )}
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <input
            id={id}
            type="file"
            accept={accept}
            required={required && !uploaded}
            onChange={(event) => handleDocumentUpload(docKey, event.target.files?.[0])}
            style={{ fontSize: "0.8rem", width: "100%" }}
          />
        </div>
        {isUploading && (
          <div style={{ fontSize: "0.75rem", color: "var(--primary-hover)", marginTop: "6px", display: "flex", alignItems: "center", gap: "6px" }}>
            <Upload size={12} /> Uploading &amp; validating file...
          </div>
        )}
        {uploaded && !isUploading && (
          <div style={{ fontSize: "0.75rem", color: "var(--gray-600)", marginTop: "6px", display: "flex", alignItems: "center", gap: "6px" }}>
            <FileText size={12} /> {uploaded.fileName} ({Math.max(1, Math.round(uploaded.size / 1024))} KB)
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ maxWidth: "560px", margin: "40px auto 80px" }}>
      <div className="card" style={{ padding: "36px" }}>
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px"
            }}
          >
            <UtensilsCrossed size={28} />
          </div>
          <h2 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--dark)" }}>
            Create an FDS Account
          </h2>
          <p style={{ color: "var(--gray-500)", fontSize: "0.875rem", marginTop: "4px" }}>
            Create an account to order, manage a restaurant, or deliver orders.
          </p>
        </div>

        {error && (
          <div role="alert" style={{ padding: "10px", background: "#fee2e2", color: "#b91c1c", borderRadius: "8px", fontSize: "0.85rem", marginBottom: "16px" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label htmlFor="account-role" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
              Account type
            </label>
            <select
              id="account-role"
              value={formData.role}
              onChange={(event) => {
                setFormData({ ...formData, role: event.target.value });
                setDocuments({});
              }}
              style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
            >
              <option value="customer">Customer</option>
              <option value="restaurant">Restaurant partner</option>
              <option value="rider">Delivery rider</option>
            </select>
          </div>

          {formData.role !== "customer" && (
            <div className="page-feedback page-feedback-info" style={{ margin: 0, fontSize: "0.825rem" }}>
              New {formData.role === "restaurant" ? "restaurant partner" : "delivery rider"} registrations enter <b>Pending</b> status and require Platform Admin verification before going live.
            </div>
          )}

          <div>
            <label htmlFor="register-name" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
              Full Name
            </label>
            <input
              id="register-name"
              type="text"
              required
              maxLength={100}
              placeholder="e.g. Rahul Sharma"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
            />
          </div>

          {formData.role === "restaurant" && (
            <>
              <div>
                <label htmlFor="restaurant-name" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                  Restaurant / Kitchen Name
                </label>
                <input
                  id="restaurant-name"
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g. Royal Punjab Dhaba"
                  value={formData.restaurantName}
                  onChange={(e) => setFormData({ ...formData, restaurantName: e.target.value })}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label htmlFor="restaurant-cuisine" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    Cuisines (comma separated)
                  </label>
                  <input
                    id="restaurant-cuisine"
                    type="text"
                    placeholder="North Indian, Biryani"
                    value={formData.cuisine}
                    onChange={(e) => setFormData({ ...formData, cuisine: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  />
                </div>
                <div>
                  <label htmlFor="restaurant-tagline" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    Tagline
                  </label>
                  <input
                    id="restaurant-tagline"
                    type="text"
                    maxLength={140}
                    placeholder="Authentic Woodfired Kitchen"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="restaurant-street" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                  Street address
                </label>
                <input
                  id="restaurant-street"
                  type="text"
                  required
                  maxLength={160}
                  autoComplete="street-address"
                  value={formData.restaurantStreet}
                  onChange={(e) => setFormData({ ...formData, restaurantStreet: e.target.value })}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                />
              </div>
              <div>
                <label htmlFor="restaurant-city" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                  City
                </label>
                <input
                  id="restaurant-city"
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="address-level2"
                  value={formData.restaurantCity}
                  onChange={(e) => setFormData({ ...formData, restaurantCity: e.target.value })}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                />
              </div>
              {renderDocInput("businessLicense", "restaurant-license-doc", "Business / FSSAI License Document (PDF or Image)")}
              {renderDocInput("restaurantPhoto", "restaurant-photo-doc", "Restaurant Storefront / Kitchen Photo", false, ".jpg,.jpeg,.png,.webp")}
            </>
          )}

          {formData.role === "rider" && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label htmlFor="vehicle-type" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    Vehicle type
                  </label>
                  <select
                    id="vehicle-type"
                    value={formData.vehicleType}
                    onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  >
                    <option>Motorcycle</option>
                    <option>Scooter</option>
                    <option>Bicycle</option>
                    <option>Car</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="vehicle-number" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    Vehicle registration number
                  </label>
                  <input
                    id="vehicle-number"
                    type="text"
                    required
                    maxLength={24}
                    autoComplete="off"
                    placeholder="DL 01 AB 1234"
                    value={formData.vehicleNumber}
                    onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label htmlFor="vehicle-model" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    Vehicle make / model
                  </label>
                  <input
                    id="vehicle-model"
                    type="text"
                    maxLength={80}
                    placeholder="Honda Activa 6G"
                    value={formData.vehicleModel}
                    onChange={(e) => setFormData({ ...formData, vehicleModel: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  />
                </div>
                <div>
                  <label htmlFor="driving-license-number" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    Driving License Number
                  </label>
                  <input
                    id="driving-license-number"
                    type="text"
                    required
                    maxLength={40}
                    placeholder="DL-0420110149646"
                    value={formData.drivingLicenseNumber}
                    onChange={(e) => setFormData({ ...formData, drivingLicenseNumber: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label htmlFor="rider-street" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    Residential Street Address
                  </label>
                  <input
                    id="rider-street"
                    type="text"
                    required
                    maxLength={160}
                    placeholder="House 14, Sector 18"
                    value={formData.addressStreet}
                    onChange={(e) => setFormData({ ...formData, addressStreet: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  />
                </div>
                <div>
                  <label htmlFor="rider-city" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                    City
                  </label>
                  <input
                    id="rider-city"
                    type="text"
                    required
                    maxLength={80}
                    placeholder="New Delhi"
                    value={formData.addressCity}
                    onChange={(e) => setFormData({ ...formData, addressCity: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rider-emergency-contact" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
                  Emergency Contact Number
                </label>
                <input
                  id="rider-emergency-contact"
                  type="tel"
                  required
                  maxLength={32}
                  placeholder="+91 98111 00000"
                  value={formData.emergencyContact}
                  onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                  style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
                />
              </div>

              {renderDocInput("profilePhoto", "rider-profile-photo", "Profile Photo", false, ".jpg,.jpeg,.png,.webp")}
              {renderDocInput("drivingLicense", "rider-license-doc", "Driving License Document (PDF or Image)")}
              {renderDocInput("identityDocument", "rider-identity-doc", "Aadhaar / Identity Verification Document (PDF or Image)")}
            </>
          )}

          <div>
            <label htmlFor="register-email" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
              Email Address
            </label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
            />
          </div>

          <div>
            <label htmlFor="register-password" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
              Password
            </label>
            <input
              id="register-password"
              type="password"
              required
              maxLength={72}
              placeholder="At least 8 characters (max 72 bytes)"
              autoComplete="new-password"
              minLength={8}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
            />
          </div>

          <div>
            <label htmlFor="register-phone" style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "4px" }}>
              Phone Number
            </label>
            <input
              id="register-phone"
              type="tel"
              required={formData.role !== "customer"}
              maxLength={32}
              autoComplete="tel"
              placeholder="+91 98765 00000"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--gray-300)" }}
            />
          </div>

          <button
            type="submit"
            disabled={loading || Boolean(uploadingKey)}
            className="btn btn-primary btn-lg"
            style={{ width: "100%", marginTop: "12px", borderRadius: "10px" }}
          >
            {loading ? "Submitting..." : uploadingKey ? "Uploading document..." : "Create Account"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "24px", fontSize: "0.85rem", color: "var(--gray-500)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
