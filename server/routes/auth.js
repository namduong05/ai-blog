import { rateLimit } from "express-rate-limit";
import express from "express";
import * as authControllers from "../controllers/auth.js";
import validate from "../middlewares/validation.js";
import {
  signupSchema,
  signinSchema,
  emailSchema,
  verifyUserSchema,
  forgotPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} from "../validators/auth.js";
import { isAuth } from "../middlewares/auth.js";
import { getCoinBalance, getCoinHistory } from "../controllers/coin.js";

const router = express.Router();
const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  message: { message: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau." },
});

router.post("/signout", authControllers.signout);
router.get("/coins", isAuth, getCoinHistory);
router.get("/coins/balance", isAuth, getCoinBalance);
router.get("/verification-cooldown", isAuth, authControllers.verificationCooldown);

router.post("/signup", authLimit, validate(signupSchema), authControllers.signup);

router.post("/signin", authLimit, validate(signinSchema), authControllers.signin);

router.post("/refresh", authControllers.refresh);

router.post(
  "/send-verification-email",
  authLimit,
  validate(emailSchema),
  authControllers.verifyCode,
);

router.post(
  "/verify-user",
  authLimit,
  validate(verifyUserSchema),
  authControllers.verifyUser,
);

router.post(
  "/forgot-password",
  authLimit,
  validate(emailSchema),
  authControllers.forgotPassword,
);

router.post(
  "/reset-password",
  authLimit,
  validate(forgotPasswordSchema),
  authControllers.resetPassword,
);

router.put(
  "/change-password",
  validate(changePasswordSchema),
  isAuth,
  authControllers.changePassword,
);

router.put(
  "/update-profile",
  validate(updateProfileSchema),
  isAuth,
  authControllers.updateProfile,
);

export default router;
