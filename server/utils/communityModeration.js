import User from "../models/User.js";

export const restrictionFields = "+accountLockedUntil +accountLockedPermanently +postingRestrictedUntil";
const dayMs = 86_400_000;

export function accountRestriction(user) {
  if (user.accountLockedPermanently) return "Tài khoản đã bị khóa vĩnh viễn do vi phạm Tiêu chuẩn cộng đồng.";
  if (user.accountLockedUntil > new Date()) return "Tài khoản đang bị khóa tạm thời do vi phạm Tiêu chuẩn cộng đồng.";
  return null;
}

export async function recordConfirmedViolation(author, session) {
  const user = await User.findOneAndUpdate({ _id: author }, { $inc: { confirmedViolations: 1 } },
    { session, returnDocument: "after" }).select("+confirmedViolations");
  if (!user) return "";
  const count = user.confirmedViolations;
  if (count > 7) {
    await User.updateOne({ _id: author }, { $set: { accountLockedPermanently: true } }, { session });
    return "Tài khoản bị khóa vĩnh viễn.";
  }
  if (count >= 4) {
    await User.updateOne({ _id: author }, { $max: { accountLockedUntil: new Date(Date.now() + 10 * dayMs) } }, { session });
    return "Tài khoản bị khóa tạm thời 10 ngày.";
  }
  if (count >= 2) {
    await User.updateOne({ _id: author }, { $max: { postingRestrictedUntil: new Date(Date.now() + 3 * dayMs) } }, { session });
    return "Quyền đăng bài bị hạn chế 3 ngày.";
  }
  return "Bạn nhận một cảnh báo vi phạm Tiêu chuẩn cộng đồng.";
}
