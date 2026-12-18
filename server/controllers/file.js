import Post from "../models/Post.js";
import streamUpload from "../utils/streamUpload.js";
import File from "../models/File.js";
import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";
import { referenceError } from "../utils/references.js";

const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Vui lòng chọn ảnh để tải lên." });
    }

    const result = await streamUpload(req.file.buffer, {
      folder: "blog_images",
    });

    if (!result) {
      return res
        .status(504)
        .json({ code: 504, status: false, message: "Không thể tải ảnh lên. Vui lòng thử lại." });
    }

    const imageUrl = result.secure_url;
    const publicId = result.public_id;

    const newFile = new File({
      url: imageUrl,
      imageId: publicId,
      createdBy: req.user.id,
    });
    try {
      await newFile.save();
    } catch (error) {
      try {
        await cloudinary.uploader.destroy(publicId);
      } catch (cleanupError) {
        console.error(JSON.stringify({ event: "upload_cleanup_failed", type: cleanupError.name }));
      }
      throw error;
    }

    res.status(200).json({
      message: "Đã tải ảnh lên.",
      fileId: newFile._id,
    });
  } catch (error) {
    next(error);
  }
};

const deleteFile = async (req, res, next) => {
  try {
    const { fileId } = req.validated.body;
    const file = await File.db.transaction(async (session) => {
      const current = await File.findById(fileId).select("+deletionPending").session(session);
      if (!current) throw referenceError(404, "Không tìm thấy ảnh.");
      if (!current.createdBy.equals(req.user.id) && req.user.role !== 1) {
        throw referenceError(403, "Bạn không có quyền xóa ảnh này.");
      }
      if (current.deletionPending) return current;
      await File.updateOne({ _id: fileId }, { $set: { deletionPending: true } }, { session });
      if (await Post.exists({ file: fileId }).session(session)) {
        throw referenceError(409, "Ảnh vẫn đang được bài viết sử dụng.");
      }
      return current;
    });

    // Keep the marker if Cloudinary fails so a retry can finish without allowing new links.
    const result = await cloudinary.uploader.destroy(file.imageId);
    if (!["ok", "not found"].includes(result.result)) {
      return res.status(502).json({ message: "Không thể xóa ảnh trên Cloudinary." });
    }
    await File.db.transaction(async (session) => {
      await User.updateMany({ profilePic: fileId }, { $unset: { profilePic: 1 } }, { session });
      await File.deleteOne({ _id: fileId, deletionPending: true }, { session });
    });

    res.status(200).json({
      message: "Đã xóa ảnh.",
    });
  } catch (error) {
    next(error);
  }
};

export { uploadFile, deleteFile };
