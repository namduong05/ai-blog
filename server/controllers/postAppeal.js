import Post from "../models/Post.js";
import PostLike from "../models/PostLike.js";
import CoinEntry from "../models/CoinEntry.js";
import ModerationCase from "../models/ModerationCase.js";
import PostReport from "../models/PostReport.js";
import { recordConfirmedViolation } from "../utils/communityModeration.js";
import { referenceError } from "../utils/references.js";
import { notifyModeration, recordCoins, restorePostReward, setVisibility } from "./postReport.js";

const penalty = 5;
const appealWindow = 14 * 24 * 60 * 60 * 1000;
const deadlineFrom = (date) => new Date(Number(date) + appealWindow);

async function findPost(id, session) {
  const post = await Post.findById(id).session(session);
  if (!post) throw referenceError(404, "Không tìm thấy bài viết.");
  return post;
}

export async function openModerationCase(req, res) {
  const { id } = req.validated.params;
  const { action, explanation } = req.validated.body;
  const admin = req.user.id;
  await Post.db.transaction(async (session) => {
    const post = await findPost(id, session);
    if (!post.updatedBy || String(post.updatedBy) === admin) throw referenceError(403, "Bạn không thể kiểm duyệt bài này.");
    if ((post.moderationHidden && !post.reportPriority) || post.moderationCase) {
      throw referenceError(409, "Bài viết đã được xử lý. Hãy chờ tác giả gửi kháng nghị.");
    }
    const incident = new ModerationCase({
      post: post._id, author: post.updatedBy, title: post.title, action, reason: explanation, openedBy: admin,
      appealDeadline: deadlineFrom(Date.now()), contentSnapshot: post.desc,
    });
    await incident.save({ session });
    post.moderationCase = incident._id;
    post.reportPriority = false;
    setVisibility(post, true, admin, explanation);
    await post.save({ session });
    await notifyModeration(`case_open:${incident.id}`, post.updatedBy,
      action === "remove" ? "Bài viết chờ xóa" : "Bài viết bị ẩn",
      `${post.title} — ${explanation}. Bạn có 14 ngày để gửi kháng nghị.`, post._id, session);
  });
  return res.status(201).json({ message: "Đã ẩn bài và gửi thông báo cho tác giả." });
}

export async function submitPostAppeal(req, res) {
  const { id } = req.validated.params;
  await Post.db.transaction(async (session) => {
    const post = await findPost(id, session);
    if (String(post.updatedBy) !== req.user.id) throw referenceError(403, "Chỉ tác giả được gửi kháng nghị.");
    if (!post.moderationHidden) throw referenceError(409, "Bài viết hiện không bị ẩn.");
    if (post.reportPriority) throw referenceError(409, "Bài đang chờ kiểm tra báo cáo và chưa có quyết định để kháng nghị.");
    const incident = post.moderationCase
      ? await ModerationCase.findById(post.moderationCase).session(session)
      : new ModerationCase({
        post: post._id, author: post.updatedBy, title: post.title, action: "hide",
        reason: post.moderationReason, openedBy: post.moderatedBy, contentSnapshot: post.desc,
        appealDeadline: deadlineFrom(post.moderatedAt ?? Date.now()),
      });
    if (!incident || incident.status !== "open") throw referenceError(409, "Bạn đã gửi kháng nghị cho quyết định này.");
    incident.appealDeadline ??= deadlineFrom(incident.createdAt ?? Date.now());
    if (incident.appealDeadline <= new Date()) throw referenceError(409, "Đã hết hạn kháng nghị 14 ngày.");
    incident.status = "appealed";
    incident.appeal = req.validated.body.explanation;
    incident.appealedAt = new Date();
    await incident.save({ session });
    if (!post.moderationCase) {
      post.moderationCase = incident._id;
      await post.save({ session });
    }
  });
  return res.status(201).json({ message: "Đã gửi kháng nghị cho quản trị viên." });
}

export async function getPostAppeals(req, res) {
  const { page, size } = req.validated.query;
  const items = await ModerationCase.find({ $or: [
    { status: "appealed" },
    { status: "open", appealDeadline: { $lte: new Date() } },
    { status: "open", action: "remove", appealDeadline: null, createdAt: { $lte: new Date(Date.now() - appealWindow) } },
  ] }).select("post title author openedBy action reason appeal appealedAt appealDeadline status createdAt")
    .sort({ appealedAt: 1, _id: 1 }).skip((page - 1) * size).limit(size + 1)
    .populate("author openedBy", "name").lean();
  res.set("Cache-Control", "no-store");
  return res.json({ items: items.slice(0, size), hasNext: items.length > size });
}

export async function decidePostAppeal(req, res) {
  const { id } = req.validated.params;
  const { decision, explanation } = req.validated.body;
  const admin = req.user.id;
  const restored = decision === "restore";
  const removed = await Post.db.transaction(async (session) => {
    const post = await Post.findById(id).select("+confirmedReport").session(session);
    if (!post) throw referenceError(404, "Không tìm thấy bài viết.");
    if (String(post.updatedBy) === admin) throw referenceError(403, "Bạn không thể tự duyệt bài của mình.");
    const incident = post.moderationCase && await ModerationCase.findById(post.moderationCase).session(session);
    const expiredRemoval = incident?.status === "open" && (incident.appealDeadline || incident.action === "remove")
      && (incident.appealDeadline ?? deadlineFrom(incident.createdAt)) <= new Date();
    if (!incident || (incident.status !== "appealed" && !expiredRemoval)) {
      throw referenceError(409, "Bài viết không có kháng nghị đang chờ xử lý.");
    }
    if (!incident.openedBy || String(incident.openedBy) === admin) {
      throw referenceError(403, "Kháng nghị phải được xét bởi một quản trị viên khác với người xử lý ban đầu.");
    }
    const remove = !restored && incident.action === "remove";
    incident.status = restored ? "restored" : remove ? "removed" : "upheld";
    incident.decidedBy = admin;
    incident.decidedAt = new Date();
    incident.decisionReason = explanation;
    await incident.save({ session });

    const sanction = !restored && post.confirmedReport ? await recordConfirmedViolation(incident.author, session) : "";
    if (restored) {
      setVisibility(post, false, admin, explanation);
      post.moderationCase = undefined;
      post.confirmedReport = undefined;
      await post.save({ session });
      await restorePostReward(post, session);
    } else if (remove) {
      const previous = await CoinEntry.find({
        _id: { $in: [`post_reward_revoked:${post.id}`, `post_reward_restored:${post.id}`] },
      }).select("amount").session(session).lean();
      const alreadyDeducted = -previous.reduce((sum, entry) => sum + entry.amount, 0);
      const deduction = Math.max(0, penalty - alreadyDeducted);
      if (deduction) {
        await recordCoins({
          id: `appeal_penalty:${incident.id}`, user: incident.author, post: post.id,
          reason: "appeal_penalty", amount: -deduction,
        }, session);
      }
      await PostLike.deleteMany({ post: post.id }, { session });
      await post.deleteOne({ session });
    } else if (post.confirmedReport) {
      const report = await PostReport.findById(post.confirmedReport).session(session);
      const rewardId = `report_reward:${post.id}`;
      if (report && !await CoinEntry.exists({ _id: rewardId }).session(session)) {
        await recordCoins({ id: rewardId, user: report.reporter, post: post.id, reason: "report_reward", amount: 25 }, session);
      }
      const original = await CoinEntry.findById(`post_published:${post.id}`).session(session);
      const revokeId = `post_reward_revoked:${post.id}`;
      if (original && !await CoinEntry.exists({ _id: revokeId }).session(session)) {
        await recordCoins({ id: revokeId, user: original.user, post: post.id, reason: "post_reward_revoked", amount: -original.amount }, session);
      }
    }
    await notifyModeration(`case_decided:${incident.id}`, incident.author,
      restored ? "Bài viết đã được khôi phục" : remove ? "Đã xác nhận xóa bài" : "Kháng nghị bị bác, bài tiếp tục bị ẩn",
      `${incident.title} — ${explanation}${remove ? `. Tổng mức trừ: ${penalty} coin.` : ""}${sanction ? " " + sanction : ""}`,
      remove ? undefined : post._id, session);
    return remove;
  });
  return res.json({ removed, message: restored ? "Đã khôi phục bài." : removed ? "Đã xác nhận xóa bài." : "Đã bác kháng nghị và giữ bài ở trạng thái ẩn." });
}
