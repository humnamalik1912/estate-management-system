import mongoose from "mongoose";

const lifestylePreferencesSchema = new mongoose.Schema(
  {
    smoking: { type: String, enum: ["any", "no", "sometimes", "yes"], default: "any" },
    pets: { type: String, enum: ["any", "no", "yes"], default: "any" },
    routine: { type: String, enum: ["any", "early", "flexible", "late"], default: "any" },
    cleanliness: { type: String, enum: ["any", "relaxed", "balanced", "tidy"], default: "any" },
    social: { type: String, enum: ["any", "quiet", "balanced", "social"], default: "any" },
  },
  { _id: false },
);

const requestHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ["pending", "accepted", "declined", "withdrawn"], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, trim: true, maxlength: 800, default: "" },
    compatibilityScore: { type: Number, min: 0, max: 100 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const coLivingListingSchema = new mongoose.Schema(
  {
    hostId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    location: { type: String, required: true, trim: true, minlength: 3, maxlength: 240 },
    monthlyRent: { type: Number, required: true, min: 0, max: 2000000000 },
    accommodationType: { type: String, enum: ["Private room", "Shared room", "Studio", "Shared apartment"], required: true },
    availableFrom: { type: Date },
    amenities: { type: [String], default: [] },
    preferences: { type: lifestylePreferencesSchema, default: () => ({}) },
    status: { type: String, enum: ["open", "paused", "filled", "withdrawn"], default: "open", index: true },
  },
  { timestamps: true },
);

const roommateRequestSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: "CoLivingListing", required: true, index: true },
    hostId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    requesterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 800 },
    lifestyle: { type: lifestylePreferencesSchema, required: true },
    compatibilityScore: { type: Number, required: true, min: 0, max: 100 },
    status: { type: String, enum: ["pending", "accepted", "declined", "withdrawn"], default: "pending", index: true },
    activeKey: { type: String, unique: true, sparse: true },
    history: { type: [requestHistorySchema], default: [] },
  },
  { timestamps: true },
);

roommateRequestSchema.index({ requesterId: 1, createdAt: -1 });
roommateRequestSchema.index({ hostId: 1, createdAt: -1 });

export const CoLivingListing = mongoose.model("CoLivingListing", coLivingListingSchema);
export const RoommateRequest = mongoose.model("RoommateRequest", roommateRequestSchema);
