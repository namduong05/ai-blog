import User from "../models/User.js";
import generateContentAI from "../servives/ai.js";
import { cleanPostHtml } from "../utils/cleanPostHtml.js";
import { aiCoinCost, reserveAiCoins, settleAiCoins } from "../utils/aiCoins.js";

export async function getAiAccess(req, res) {
  const user = await User.findById(req.user.id).select("isVerified coinBalance").lean();
  if (!user) return res.status(401).json({ message: "Phiên đã hết hiệu lực." });
  const verified = user.isVerified === true;
  const balance = user.coinBalance ?? 0;
  return res.json({
    status: true,
    data: { verified, balance, cost: aiCoinCost, eligible: verified && balance >= aiCoinCost },
  });
}

export function aiContentHandler(generateContent = generateContentAI) {
  return async function createContentByAI(req, res) {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      return res.status(503).json({ message: "Tính năng AI chưa được cấu hình." });
    }
    const userId = req.user.id;
    const reservation = await reserveAiCoins(userId);
    if (reservation.status) return res.status(reservation.status).json({ message: reservation.message });

    let html;
    try {
      const content = await generateContent(req.validated.body.topic);
      html = cleanPostHtml(content.trim());
      if (!html.replace(/<[^>]*>|&nbsp;/gi, "").trim()) throw new Error("Empty AI content");
    } catch (error) {
      await settleAiCoins(userId, reservation, true);
      const status = [429, 503].includes(error?.status) ? 503 : 502;
      return res.status(status).json({ message: "AI chưa tạo được nội dung. Đã hoàn 250 coin." });
    }
    if (!await settleAiCoins(userId, reservation, false)) {
      return res.status(503).json({ message: "Lượt AI đã hết hạn. Đã hoàn 250 coin." });
    }
    return res.json({ status: true, data: { html } });
  };
}

export const createContentByAI = aiContentHandler();
