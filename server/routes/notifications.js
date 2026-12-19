import express from "express";
import { isAuth } from "../middlewares/auth.js";
import Notification from "../models/Notification.js";

const router = express.Router();
router.use(isAuth, (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function inboxFilter(userId) {
  return { recipient: userId, type: { $in: ["follow", "following_post", "moderation"] }, _id: { $not: /^review:/ } };
}

router.get("/unread-count", async (req, res) => {
  const unread = await Notification.countDocuments({ ...inboxFilter(req.user.id), readAt: null });
  return res.json({ unread });
});

router.get("/", async (req, res) => {
  const page = Number(req.query.page ?? 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000) {
    return res.status(400).json({ message: "Số trang không hợp lệ." });
  }
  const size = 20;
  const filter = inboxFilter(req.user.id);
  const [items, unread] = await Promise.all([
    Notification.find(filter, "type title message actor post readAt createdAt")
      .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * size).limit(size + 1)
      .populate("actor", "name").lean(),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);
  return res.json({ items: items.slice(0, size), unread, hasNext: items.length > size });
});

router.patch("/:id/read", async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { ...inboxFilter(req.user.id), _id: { $eq: req.params.id, $not: /^review:/ } },
    [{ $set: { readAt: { $ifNull: ["$readAt", "$$NOW"] } } }],
    { updatePipeline: true, returnDocument: "after", projection: "readAt" },
  );
  if (!notification) return res.status(404).json({ message: "Không tìm thấy thông báo." });
  return res.json({ readAt: notification.readAt });
});

export default router;
