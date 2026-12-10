import mongoose from "mongoose";

const exchangeListingSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true, unique: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    desiredDescription: { type: String, required: true, trim: true, minlength: 10, maxlength: 800 },
    desiredLocation: { type: String, trim: true, maxlength: 240, default: "" },
    desiredType: { type: String, enum: ["Any", "House", "Villa", "Apartment", "Commercial"], default: "Any" },
    status: { type: String, enum: ["open", "paused", "completed", "withdrawn"], default: "open", index: true },
    acceptedProposalId: { type: mongoose.Schema.Types.ObjectId, ref: "ExchangeProposal" },
  },
  { timestamps: true },
);

const proposalHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["pending", "countered", "accepted", "rejected", "withdrawn"], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, trim: true, maxlength: 800, default: "" },
    offeredPropertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property" },
    offeredPropertyDescription: { type: String, trim: true, maxlength: 500, default: "" },
    cashAdjustment: { type: Number, min: 0, max: 2000000000, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const exchangeProposalSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: "PropertyExchange", required: true, index: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    proposerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    offeredPropertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property" },
    offeredPropertyDescription: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
    cashAdjustment: { type: Number, min: 0, max: 2000000000, default: 0 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 800 },
    status: {
      type: String,
      enum: ["pending", "countered", "accepted", "rejected", "withdrawn"],
      default: "pending",
      index: true,
    },
    activeKey: { type: String, unique: true, sparse: true },
    history: { type: [proposalHistorySchema], default: [] },
  },
  { timestamps: true },
);

exchangeProposalSchema.index({ proposerId: 1, createdAt: -1 });
exchangeProposalSchema.index({ ownerId: 1, createdAt: -1 });

export const PropertyExchange = mongoose.model("PropertyExchange", exchangeListingSchema);
export const ExchangeProposal = mongoose.model("ExchangeProposal", exchangeProposalSchema);
