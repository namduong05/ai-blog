import express from "express";
import { isAdmin, isAuth } from "../middlewares/auth.js";
import Notification from "../models/Notification.js";
import NotificationRead from "../models/NotificationRead.js";
import User from "../models/User.js";
import { z } from "zod";
import mongoose from "mongoose";

const router = express.Router();
router.use(isAuth, (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/", async (req, res) => {
  const page = Number(req.query.page ?? 1);
  if (!Number.isInteger(page) || page < 1 || page > 10000) {
    return res.status(400).json({ message: "Số trang không hợp lệ." });
  }

  const pageSize = 20;
  const user = await User.findById(req.user.id).select("+muteEventNotifications").lean();
  const muted = Boolean(user?.muteEventNotifications);
  const recipient = new mongoose.Types.ObjectId(req.user.id);
  const [result] = await Notification.aggregate([
    { $match: muted ? { recipient } : { $or: [{ recipient }, { recipient: null, type: "event" }] } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $set: { receiptKey: { $concat: [req.user.id, ":", "$_id"] } } },
    { $lookup: { from: NotificationRead.collection.name, localField: "receiptKey", foreignField: "_id", as: "receipt" } },
    { $set: { readAt: { $ifNull: ["$readAt", { $first: "$receipt.readAt" }, null] } } },
    { $facet: {
      items: [{ $skip: (page - 1) * pageSize }, { $limit: pageSize + 1 },
        { $project: { type: 1, title: 1, message: 1, post: 1, readAt: 1, createdAt: 1 } }],
      unread: [{ $match: { readAt: null } }, { $count: "count" }],
    } },
  ]);
  const items = result.items;
  return res.json({ items: items.slice(0, pageSize), unread: result.unread[0]?.count ?? 0, hasNext: items.length > pageSize, muted });
});

router.patch("/preferences", async (req, res) => {
  const result = z.object({ muted: z.boolean() }).safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: "Tùy chọn thông báo không hợp lệ." });
  await User.updateOne({ _id: req.user.id }, { $set: { muteEventNotifications: result.data.muted } });
  return res.json(result.data);
});

router.post("/events", isAdmin, async (req, res) => {
  const result = z.object({
    id: z.uuid(), title: z.string().trim().min(1).max(120), message: z.string().trim().min(1).max(1000),
  }).safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: "Vui lòng nhập tiêu đề và nội dung sự kiện hợp lệ." });
  const { id, title, message } = result.data;
  await Notification.updateOne({ _id: `event:${id}` }, {
    $setOnInsert: { type: "event", recipient: null, title, message },
  }, { upsert: true });
  return res.status(201).json({ message: "Đã đăng thông báo sự kiện." });
});

router.patch("/:id/read", async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id },
    [{ $set: { readAt: { $ifNull: ["$readAt", "$$NOW"] } } }],
    { updatePipeline: true, returnDocument: "after", projection: "readAt" },
  );
  if (notification) return res.json({ readAt: notification.readAt });
  const event = await Notification.exists({ _id: req.params.id, recipient: null, type: "event" });
  if (!event) return res.status(404).json({ message: "Không tìm thấy thông báo." });
  const receipt = await NotificationRead.findOneAndUpdate(
    { _id: `${req.user.id}:${event._id}` },
    { $setOnInsert: { readAt: new Date() } },
    { upsert: true, returnDocument: "after" },
  );
  return res.json({ readAt: receipt.readAt });
});

export default router;
