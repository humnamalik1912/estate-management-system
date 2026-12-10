import mongoose from "mongoose";

const verificationSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, required: true },
    mimeType: { type: String, enum: ["application/pdf", "image/jpeg", "image/png"], required: true },
    status: { type: String, enum: ["pending", "verified", "rejected"], default: "pending", index: true },
    remarks: { type: String, maxlength: 1000, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

export default mongoose.model("PropertyVerification", verificationSchema);
