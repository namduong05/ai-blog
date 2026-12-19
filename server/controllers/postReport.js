import { randomUUID } from "node:crypto";
import Post from "../models/Post.js";
import PostReport from "../models/PostReport.js";
import User from "../models/User.js";
import CoinEntry from "../models/CoinEntry.js";
import Notification from "../models/Notification.js";
import ModerationCase from "../models/ModerationCase.js";
import { reserveDailySlot } from "../utils/dailyQuota.js";

export async function submitPostReport(req, res) {
  if (req.user.role === 1) {
    return res.status(403).json({ message: "Quản trị viên có thể kiểm duyệt trực tiếp trên trang bài viết." });
  }
  const { id } = req.validated.params;
  const { reason, details } = req.validated.body;
  const reporter = req.user.id;
  const reportId = `${id.toLowerCase()}:${reporter}`;

  const outcome = await PostReport.db.transaction(async (session) => {
    const post = await Post.findOne({ _id: id, moderationHidden: { $ne: true } }).session(session);
    if (!post) return [404, "Không tìm thấy bài viết."];
    if (String(post.updatedBy) === reporter) return [403, "Bạn không thể báo cáo bài viết của mình."];
    if (!await User.exists({ _id: reporter, isVerified: true }).session(session)) {
      return [403, "Vui lòng xác minh tài khoản trước khi báo cáo."];
    }
    if (await PostReport.exists({ _id: reportId }).session(session)) {
      return [409, "Bạn đã báo cáo bài viết này."];
    }

    const day = await reserveDailySlot(reporter, "reportQuota", 3, { verifiedOnly: true, session });
    if (!day) return [429, "Bạn đã dùng hết 3 lượt báo cáo hôm nay."];

    post.$inc("reportRevision", 1);
    await post.save({ session, timestamps: false });
    await new PostReport({ _id: reportId, post: post._id, reporter, reason, details }).save({ session });
    return [201, "Đã gửi báo cáo để quản trị viên xem xét."];
  });

  return res.status(outcome[0]).json({ message: outcome[1] });
}

export async function getPostReportQueue(req, res) {
  const { page, size } = req.validated.query;
  const filter = req.validated.query.status ? { status: req.validated.query.status } : {};
  const groups = await PostReport.aggregate([
    { $match: filter },
    { $sort: { createdAt: 1, _id: 1 } },
    { $group: { _id: "$post", post: { $first: "$post" }, createdAt: { $first: "$createdAt" },
      reportCount: { $sum: 1 }, reports: { $push: "$$ROOT" } } },
    { $sort: { reportCount: -1, createdAt: 1, _id: 1 } },
    { $skip: (page - 1) * size },
    { $limit: size + 1 },
  ]);
  await PostReport.populate(groups, {
    path: "post", select: "title updatedBy moderationHidden moderationReason moderationCase", populate: { path: "updatedBy", select: "name" },
  });
  await PostReport.populate(groups.flatMap((group) => group.reports), [
    { path: "reporter", select: "name +abusiveReportCount" },
    { path: "reviewedBy", select: "name" },
  ]);

  res.set("Cache-Control", "no-store");
  return res.json({ groups: groups.slice(0, size), hasNext: groups.length > size });
}

export async function recordCoins({ id, user, post, reason, amount, abusive }, session) {
  const update = await User.updateOne({ _id: user }, {
    $inc: { coinBalance: amount, ...(abusive ? { abusiveReportCount: 1 } : {}) },
  }, { session });
  if (!update.matchedCount) return;
  await new CoinEntry({ _id: id, user, post, reason, amount }).save({ session });
}

export function setVisibility(post, hidden, admin, reason) {
  post.moderationHidden = hidden;
  post.moderatedBy = admin;
  post.moderationReason = reason;
  post.moderatedAt = new Date();
}

export async function notifyModeration(id, recipient, title, message, post, session) {
  if (!recipient) return;
  await new Notification({ _id: id, recipient, type: "moderation", title, message, post }).save({ session });
}

export async function restorePostReward(post, session) {
  const revoked = await CoinEntry.findById(`post_reward_revoked:${post.id}`).session(session);
  const restoreId = `post_reward_restored:${post.id}`;
  if (revoked && !await CoinEntry.exists({ _id: restoreId }).session(session)) {
    await recordCoins({
      id: restoreId, user: revoked.user, post: post.id, reason: "post_reward_restored", amount: -revoked.amount,
    }, session);
  }
}

export async function reviewPostReport(req, res) {
  const { reportId } = req.validated.params;
  const { decision, explanation, abusiveIds = [] } = req.validated.body;
  const admin = req.user.id;
  const outcome = await PostReport.db.transaction(async (session) => {
    const report = await PostReport.findById(reportId).session(session);
    if (!report) return [404, "Không tìm thấy báo cáo."];
    if (report.status !== "pending") return [409, "Báo cáo đã được xử lý."];
    const pending = await PostReport.find({ post: report.post, status: "pending" })
      .sort({ createdAt: 1, _id: 1 }).session(session);
    if (pending.some((item) => String(item.reporter) === admin)) return [403, "Bạn không thể tự duyệt báo cáo của mình."];
    const abusive = new Set(decision === "abusive" ? [report.id] : abusiveIds);
    if ([...abusive].some((id) => !pending.some((item) => item.id === id))) {
      return [409, "Danh sách báo cáo đã thay đổi. Hãy tải lại."];
    }
    const accepted = pending.find((item) => !abusive.has(item.id));
    if (decision === "accepted" && !accepted) return [400, "Cần ít nhất một báo cáo hợp lệ để xác nhận vi phạm."];

    const post = await Post.findById(report.post).select("+confirmedReport").session(session);
    if (String(post?.updatedBy) === admin) return [403, "Bạn không thể kiểm duyệt bài của mình."];
    if (post?.moderationCase) return [409, "Bài đã được xử lý. Hãy chờ kháng nghị của tác giả."];
    if (post) {
      post.$inc("reportRevision", 1);
      await post.save({ session, timestamps: false });
    }
    if (decision === "accepted") {
      if (!post) return [409, "Bài viết đã bị xóa."];
      if (!post.confirmedReport) {
        post.reportPriority = false;
        post.confirmedReport = accepted.id;
        setVisibility(post, true, admin, explanation);
        const incident = await new ModerationCase({
          post: post._id, author: post.updatedBy, title: post.title, action: "hide",
          reason: explanation, openedBy: admin, contentSnapshot: post.desc,
          appealDeadline: new Date(Date.now() + 14 * 86400000),
        }).save({ session });
        post.moderationCase = incident._id;
        await post.save({ session });
        await notifyModeration(`violation:${report.id}`, post.updatedBy,
          "Bài viết bị ẩn do vi phạm", `${explanation} Bạn có 14 ngày để kháng nghị.`, post._id, session);
      }
    }

    const reviewedAt = new Date();
    for (const item of pending) {
      const isAbusive = abusive.has(item.id);
      if (isAbusive) await recordCoins({
        id: `report_abuse:${item.id}`, user: item.reporter, post: item.post,
        reason: "report_abuse", amount: -25, abusive: true,
      }, session);
      item.status = isAbusive ? "abusive" : decision === "accepted" ? "accepted" : "dismissed";
      item.reviewReason = explanation;
      item.reviewedBy = admin;
      item.reviewedAt = reviewedAt;
      await item.save({ session });
    }
    if (post?.reportPriority && decision !== "accepted") {
      post.$inc("reportRevision", 1);
      if (!await PostReport.exists({ post: post._id, status: "pending" }).session(session)) {
        post.reportPriority = false;
        setVisibility(post, false, admin, explanation);
      }
      await post.save({ session });
    }
    if (decision !== "accepted") {
      await notifyModeration(`owner_review:${report.id}`, post?.updatedBy,
        "Đã xem xét bài viết của bạn", "Quản trị viên không xác nhận vi phạm trong báo cáo này.", post?._id, session);
    }
    return [200, "Đã xử lý báo cáo."];
  });
  return res.status(outcome[0]).json({ message: outcome[1] });
}

export async function moderatePostVisibility(req, res) {
  const { id } = req.validated.params;
  const { hidden, explanation } = req.validated.body;
  const admin = req.user.id;
  const outcome = await Post.db.transaction(async (session) => {
    const post = await Post.findById(id).session(session);
    if (!post) return [404, "Không tìm thấy bài viết."];
    if (String(post.updatedBy) === admin) return [403, "Bạn không thể kiểm duyệt bài của mình."];
    if (post.moderationCase) return [409, "Hãy xử lý hồ sơ kiểm duyệt trên trang bài viết."];
    if (Boolean(post.moderationHidden) === hidden) return [200, "Bài viết đã ở trạng thái yêu cầu."];
    if (!hidden) return [409, "Chỉ khôi phục bài sau khi tác giả gửi kháng nghị."];
    setVisibility(post, true, admin, explanation);
    await post.save({ session });
    await notifyModeration(`visibility:${randomUUID()}`, post.updatedBy,
      "Bài viết bị ẩn tạm", explanation, post._id, session);
    return [200, "Đã ẩn bài viết."];
  });
  return res.status(outcome[0]).json({ message: outcome[1] });
}
