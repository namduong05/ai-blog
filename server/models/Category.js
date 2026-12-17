import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    referenceVersion: { type: Number, select: false },
    title: {
      type: String,
      required: true,
    },
    desc: {
      type: String,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

categorySchema.index({ updatedAt: -1, _id: -1 });

const Category = mongoose.model("Category", categorySchema);

export default Category;
