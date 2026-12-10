import mongoose from "mongoose";

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["pending", "in_progress", "resolved"], required: true },
    note: { type: String, maxlength: 1000, default: "" },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const maintenanceSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: {
      type: String,
      enum: ["Water Leakage", "Electricity", "Plumbing", "General Maintenance"],
      required: true,
    },
    description: { type: String, required: true, minlength: 10, maxlength: 2000 },
    imageIds: [{ type: mongoose.Schema.Types.ObjectId }],
    imageTypes: [{ type: String, enum: ["image/jpeg", "image/png"] }],
    status: { type: String, enum: ["pending", "in_progress", "resolved"], default: "pending", index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolutionNotes: { type: String, maxlength: 1000, default: "" },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model("MaintenanceRequest", maintenanceSchema);
