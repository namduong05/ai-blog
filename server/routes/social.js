import express from "express";
import { z } from "zod";
import { isAuth } from "../middlewares/auth.js";
import validate from "../middlewares/validation.js";
import { objectIdSchema } from "../utils/checkId.js";
import { touchFile } from "../utils/references.js";
import User from "../models/User.js";
import Follow from "../models/Follow.js";
import Post from "../models/Post.js";
import Notification from "../models/Notification.js";

const router = express.Router();
const target = z.object({ params: z.object({ id: objectIdSchema }) });
router.use(isAuth);
router.get("/:id", validate(target), async (req, res) => {
  const id = req.validated.params.id.toLowerCase();
  const user = await User.findById(id).select("name profilePic bio socialLinks").populate("profilePic", "url").lean();
  if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng." });
  const [followers, following, followed, posts, recentFollowers, recentFollowing] = await Promise.all([
    Follow.countDocuments({ following: id }),
    Follow.countDocuments({ follower: id }),
    Follow.exists({ _id: req.user.id + ":" + id }),
    Post.find({ updatedBy: id, moderationHidden: { $ne: true } }).select("title likeCount createdAt").sort({ createdAt: -1 }).limit(10).lean(),
    Follow.find({ following: id }).sort({ createdAt: -1 }).limit(12).populate("follower", "name").lean(),
    Follow.find({ follower: id }).sort({ createdAt: -1 }).limit(12).populate("following", "name").lean(),
  ]);
  return res.json({
    user, followers, following, followed: Boolean(followed), posts,
    recentFollowers: recentFollowers.map((edge) => edge.follower).filter(Boolean),
    recentFollowing: recentFollowing.map((edge) => edge.following).filter(Boolean),
  });
});

async function setFollow(req, res) {
  const follower = req.user.id;
  const following = req.validated.params.id.toLowerCase();
  if (follower === following) return res.status(400).json({ message: "Bạn không thể theo dõi chính mình." });
  const _id = follower + ":" + following;
  const followed = req.method === "PUT";
  if (followed) {
    const exists = await Follow.db.transaction(async (session) => {
      if (!await User.exists({ _id: following }).session(session)) return false;
      const edge = await Follow.updateOne({ _id }, { $setOnInsert: { follower, following } }, { upsert: true, session });
      if (edge.upsertedCount) {
        await Notification.updateOne({ _id: "follow:" + _id }, {
          $setOnInsert: { recipient: following, type: "follow", title: "Bạn có người theo dõi mới", actor: follower },
        }, { upsert: true, session });
      }
      return true;
    });
    if (!exists) return res.status(404).json({ message: "Không tìm thấy người dùng." });
  } else {
    await Follow.deleteOne({ _id });
  }
  return res.json({ followed });
}
router.put("/:id/follow", validate(target), setFollow);
router.delete("/:id/follow", validate(target), setFollow);

router.patch("/me/avatar", validate(z.object({ body: z.object({ fileId: objectIdSchema }) })), async (req, res) => {
  const { fileId } = req.validated.body;
  await User.db.transaction(async (session) => {
    await touchFile(fileId, req.user.id, session);
    await User.updateOne({ _id: req.user.id }, { $set: { profilePic: fileId } }, { session });
  });
  return res.json({ message: "Đã cập nhật ảnh đại diện." });
});

export default router;
