import Post from "../models/Post.js";
import User from "../models/User.js";
import generateContentAI from "../servives/ai.js";
import { cleanPostHtml } from "../utils/cleanPostHtml.js";
import { reserveDailySlot } from "../utils/dailyQuota.js";

export async function createContentByAI(req, res) {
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

  if (!await reserveDailySlot(userId, "aiQuota", 4)) {
    return res.status(429).json({ message: "Bạn đã dùng hết 4 lượt AI hôm nay." });
  }

  const content = await generateContentAI(req.validated.body.topic);
  const html = cleanPostHtml(content.trim().replace(/^```(?:html)?\s*|\s*```$/gi, ""));
  if (!html.trim()) return res.status(502).json({ message: "AI không trả về nội dung phù hợp." });
  return res.json({ status: true, data: { html } });
}
