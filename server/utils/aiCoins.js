import { randomUUID } from "node:crypto";
import CoinEntry from "../models/CoinEntry.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { releaseDailySlot, reserveDailySlot } from "./dailyQuota.js";

export const aiCoinCost = 250;
const reservationLifetimeMs = 120_000;

export async function reserveAiCoins(userId) {
  const id = randomUUID();
  return User.db.transaction(async (session) => {
    const user = await User.findById(userId)
      .select("isVerified coinBalance +aiReservation").session(session).lean();
    if (!user) return { status: 401, message: "Phiên đã hết hiệu lực." };
    if (!user.isVerified) return { status: 403, message: "Bạn cần xác minh email trước khi viết bài bằng AI." };
    if (user.aiReservation) return { status: 409, message: "Bạn đang có một lượt AI được xử lý." };
    if ((user.coinBalance ?? 0) < aiCoinCost) {
      return { status: 403, message: "Bạn cần 250 coin để tạo nội dung bằng AI." };
    }

    const day = await reserveDailySlot(userId, "aiQuota", 4, { verifiedOnly: true, session });
    if (!day) return { status: 429, message: "Bạn đã dùng hết 4 lượt AI hôm nay." };
    await User.updateOne({ _id: userId }, {
      $inc: { coinBalance: -aiCoinCost },
      $set: { aiReservation: { id, day, expiresAt: new Date(Date.now() + reservationLifetimeMs) } },
    }, { session });
    await new CoinEntry({ _id: `ai_generation:${id}`, user: userId, amount: -aiCoinCost, reason: "ai_generation" }).save({ session });
    return { id, day };
  });
}

export async function settleAiCoins(userId, { id, day }, refund) {
  return User.db.transaction(async (session) => {
    const finish = await User.updateOne({ _id: userId, "aiReservation.id": id }, {
      $unset: { aiReservation: 1 },
      ...(refund ? { $inc: { coinBalance: aiCoinCost } } : {}),
    }, { session });
    if (!finish.matchedCount) return false;
    if (!refund) return true;

    await releaseDailySlot(userId, "aiQuota", day, session);
    await new CoinEntry({ _id: `ai_refund:${id}`, user: userId, amount: aiCoinCost, reason: "ai_refund" }).save({ session });
    await new Notification({ _id: `ai_refund:${id}`, recipient: userId, type: "ai_refund" }).save({ session });
    return true;
  });
}

export async function recoverExpiredAiCoins(now = new Date()) {
  const expired = await User.find({ "aiReservation.expiresAt": { $lte: now } })
    .select("+aiReservation").lean().limit(100);
  for (const user of expired) {
    if (user.aiReservation) await settleAiCoins(user._id, user.aiReservation, true);
  }
}
