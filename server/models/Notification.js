import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  _id: String,
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  type: { type: String, enum: ["follow", "following_post", "moderation"], required: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: String,
  message: String,
  post: mongoose.Schema.Types.ObjectId,
  readAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });

notificationSchema.index({ recipient: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ recipient: 1, readAt: 1 });

export default mongoose.model("Notification", notificationSchema);
