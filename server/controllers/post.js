import { literalSearch } from "../utils/search.js";
import { cleanPostHtml } from "../utils/cleanPostHtml.js";
import { reserveDailySlot, releaseDailySlot } from "../utils/dailyQuota.js";
import Post from "../models/Post.js";
import PostLike from "../models/PostLike.js";
import Follow from "../models/Follow.js";
import Notification from "../models/Notification.js";
import "../models/ModerationCase.js";
import { referenceError, touchPostReferences } from "../utils/references.js";
import { rewardPublishedPost } from "../utils/rewardPost.js";

const addPost = async (req, res, next) => {
  try {
    const { title, desc, file, category } = req.validated.body;
    const userId = req.user.id;
    if (req.user.postingRestrictedUntil > new Date()) {
      return res.status(403).json({ message: "Bạn đang bị hạn chế đăng bài do vi phạm Tiêu chuẩn cộng đồng." });
    }

    const cleanDesc = desc === undefined ? undefined : cleanPostHtml(desc);
    const day = await reserveDailySlot(userId, "postQuota", 4);
    if (!day) return res.status(429).json({ message: "Mỗi ngày bạn chỉ có thể tạo 4 bài viết." });
    let newPost;
    try {
      newPost = await Post.db.transaction(async (session) => {
        await touchPostReferences(file, category, userId, session);
        const post = new Post({ title, desc: cleanDesc, file, category, updatedBy: userId });
        await post.save({ session });
        await rewardPublishedPost(post, session);
        const recipients = await Follow.find({ following: userId }).select("follower").session(session).lean();
        if (recipients.length) {
          await Notification.insertMany(recipients.map(({ follower }) => ({
            _id: `following_post:${post.id}:${follower}`,
            recipient: follower,
            type: "following_post",
            title: "Người bạn theo dõi vừa đăng bài",
            actor: userId,
            post: post._id,
          })), { session });
        }
        return post;
      });
    } catch (error) {
      await releaseDailySlot(userId, "postQuota", day);
      throw error;
    }

    res.status(201).json({
      code: 201,
      status: true,
      message: "Đã tạo bài viết.",
      data: { newPost },
    });
  } catch (error) {
    next(error);
  }
};

const updatePost = async (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const { title, desc, file, category } = req.validated.body;
    const userId = req.user.id;

    const cleanDesc = desc === undefined ? undefined : cleanPostHtml(desc);
    const updatedPost = await Post.db.transaction(async (session) => {
      const post = await Post.findById(id).session(session);
      if (!post) throw referenceError(400, "Không tìm thấy bài viết.");
      if (userId !== post.updatedBy?.toString()) throw referenceError(403, "Bạn không có quyền thao tác với bài viết này.");
      if (post.moderationHidden) throw referenceError(409, "Bài viết đang bị ẩn để kiểm duyệt.");
      await touchPostReferences(file, category, userId, session);
      if (title) post.title = title;
      if (cleanDesc !== undefined) post.desc = cleanDesc;
      if (file) post.file = file;
      if (category) post.category = category;
      return post.save({ session });
    });

    res.status(200).json({
      code: 200,
      status: true,
      message: "Đã cập nhật bài viết.",
      data: { updatedPost },
    });
  } catch (error) {
    next(error);
  }
};

const deletePost = async (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const userId = req.user.id;
    const deletedPost = await Post.findById(id).populate("file");
    if (!deletedPost) {
      return res.status(404).json({
        code: 404,
        status: false,
        message: "Không tìm thấy bài viết.",
      });
    }

    if (userId !== String(deletedPost.updatedBy)) {
      return res.status(403).json({
        code: 403,
        status: false,
        message: "Bạn không có quyền thao tác với bài viết này.",
      });
    }

    const removed = await Post.db.transaction(async (session) => {
      const post = await Post.findOneAndDelete({ _id: id, moderationHidden: { $ne: true } }, { session });
      if (post) await PostLike.deleteMany({ post: id }, { session });
      return post;
    });
    if (!removed) return res.status(409).json({ message: "Không thể xóa bài đang bị ẩn để kiểm duyệt." });

    res.status(200).json({
      code: 200,
      status: true,
      message: "Đã xóa bài viết.",
      data: { deletedPost },
    });
  } catch (error) {
    next(error);
  }
};

const listPosts = async (req, res, next, onlyMine = false) => {
  try {
    const { q, size, page, category, sort } = req.validated.query;
    const filter = onlyMine ? { updatedBy: req.user.id } : { moderationHidden: { $ne: true } };
    if (q) filter.title = literalSearch(q);
    if (category) filter.category = category;
    if (sort === "popular") filter.likeCount = { $gt: 0 };

    const query = Post.find(filter, { desc: 0 })
      .sort(sort === "popular" ? { likeCount: -1, createdAt: -1, _id: -1 } : { updatedAt: -1, _id: -1 })
      .skip((page - 1) * size)
      .limit(size)
      .populate("file", "url")
      .populate("category", "title")
      .lean();
    if (!onlyMine) {
      query.populate({ path: "updatedBy", select: "name profilePic", populate: { path: "profilePic", select: "url" } });
    }
    const [totalDocs, posts] = await Promise.all([Post.countDocuments(filter), query]);
    res.json({
      code: 200,
      status: true,
      message: "Đã tải danh sách bài viết.",
      data: { posts, totalDocs, totalPages: Math.ceil(totalDocs / size), page, size },
    });
  } catch (error) {
    next(error);
  }
};

const getPosts = (req, res, next) => listPosts(req, res, next);
const getMyPosts = (req, res, next) => listPosts(req, res, next, true);

const getPostById = async (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const visibility = req.user.role === 1 ? {} : {
      $or: [{ moderationHidden: { $ne: true } }, { updatedBy: req.user.id }],
    };
    const post = await Post.findOne({ _id: id, ...visibility })
      .populate({ path: "updatedBy", select: req.user.role === 1 ? "name profilePic email" : "name profilePic", populate: { path: "profilePic", select: "url" } })
      .populate("file")
      .populate("category")
      .populate("moderationCase", req.user.role === 1
        ? "action status appeal appealedAt openedBy appealDeadline createdAt"
        : "action status appeal appealedAt appealDeadline createdAt");
    if (!post) {
      return res.status(404).json({
        code: 404,
        status: false,
        message: "Không tìm thấy bài viết.",
      });
    }
    res.status(200).json({
      code: 200,
      status: true,
      message: "Đã tải bài viết.",
      data: { post, liked: Boolean(await PostLike.exists({ _id: post.id + ":" + req.user.id })) },
    });
  } catch (error) {
    next(error);
  }
};

export { addPost, updatePost, deletePost, getPosts, getMyPosts, getPostById };

export async function setPostLike(req, res) {
  const id = req.validated.params.id.toLowerCase();
  const _id = id + ":" + req.user.id;
  const liked = req.method === "PUT";
  const count = await Post.db.transaction(async (session) => {
    const post = await Post.findOne({ _id: id, moderationHidden: { $ne: true } }).session(session);
    if (!post) return null;
    const result = liked
      ? await PostLike.updateOne({ _id }, { $setOnInsert: { post: id } }, { upsert: true, session })
      : await PostLike.deleteOne({ _id }, { session });
    const delta = liked ? result.upsertedCount : -result.deletedCount;
    if (delta) {
      post.$inc("likeCount", delta);
      await post.save({ session, timestamps: false });
    }
    return post.likeCount;
  });
  if (count === null) return res.status(404).json({ message: "Không tìm thấy bài viết." });
  return res.json({ liked, likeCount: count });
}
