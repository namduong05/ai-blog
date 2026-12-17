import multer from "multer";

const storage = multer.memoryStorage();

const maxImageBytes = 5 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);

function imageType(buffer) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (["GIF87a", "GIF89a"].includes(buffer.toString("ascii", 0, 6))) return "image/gif";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

const parseImage = multer({
  storage,
  limits: {
    fileSize: maxImageBytes,
  },
}).single("image");

export default function uploadImage(req, res, next) {
  parseImage(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ message: "Ảnh không được vượt quá 5 MB." });
      }
      return res.status(400).json({ message: "Yêu cầu tải ảnh không hợp lệ." });
    }
    if (error) return next(error);
    if (req.file && (!allowedTypes.has(req.file.mimetype) || imageType(req.file.buffer) !== req.file.mimetype)) {
      return res.status(415).json({ message: "Chỉ hỗ trợ ảnh JPEG, PNG, GIF hoặc WebP đúng định dạng." });
    }
    next();
  });
}
