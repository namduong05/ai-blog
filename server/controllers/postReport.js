import { randomUUID } from "node:crypto";
import Post from "../models/Post.js";
import PostReport from "../models/PostReport.js";
import User from "../models/User.js";
import CoinEntry from "../models/CoinEntry.js";
import Notification from "../models/Notification.js";
import { reserveDailySlot } from "../utils/dailyQuota.js";

export async function submitPostReport(req, res) {
  const { id } = req.validated.params;
  const { reason, details } = req.validated.body;
  const reporter = req.user.id;
  const reportId = `${id.toLowerCase()}:${reporter}`;

  const outcome = await PostReport.db.transaction(async (session) => {
    const post = await Post.findOne({ _id: id, moderationHidden: { $ne: true } })
      .select("updatedBy").session(session).lean();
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

    await new PostReport({ _id: reportId, post: post._id, reporter, reason, details }).save({ session });
    return [201, "Đã gửi báo cáo để quản trị viên xem xét."];
  });

  return res.status(outcome[0]).json({ message: outcome[1] });
}

export async function getPostReportQueue(req, res) {
  const { page, size } = req.validated.query;
  const filter = req.validated.query.status ? { status: req.validated.query.status } : {};
  const reports = await PostReport.find(filter)
    .sort({ createdAt: 1, _id: 1 })
    .skip((page - 1) * size)
    .limit(size + 1)
    .populate("post", "title moderationHidden moderationReason")
    .populate("reporter", "name +abusiveReportCount")
    .lean();

  res.set("Cache-Control", "no-store");
  return res.json({ reports: reports.slice(0, size), hasNext: reports.length > size });
}

async function recordCoins({ id, user, post, reason, amount, abusive }, session) {
  const update = await User.updateOne({ _id: user }, {
    $inc: { coinBalance: amount, ...(abusive ? { abusiveReportCount: 1 } : {}) },
  }, { session });
  if (!update.matchedCount) return;
  await new CoinEntry({ _id: id, user, post, reason, amount }).save({ session });
}

function setVisibility(post, hidden, admin, reason) {
  post.moderationHidden = hidden;
  post.moderatedBy = admin;
  post.moderationReason = reason;
  post.moderatedAt = new Date();
}

async function notifyModeration(id, recipient, title, message, post, session) {
  if (!recipient) return;
  await new Notification({ _id: id, recipient, type: "moderation", title, message, post }).save({ session });
}

export async function reviewPostReport(req, res) {
  const { reportId } = req.validated.params;
  const { decision, explanation } = req.validated.body;
  const admin = req.user.id;
  const outcome = await PostReport.db.transaction(async (session) => {
    const report = await PostReport.findById(reportId).session(session);
    if (!report) return [404, "Không tìm thấy báo cáo."];
    if (report.status !== "pending") return [409, "Báo cáo đã được xử lý."];
    if (String(report.reporter) === admin) return [403, "Bạn không thể tự duyệt báo cáo của mình."];

    const post = await Post.findById(report.post).select("+confirmedReport").session(session);
    if (String(post?.updatedBy) === admin) return [403, "Bạn không thể kiểm duyệt bài của mình."];
    if (decision === "accepted") {
      if (!post) return [409, "Bài viết đã bị xóa."];
      const rewardId = `report_reward:${post.id}`;
      if (!post.confirmedReport) {
        post.confirmedReport = report.id;
        setVisibility(post, true, admin, explanation);
        await post.save({ session });
        await notifyModeration(`violation:${report.id}`, post.updatedBy,
          "Bài viết bị ẩn do vi phạm", explanation, post._id, session);
        await recordCoins({ id: rewardId, user: report.reporter, post: post.id, reason: "report_reward", amount: 25 }, session);
        const original = await CoinEntry.findById(`post_published:${post.id}`).session(session);
        if (original) {
          await recordCoins({
            id: `post_reward_revoked:${post.id}`, user: original.user, post: post.id,
            reason: "post_reward_revoked", amount: -original.amount,
          }, session);
        }
      }
    }

    if (decision === "abusive") {
      await recordCoins({
        id: `report_abuse:${report.id}`, user: report.reporter, post: report.post,
        reason: "report_abuse", amount: -25, abusive: true,
      }, session);
    }
    report.status = decision;
    report.reviewReason = explanation;
    report.reviewedBy = admin;
    report.reviewedAt = new Date();
    await report.save({ session });
    const resultTitle = {
      accepted: "Báo cáo đã được chấp nhận",
      dismissed: "Báo cáo đã bị bác",
      abusive: "Báo cáo bị xác định là cố ý sai",
    };
    await notifyModeration(`review:${report.id}`, report.reporter,
      resultTitle[decision], explanation, undefined, session);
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
    if (Boolean(post.moderationHidden) === hidden) return [200, "Bài viết đã ở trạng thái yêu cầu."];
    setVisibility(post, hidden, admin, explanation);
    await post.save({ session });
    await notifyModeration(`visibility:${randomUUID()}`, post.updatedBy,
      hidden ? "Bài viết bị ẩn tạm" : "Bài viết đã được khôi phục", explanation, post._id, session);
    if (!hidden) {
      const revoked = await CoinEntry.findById(`post_reward_revoked:${post.id}`).session(session);
      const restoreId = `post_reward_restored:${post.id}`;
      if (revoked && !await CoinEntry.exists({ _id: restoreId }).session(session)) {
        await recordCoins({
          id: restoreId, user: revoked.user, post: post.id, reason: "post_reward_restored", amount: -revoked.amount,
        }, session);
      }
    }
    return [200, hidden ? "Đã ẩn bài viết." : "Đã khôi phục bài viết."];
  });
  return res.status(outcome[0]).json({ message: outcome[1] });
}
