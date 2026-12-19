import mongoose from "mongoose";

const schema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "Post" },
  author: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  title: String,
  action: { type: String, enum: ["hide", "remove"], required: true },
  reason: String,
  openedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  status: { type: String, enum: ["open", "appealed", "restored", "upheld", "removed"], default: "open" },
  appealDeadline: Date,
  contentSnapshot: String,
  appeal: String,
  appealedAt: Date,
  decisionReason: String,
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  decidedAt: Date,
}, { timestamps: true });

schema.index({ status: 1, appealedAt: 1, _id: 1 });
export default mongoose.model("ModerationCase", schema);
