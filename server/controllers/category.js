import Post from "../models/Post.js";
import { literalSearch } from "../utils/search.js";
import { referenceError } from "../utils/references.js";
import Category from "../models/Category.js";

const addCategory = async (req, res, next) => {
  try {
    const { title, desc } = req.validated.body;
    const id = req.user.id;

    // Check if exist title
    const existTitle = await Category.findOne({ title });
    if (existTitle) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Title already exist" });
    }

    const newCategory = new Category({ title, desc, updatedBy: id });
    await newCategory.save();

    res.status(201).json({
      code: 201,
      status: true,
      message: "Title created successfully",
      data: { newCategory },
    });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const { title, desc } = req.validated.body;
    const userId = req.user.id;

    // Check if exist category
    const updatedCategory = await Category.findById(id);
    if (!updatedCategory) {
      return res
        .status(404)
        .json({ code: 404, status: false, message: "Category not found" });
    }

    // Check if exist title
    const existTitle = await Category.findOne({ title });
    if (existTitle && existTitle._id.toString() !== id) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Title already exist" });
    }

    // Update category
    updatedCategory.title = title;
    updatedCategory.desc = desc;
    updatedCategory.updatedBy = userId;
    await updatedCategory.save();
    res.status(200).json({
      code: 200,
      status: true,
      message: "Category updated successfully",
      data: { updatedCategory },
    });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const category = await Category.db.transaction(async (session) => {
      const deleted = await Category.findByIdAndDelete(id, { session });
      if (deleted && await Post.exists({ category: id }).session(session)) {
        throw referenceError(409, "Danh mục vẫn đang được bài viết sử dụng.");
      }
      return deleted;
    });

    if (!category) {
      return res.status(404).json({
        code: 404,
        status: false,
        message: "Category not found",
      });
    }

    res.status(200).json({
      code: 200,
      status: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

const getCategories = async (req, res, next) => {
  try {
    const { q, size, page } = req.validated.query;
    const search = q ? literalSearch(q) : null;
    const filter = search ? { $or: [{ title: search }, { desc: search }] } : {};
    const [totalDocs, categories] = await Promise.all([
      Category.countDocuments(filter),
      Category.find(filter)
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * size)
        .limit(size)
        .populate("updatedBy", "name")
        .lean(),
    ]);
    const totalPages = Math.ceil(totalDocs / size);
    res.status(200).json({
      code: 200,
      status: true,
      message: "Categories retrieved successfully",
      data: { categories, totalDocs, totalPages, page, size },
    });
  } catch (error) {
    next(error);
  }
};

const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.validated.params;
    const category = await Category.findById(id).populate(
      "updatedBy",
      "-password -verificationCode -forgotPasswordCode",
    );
    if (!category) {
      return res.status(404).json({
        code: 404,
        status: false,
        message: "Category not found",
      });
    }
    res.status(200).json({
      code: 200,
      status: true,
      message: "Category retrieved successfully",
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

export {
  addCategory,
  updateCategory,
  deleteCategory,
  getCategories,
  getCategoryById,
};
