import Category from "../models/Category.js";
import File from "../models/File.js";

export function referenceError(status, message) {
  return Object.assign(new Error(message), { status });
}

export async function touchFile(file, userId, session) {
  const { matchedCount } = await File.updateOne(
    { _id: file, createdBy: userId, deletionPending: { $ne: true } },
    { $inc: { referenceVersion: 1 } },
    { session, timestamps: false },
  );
  if (!matchedCount) throw referenceError(400, "Ảnh không tồn tại hoặc không còn khả dụng.");
}

export async function touchPostReferences(file, category, userId, session) {
  // Real writes make a concurrent deletion conflict and retry with a fresh snapshot.
  if (file) await touchFile(file, userId, session);
  if (category) {
    const { matchedCount } = await Category.updateOne(
      { _id: category },
      { $inc: { referenceVersion: 1 } },
      { session, timestamps: false },
    );
    if (!matchedCount) throw referenceError(400, "Danh mục không tồn tại.");
  }
}
