import Post from "../models/Post.js";
import User from "../models/User.js";
import generateContentAI from "../servives/ai.js";
import { cleanPostHtml } from "../utils/cleanPostHtml.js";
import { releaseDailySlot, reserveDailySlot } from "../utils/dailyQuota.js";

export function aiContentHandler(generateContent = generateContentAI) {
  return async function createContentByAI(req, res) {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      return res.status(503).json({ message: "Tính năng AI chưa được cấu hình." });
    }
    const userId = req.user.id;
    if (!await User.exists({ _id: userId, aiUnlocked: true })) {
      const total = await Post.countDocuments({ updatedBy: userId });
      if (total < 50) {
        return res.status(403).json({
          message: `Bạn có ${total}/50 bài viết. Đủ 50 bài để mở khóa AI.`,
        });
      }
      await User.updateOne({ _id: userId }, { $set: { aiUnlocked: true } });
    }

    const day = await reserveDailySlot(userId, "aiQuota", 4);
    if (!day) {
      return res.status(429).json({ message: "Bạn đã dùng hết 4 lượt AI hôm nay." });
    }

    let html;
    try {
      const content = await generateContent(req.validated.body.topic);
      html = cleanPostHtml(content.trim());
      if (!html.replace(/<[^>]*>|&nbsp;/gi, "").trim()) throw new Error("Empty AI content");
    } catch (error) {
      await releaseDailySlot(userId, "aiQuota", day);
      const status = [429, 503].includes(error.status) ? 503 : 502;
      return res.status(status).json({ message: "AI chưa tạo được nội dung. Vui lòng thử lại." });
    }
    return res.json({ status: true, data: { html } });
  };
}

export const createContentByAI = aiContentHandler();
