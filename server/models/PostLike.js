import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  post: { type: mongoose.Schema.Types.ObjectId, required: true },
});
schema.index({ post: 1 });
export default mongoose.model("PostLike", schema);
