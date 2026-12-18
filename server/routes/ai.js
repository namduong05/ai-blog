import { rateLimit } from "express-rate-limit";
import { isAuth } from "../middlewares/auth.js";
import express from "express";
import validate from "../middlewares/validation.js";
import { generateContentSchema } from "../validators/ai.js";
import { createContentByAI, getAiAccess } from "../controllers/ai.js";

const router = express.Router();

router.get("/eligibility", isAuth, getAiAccess);

router.post(
  "/generate-content",
  isAuth,
  rateLimit({
    windowMs: 60_000,
    limit: 20,
    message: { message: "Bạn đã gửi quá nhiều yêu cầu tạo nội dung. Vui lòng thử lại sau." },
  }),
  validate(generateContentSchema),
  createContentByAI,
);

export default router;
