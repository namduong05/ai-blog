import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  readAt: { type: Date, required: true },
});

export default mongoose.model("NotificationRead", schema);
