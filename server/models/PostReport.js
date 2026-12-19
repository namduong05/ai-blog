import mongoose from "mongoose";

const postReportSchema = new mongoose.Schema({
  _id: String,
  post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reason: { type: String, required: true },
  details: String,
    priority: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ["pending", "accepted", "dismissed", "abusive"],
    default: "pending",
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date,
  reviewReason: String,
}, { timestamps: true });

postReportSchema.index({ status: 1, createdAt: 1, _id: 1 });

export default mongoose.model("PostReport", postReportSchema);
