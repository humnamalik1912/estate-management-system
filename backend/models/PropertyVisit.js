import mongoose from "mongoose";

const visitHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["requested", "approved", "rejected", "rescheduled", "cancelled"], required: true },
    note: { type: String, maxlength: 500, default: "" },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const visitSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    requesterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    visitDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    timeSlot: { type: String, enum: ["Morning", "Afternoon", "Evening"], required: true },
    slotKey: { type: String, unique: true, sparse: true },
    contactName: { type: String, required: true, trim: true, maxlength: 100 },
    contactPhone: { type: String, required: true, trim: true, minlength: 7, maxlength: 24 },
    status: {
      type: String,
      enum: ["requested", "approved", "rejected", "rescheduled", "cancelled"],
      default: "requested",
      index: true,
    },
    remarks: { type: String, maxlength: 500, default: "" },
    history: { type: [visitHistorySchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model("PropertyVisit", visitSchema);
