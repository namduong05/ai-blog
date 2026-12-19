import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    desc: {
      type: String,
    },
    file: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "File",
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    moderationHidden: { type: Boolean, default: false },
    reportPriority: { type: Boolean, default: false },
    reportRevision: { type: Number, default: 0, select: false },
    likeCount: { type: Number, default: 0 },
    moderationReason: String,
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    moderatedAt: Date,
    moderationCase: { type: mongoose.Schema.Types.ObjectId, ref: "ModerationCase" },
    confirmedReport: { type: String, select: false },
  },
  {
    timestamps: true,
  },
);

postSchema.index({ updatedAt: -1, _id: -1 });
postSchema.index({ updatedBy: 1, updatedAt: -1, _id: -1 });
postSchema.index({ category: 1, updatedAt: -1, _id: -1 });
postSchema.index({ updatedBy: 1, category: 1, updatedAt: -1, _id: -1 });
postSchema.index({ file: 1 });
postSchema.index({ likeCount: -1, createdAt: -1, _id: -1 });

const Post = mongoose.model("Post", postSchema);

export default Post;
