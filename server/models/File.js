import mongoose from "mongoose";

const fileSchema = new mongoose.Schema(
  {
    referenceVersion: { type: Number, select: false },
    deletionPending: { type: Boolean, select: false },
    imageId: {
      type: String,
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

const File = mongoose.model("File", fileSchema);

export default File;
