import mongoose from "mongoose";

const coinEntrySchema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required() {
    return this.reason !== "ai_generation" && this.reason !== "ai_refund";
  } },
  amount: { type: Number, required: true },
  reason: { type: String, required: true },
  contentHash: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

coinEntrySchema.index({ user: 1, reason: 1, contentHash: 1 });
coinEntrySchema.index({ user: 1, createdAt: -1, _id: -1 });

export default mongoose.model("CoinEntry", coinEntrySchema);
