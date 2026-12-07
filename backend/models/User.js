import mongoose from "mongoose";

const documentMetaSchema = new mongoose.Schema(
  {
    documentId: String,
    fileName: String,
    mimeType: String,
    size: Number,
    uploadedAt: Date
  },
  { _id: false }
);

const approvalHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    status: { type: String, required: true },
    reason: { type: String, default: null },
    adminId: { type: String, default: null },
    adminName: { type: String, default: null },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["customer", "restaurant", "rider", "admin"],
      default: "customer"
    },
    phone: { type: String },
    isDemo: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "approved"
    },
    rejectionReason: { type: String, default: null },
    address: {
      street: String,
      city: String,
      lat: Number,
      lng: Number
    },
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant" },
    isAvailable: { type: Boolean, default: true },
    currentLocation: {
      lat: Number,
      lng: Number
    },
    drivingLicenseNumber: { type: String },
    emergencyContact: { type: String },
    documents: {
      profilePhoto: documentMetaSchema,
      drivingLicense: documentMetaSchema,
      identityDocument: documentMetaSchema
    },
    approvalHistory: [approvalHistorySchema],
    vehicleDetails: {
      type: { type: String },
      number: String,
      model: String
    },
    earnings: {
      today: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      tripsCompleted: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
