import { z } from "zod";
import validate from "../middlewares/validation.js";
import { objectIdSchema } from "../utils/checkId.js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import * as fileControllers from "../controllers/file.js";
import { isAuth } from "../middlewares/auth.js";
import uploadImage from "../middlewares/upload.js";

const router = express.Router();
const uploadLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => String(req.user.id),
  message: { message: "Bạn đã tải quá nhiều ảnh. Vui lòng thử lại sau." },
});

router.post(
  "/upload",
  isAuth,
  uploadLimit,
  uploadImage,
  fileControllers.uploadFile,
);

router.delete("/delete", isAuth, validate(z.object({ body: z.object({ fileId: objectIdSchema }) })), fileControllers.deleteFile);

export default router;
