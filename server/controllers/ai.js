import Post from "../models/Post.js";
import User from "../models/User.js";
import generateContentAI from "../servives/ai.js";
import { cleanPostHtml } from "../utils/cleanPostHtml.js";
import { releaseDailySlot, reserveDailySlot } from "../utils/dailyQuota.js";

const minimumPosts = 50;
const verifyMessage = "Bạn cần xác minh email trước khi viết bài bằng AI.";

async function readAiAccess(userId) {
  const user = await User.findById(userId).select("isVerified aiUnlocked").lean();
  if (!user) return null;
  const hasEnoughPosts = Boolean(user.aiUnlocked) ||
    await Post.countDocuments({ updatedBy: userId }) >= minimumPosts;
  return { verified: user.isVerified === true, hasEnoughPosts, unlocked: Boolean(user.aiUnlocked) };
}

export async function getAiAccess(req, res) {
  const access = await readAiAccess(req.user.id);
  if (!access) return res.status(401).json({ message: "Phiên đã hết hiệu lực." });
  const { verified, hasEnoughPosts } = access;
  return res.json({ status: true, data: { verified, hasEnoughPosts, eligible: verified && hasEnoughPosts } });
}

export function aiContentHandler(generateContent = generateContentAI) {
  return async function createContentByAI(req, res) {
    const userId = req.user.id;
    const access = await readAiAccess(userId);
    if (!access) return res.status(401).json({ message: "Phiên đã hết hiệu lực." });
    if (!access.verified) return res.status(403).json({ message: verifyMessage });
    if (!access.hasEnoughPosts) {
      return res.status(403).json({ message: "Cố gắng đạt đủ 50 bài để được tạo bài bằng AI" });
    }
    if (!process.env.GEMINI_API_KEY?.trim()) {
      return res.status(503).json({ message: "Tính năng AI chưa được cấu hình." });
    }
    if (!access.unlocked) {
      const unlock = await User.updateOne({ _id: userId, isVerified: true }, { $set: { aiUnlocked: true } });
      if (!unlock.matchedCount) return res.status(403).json({ message: verifyMessage });
    }

    const day = await reserveDailySlot(userId, "aiQuota", 4, { verifiedOnly: true });
    if (!day) {
      if (!await User.exists({ _id: userId, isVerified: true })) {
        return res.status(403).json({ message: verifyMessage });
      }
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
