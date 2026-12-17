import { rateLimit } from "express-rate-limit";
import { isAuth } from "../middlewares/auth.js";
import express from "express";
import validate from "../middlewares/validation.js";
import { generateContentSchema } from "../validators/ai.js";
import { createContentByAI } from "../controllers/ai.js";

const router = express.Router();

router.post(
  "/generate-content",
  isAuth,
  rateLimit({ windowMs: 60_000, limit: 20 }),
  validate(generateContentSchema),
  createContentByAI,
);

export default router;
