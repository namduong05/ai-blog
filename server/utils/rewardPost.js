import { createHash } from "node:crypto";
import CoinEntry from "../models/CoinEntry.js";
import User from "../models/User.js";

export async function rewardPublishedPost(post, session) {
  if (process.env.POST_COIN_REWARDS !== "true") return;

  const text = (post.desc ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:#x?[\da-f]+|[a-z]+);/gi, " ")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");

  if (Array.from(text).length < 300) return;

  const user = post.updatedBy;
  const reason = "post_published";
  const contentHash = createHash("sha256").update(text).digest("hex");
  if (await CoinEntry.exists({ user, reason, contentHash }).session(session)) return;

  // Updating the same user serializes simultaneous rewards. On a write
  // conflict the transaction retries the duplicate check with a fresh snapshot.
  const balance = await User.updateOne({ _id: user, isVerified: true }, {
    $inc: { coinBalance: 5 },
  }, { session });
  if (!balance.matchedCount) return;

  const entry = new CoinEntry({
    _id: `${reason}:${post.id}`, user, post: post._id, amount: 5, reason, contentHash,
  });
  await entry.save({ session });
}
