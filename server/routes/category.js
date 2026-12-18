import express from "express";
import * as categoryControllers from "../controllers/category.js";
import { isAuth, isAdmin } from "../middlewares/auth.js";
import validate from "../middlewares/validation.js";
import { categoryListValidator } from "../validators/list.js";
import {
  addCategorySchema,
  deleteCategorySchema,
  updateCategorySchema,
  getCategorySchema,
} from "../validators/category.js";

const router = express.Router();

router.post(
  "/",
  isAuth,
  isAdmin,
  validate(addCategorySchema),
  categoryControllers.addCategory,
);

router.put(
  "/:id",
  isAuth,
  isAdmin,
  validate(updateCategorySchema),
  categoryControllers.updateCategory,
);

router.delete(
  "/:id",
  isAuth,
  isAdmin,
  validate(deleteCategorySchema),
  categoryControllers.deleteCategory,
);

router.get("/", isAuth, validate(categoryListValidator), categoryControllers.getCategories);

router.get(
  "/:id",
  isAuth,
  validate(getCategorySchema),
  categoryControllers.getCategoryById,
);

export default router;
