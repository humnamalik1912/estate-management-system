import mongoose from "mongoose";

const propertySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    location: { type: String, trim: true, maxlength: 240, default: "" },
    type: { type: String, enum: ["House", "Villa", "Apartment", "Commercial"], default: "House" },
    amount: { type: Number, min: 0, default: 0 },
    bedrooms: { type: Number, min: 0, default: 0 },
    bathrooms: { type: Number, min: 0, default: 0 },
    area: { type: Number, min: 0, default: 0 },
    description: { type: String, maxlength: 1200, default: "" },
    transactionType: { type: String, enum: ["Buy", "Rent"], default: "Buy" },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    tenantIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
    },
    status: {
      type: String,
      enum: ["available", "occupied", "maintenance"],
      default: "available",
    },
    monthlyRent: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Property", propertySchema);
