import mongoose from "mongoose";

const availabilitySchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    slots: [{ type: String, enum: ["Morning", "Afternoon", "Evening"] }],
  },
  { timestamps: true },
);

availabilitySchema.index({ propertyId: 1, date: 1 }, { unique: true });

export default mongoose.model("PropertyAvailability", availabilitySchema);
