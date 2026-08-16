import express from "express";
import validate from "../middlewares/validation.js";
import { generateContentSchema } from "../validators/ai.js";
import { createContentByAI } from "../controllers/ai.js";

const router = express.Router();

router.post(
  "/generate-content",
  validate(generateContentSchema),
  createContentByAI,
);

export default router;
