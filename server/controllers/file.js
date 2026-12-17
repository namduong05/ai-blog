import Post from "../models/Post.js";
import streamUpload from "../utils/streamUpload.js";
import File from "../models/File.js";
import cloudinary from "../config/cloudinary.js";
import User from "../models/User.js";

const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "No files uploaded" });
    }

    const result = await streamUpload(req.file.buffer, {
      folder: "blog_images",
    });

    if (!result) {
      return res
        .status(504)
        .json({ code: 504, status: false, message: "Failed to upload file" });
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
      message: "Upload success",
      fileId: newFile._id,
    });
  } catch (error) {
    next(error);
  }
};

const deleteFile = async (req, res, next) => {
  try {
    const { fileId } = req.validated.body;
    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ message: "Không tìm thấy ảnh." });
    if (!file.createdBy.equals(req.user.id) && req.user.role !== 1) {
      return res.status(403).json({ message: "Bạn không có quyền xóa ảnh này." });
    }
    if (await Post.exists({ file: fileId })) {
      return res.status(409).json({ message: "Ảnh vẫn đang được bài viết sử dụng." });
    }
    const result = await cloudinary.uploader.destroy(file.imageId);
    if (!["ok", "not found"].includes(result.result)) {
      return res.status(502).json({ message: "Không thể xóa ảnh trên Cloudinary." });
    }
    await User.updateMany({ profilePic: fileId }, { $unset: { profilePic: 1 } });
    await file.deleteOne();

    res.status(200).json({
      message: "File deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

export { uploadFile, deleteFile };
