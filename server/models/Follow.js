import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  follower: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  following: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
}, { timestamps: true });

schema.index({ following: 1, createdAt: -1, _id: 1 });
schema.index({ follower: 1, createdAt: -1, _id: 1 });
export default mongoose.model("Follow", schema);
