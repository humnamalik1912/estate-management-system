import mongoose from "mongoose";

const movingTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 160 },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const movingPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    movingDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    origin: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    destination: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    estimatedExpenses: {
      packing: { type: Number, min: 0, max: 2000000000, default: 0 },
      transport: { type: Number, min: 0, max: 2000000000, default: 0 },
      utilities: { type: Number, min: 0, max: 2000000000, default: 0 },
      other: { type: Number, min: 0, max: 2000000000, default: 0 },
    },
    checklist: { type: [movingTaskSchema], default: [] },
    notes: { type: String, trim: true, maxlength: 2000, default: "" },
  },
  { timestamps: true },
);

movingPlanSchema.index({ userId: 1, movingDate: 1 });

export default mongoose.model("MovingPlan", movingPlanSchema);
