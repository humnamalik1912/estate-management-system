import mongoose from "mongoose";

const auctionBidSchema = new mongoose.Schema(
  {
    bidderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 1, max: 2000000000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const propertyAuctionSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true, index: true },
    activeKey: { type: String, unique: true, sparse: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    startingPrice: { type: Number, required: true, min: 1, max: 2000000000 },
    minimumIncrement: { type: Number, required: true, min: 1, max: 2000000000 },
    currentHighestBid: { type: Number, default: 0, min: 0, max: 2000000000 },
    highestBidderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    startsAt: { type: Date, required: true },
    closesAt: { type: Date, required: true },
    status: { type: String, enum: ["scheduled", "live", "closed", "cancelled"], default: "live", index: true },
    bidHistory: { type: [auctionBidSchema], default: [] },
  },
  { timestamps: true },
);

propertyAuctionSchema.index({ status: 1, closesAt: 1 });
propertyAuctionSchema.index({ ownerId: 1, createdAt: -1 });

export default mongoose.model("PropertyAuction", propertyAuctionSchema);
