import express from "express";
import * as postControllers from "../controllers/post.js";
import { getPostReportQueue, moderatePostVisibility, reviewPostReport, submitPostReport } from "../controllers/postReport.js";
import { decidePostAppeal, getPostAppeals, openModerationCase, submitPostAppeal } from "../controllers/postAppeal.js";
import { isAdmin, isAuth } from "../middlewares/auth.js";
import { z } from "zod";
import { objectIdSchema } from "../utils/checkId.js";
import validate from "../middlewares/validation.js";
import { postListValidator } from "../validators/list.js";
import {
  addPostValidator,
  updatePostValidator,
  idPostValidator,
} from "../validators/post.js";

const router = express.Router();

const postReportValidator = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    reason: z.enum(["spam", "harassment", "misinformation", "other"]),
    details: z.string().trim().max(1000).optional(),
  }).refine(({ reason, details }) => reason !== "other" || Boolean(details), "Vui lòng mô tả lý do báo cáo."),
});

const queueValidator = z.object({
  query: postListValidator.shape.query.extend({
    status: z.enum(["pending", "accepted", "dismissed", "abusive"]).optional(),
  }),
});
const explanation = z.string().trim().min(1, "Vui lòng nhập lý do.").max(1000);
const reviewValidator = z.object({
  params: z.object({ reportId: z.string().regex(/^[\da-f]{24}:[\da-f]{24}$/i) }),
  body: z.object({ decision: z.enum(["accepted", "dismissed", "abusive"]), explanation,
    abusiveIds: z.array(z.string().regex(/^[\da-f]{24}:[\da-f]{24}$/i)).optional() }),
});
const visibilityValidator = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z.object({ hidden: z.boolean(), explanation }),
});
router.get("/reports", isAuth, isAdmin, validate(queueValidator), getPostReportQueue);
router.get("/appeals", isAuth, isAdmin, validate(postListValidator), getPostAppeals);
router.post("/:id/moderation-action", isAuth, isAdmin, validate(idPostValidator.extend({
  body: z.object({ action: z.enum(["hide", "remove"]), explanation }),
})), openModerationCase);
router.post("/:id/appeal", isAuth, validate(idPostValidator.extend({
  body: z.object({ explanation }),
})), submitPostAppeal);
router.patch("/:id/appeal", isAuth, isAdmin, validate(idPostValidator.extend({
  body: z.object({ decision: z.enum(["restore", "remove"]), explanation }),
})), decidePostAppeal);
router.patch("/reports/:reportId", isAuth, isAdmin, validate(reviewValidator), reviewPostReport);
router.patch("/:id/moderation", isAuth, isAdmin, validate(visibilityValidator), moderatePostVisibility);
router.post("/:id/reports", isAuth, validate(postReportValidator), submitPostReport);
router.put("/:id/like", isAuth, validate(idPostValidator), postControllers.setPostLike);
router.delete("/:id/like", isAuth, validate(idPostValidator), postControllers.setPostLike);

router.post("/", isAuth, validate(addPostValidator), postControllers.addPost);

router.put(
  "/:id",
  isAuth,
  validate(updatePostValidator),
  postControllers.updatePost,
);

router.delete(
  "/:id",
  isAuth,
  validate(idPostValidator),
  postControllers.deletePost,
);

router.get("/", isAuth, validate(postListValidator), postControllers.getPosts);

router.get("/my-posts", isAuth, validate(postListValidator), postControllers.getMyPosts);

router.get(
  "/:id",
  isAuth,
  validate(idPostValidator),
  postControllers.getPostById,
);

export default router;
