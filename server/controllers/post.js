import { literalSearch } from "../utils/search.js";
import { cleanPostHtml } from "../utils/cleanPostHtml.js";
import { reserveDailySlot, releaseDailySlot } from "../utils/dailyQuota.js";
import Post from "../models/Post.js";
import File from "../models/File.js";
import Category from "../models/Category.js";

const addPost = async (req, res, next) => {
  try {
    const { title, desc, file, category } = req.validated.body;
    const userId = req.user.id;

    if (file) {
      const existFile = await File.findOne({ _id: file, createdBy: userId });
      if (!existFile) {
        return res.status(400).json({
          code: 400,
          status: false,
          message: "File not found",
        });
      }
    }

    if (category) {
      const existCategory = await Category.findById(category);
      if (!existCategory) {
        return res.status(400).json({
          code: 400,
          status: false,
          message: "Category not found",
        });
      }
    }

    const newPost = new Post({
      title,
      desc: desc === undefined ? undefined : cleanPostHtml(desc),
      file,
      category,
      updatedBy: userId,
    });

    const day = await reserveDailySlot(userId, "postQuota", 4);
    if (!day) return res.status(429).json({ message: "Mỗi ngày bạn chỉ có thể tạo 4 bài viết." });
    try {
      await newPost.save();
    } catch (error) {
      await releaseDailySlot(userId, "postQuota", day);
      throw error;
    }

    res.status(201).json({
      code: 201,
      status: true,
      message: "Post created successfully",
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

    if (file) {
      const existFile = await File.findOne({ _id: file, createdBy: userId });
      if (!existFile) {
        return res.status(400).json({
          code: 400,
          status: false,
          message: "File not found",
        });
      }
    }

    if (category) {
      const existCategory = await Category.findById(category);
      if (!existCategory) {
        return res.status(400).json({
          code: 400,
          status: false,
          message: "Category not found",
        });
      }
    }

    const updatedPost = await Post.findById(id);
    if (!updatedPost) {
      return res.status(400).json({
        code: 400,
        status: false,
        message: "Post not found",
      });
    }

    if (userId !== updatedPost.updatedBy.toString()) {
      return res.status(403).json({
        code: 403,
        status: false,
        message: "Permission denied!",
      });
    }

    updatedPost.title = title ? title : updatedPost.title;
    updatedPost.desc = desc !== undefined ? cleanPostHtml(desc) : updatedPost.desc;
    updatedPost.file = file ? file : updatedPost.file;
    updatedPost.category = category ? category : updatedPost.category;
    await updatedPost.save();

    res.status(200).json({
      code: 200,
      status: true,
      message: "Post updated successfully",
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
    const role = req.user.role;
    const deletedPost = await Post.findById(id).populate("file");
    if (!deletedPost) {
      return res.status(404).json({
        code: 404,
        status: false,
        message: "Post not found",
      });
    }

    if (userId !== deletedPost.updatedBy.toString() && role !== 1) {
      return res.status(403).json({
        code: 403,
        status: false,
        message: "Permission denied!",
      });
    }

    await Post.findByIdAndDelete(id);

    res.status(200).json({
      code: 200,
      status: true,
      message: "Post deleted successfully",
      data: { deletedPost },
    });
  } catch (error) {
    next(error);
  }
};

const listPosts = async (req, res, next, onlyMine = false) => {
  try {
    const { q, size, page, category } = req.validated.query;
    const filter = onlyMine ? { updatedBy: req.user.id } : {};
    if (q) filter.title = literalSearch(q);
    if (category) filter.category = category;

    const query = Post.find(filter, { desc: 0 })
      .sort({ updatedAt: -1, _id: -1 })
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
      message: "Posts retrieved successfully",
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
    const post = await Post.findById(id)
      .populate("updatedBy", "name")
      .populate("file")
      .populate("category");
    if (!post) {
      return res.status(404).json({
        code: 404,
        status: false,
        message: "Post not found",
      });
    }
    res.status(200).json({
      code: 200,
      status: true,
      message: "Post retrieved successfully",
      data: { post },
    });
  } catch (error) {
    next(error);
  }
};

export { addPost, updatePost, deletePost, getPosts, getMyPosts, getPostById };
