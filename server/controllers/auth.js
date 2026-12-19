import { referenceError, touchFile } from "../utils/references.js";
import { createHmac } from "node:crypto";
import jwt from "jsonwebtoken";
import { findSessionUser, readSessionToken } from "../utils/session.js";
import User from "../models/User.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import generateCode from "../utils/generateCode.js";
import sendEmail from "../utils/sendEmail.js";
import { accountRestriction, restrictionFields } from "../utils/communityModeration.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

function codeHash(email, purpose, code) {
  return createHmac("sha256", process.env.JWT_REFRESH_TOKEN)
    .update(JSON.stringify([email, purpose, code]))
    .digest("hex");
}

function issueCode(field, subject, content, extra = {}) {
  return async (req, res, next) => {
    const { email } = req.validated.body;
    try {
      const now = new Date();
      const code = generateCode();
      const hash = codeHash(email, field, code);
      const user = await User.findOneAndUpdate(
        { email, ...extra, [field + ".sentAt"]: { $not: { $gt: new Date(+now - 60000) } } },
        { $set: { [field]: {
          hash,
          sentAt: now,
          expiresAt: new Date(+now + 600000),
          attempts: 0,
        } } },
      );
      if (user) {
        void sendEmail({ emailTo: email, subject, code, content }).catch(async (error) => {
          console.error("Unable to send account code:", error.code, error.responseCode);
          try {
            await User.updateOne(
              { _id: user._id, [field + ".hash"]: hash, [field + ".sentAt"]: now },
              { $unset: { [field]: 1 } },
            );
          } catch (cleanupError) {
            console.error("Unable to remove undelivered account code:", cleanupError.name);
          }
        });
      }
      res.json({ status: true, message: "Nếu tài khoản phù hợp, mã sẽ được gửi qua email." });
    } catch (error) {
      next(error);
    }
  };
}

function consumeCode(field, makeUpdate) {
  return async (req, res, next) => {
    const { email, code, newPassword } = req.validated.body;
    try {
      const eligible = {
        email,
        [field + ".expiresAt"]: { $gt: new Date() },
        [field + ".attempts"]: { $lt: 5 },
      };
      const hash = codeHash(email, field, code);
      const attempt = await User.findOneAndUpdate(
        eligible,
        { $inc: { [field + ".attempts"]: 1 } },
        { returnDocument: "after" },
      ).select("+" + field);
      if (!attempt || attempt[field].hash !== hash) {
        return res.status(400).json({ status: false, message: "Mã không hợp lệ hoặc đã hết hạn." });
      }
      const update = await makeUpdate(newPassword);
      const result = await User.updateOne(
        { _id: attempt._id, email, [field + ".hash"]: hash, [field + ".sentAt"]: attempt[field].sentAt,
          [field + ".expiresAt"]: { $gt: new Date() } },
        { ...update, $unset: { [field]: 1 } },
      );
      if (!result.modifiedCount) {
        return res.status(400).json({ status: false, message: "Mã không hợp lệ hoặc đã hết hạn." });
      }
      if (field === "resetChallenge") res.clearCookie("refreshToken", cookieOptions);
      res.json({ status: true, message: "Cập nhật thành công." });
    } catch (error) {
      next(error);
    }
  };
}

const verifyCode = issueCode("verifyChallenge", "Mã xác minh tài khoản", "xác minh tài khoản", { isVerified: false });
const verificationCooldown = async (req, res) => {
  const user = await User.findById(req.user.id).select("+verifyChallenge").lean();
  const sentAt = user?.verifyChallenge?.sentAt;
  res.set("Cache-Control", "no-store");
  return res.json({ retryAfterMs: sentAt ? Math.max(0, +sentAt + 60_000 - Date.now()) : 0 });
};
const verifyUser = consumeCode("verifyChallenge", async () => ({ $set: { isVerified: true } }));
const forgotPassword = issueCode("resetChallenge", "Mã đặt lại mật khẩu", "đặt lại mật khẩu");
const resetPassword = consumeCode("resetChallenge", async (password) => ({
  $set: { password: await hashPassword(password) },
  $inc: { sessionVersion: 1 },
}));

const signout = async (req, res) => {
  res.clearCookie("refreshToken", cookieOptions);
  let session;
  try {
    session = jwt.verify(req.cookies.refreshToken, process.env.JWT_REFRESH_TOKEN);
  } catch {
    return res.sendStatus(204);
  }
  const version = session.version ?? 0;
  await User.updateOne(
    { _id: session.id, ...(version === 0 ? { sessionVersion: { $in: [0, null] } } : { sessionVersion: version }) },
    { $inc: { sessionVersion: 1 } },
  );
  res.sendStatus(204);
};

const signup = async (req, res, next) => {
  try {
    const { name, email, password } = req.validated.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Email này đã được đăng ký." });
    }

    //Hash password
    const hashedPassword = await hashPassword(password);

    // Create new user
    const newUser = new User({ name, email, password: hashedPassword, policiesAcceptedAt: new Date() });
    await newUser.save();
    res
      .status(201)
      .json({ code: 201, status: true, message: "Đã tạo tài khoản." });
  } catch (error) {
    next(error);
  }
};

const signin = async (req, res, next) => {
  try {
    const { email, password } = req.validated.body;

    // Find user by email
    const user = await User.findOne({ email }).select("+sessionVersion -verificationCode -forgotPasswordCode " + restrictionFields);
    if (!user) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Email hoặc mật khẩu chưa đúng." });
    }

    // Check if password is correct
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Email hoặc mật khẩu chưa đúng." });
    }

    const blocked = accountRestriction(user);
    if (blocked) return res.status(403).json({ message: blocked });
    const version = user.sessionVersion ?? 0;
    const publicUser = user.toObject({ flattenMaps: true });
    delete publicUser.password;
    delete publicUser.sessionVersion;
    delete publicUser.accountLockedUntil;
    delete publicUser.accountLockedPermanently;
    delete publicUser.postingRestrictedUntil;

    // Generate access token
    const accessToken = generateAccessToken({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      version,
    });

    // Generate refresh token
    const refreshToken = generateRefreshToken({
      id: user._id,
      version,
    });

    res.cookie("refreshToken", refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // Thời gian sống của cookie (VD: 7 ngày)
    });

    return res.json({
      code: 200,
      status: true,
      message: "Đăng nhập thành công.",
      data: { accessToken, user: publicUser },
    });
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  // Lấy refreshToken từ cookie ra nhờ middleware cookie-parser
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken)
    return res.status(403).json({ message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." });

  const decoded = readSessionToken(refreshToken, process.env.JWT_REFRESH_TOKEN);
  if (!decoded) {
    res.clearCookie("refreshToken", cookieOptions);
    return res.status(403).json({ message: "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại." });
  }
  try {
    const user = await findSessionUser(decoded, "+sessionVersion " + restrictionFields);
    const version = user?.sessionVersion ?? 0;
    if (!user) {
      res.clearCookie("refreshToken", cookieOptions);
      return res.status(403).json({ message: "Phiên đã hết hiệu lực." });
    }

    const blocked = accountRestriction(user);
    if (blocked) return res.status(403).json({ message: blocked });
    const newAccessToken = generateAccessToken({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      version,
    });

    return res.json({ accessToken: newAccessToken });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.validated.body;
    const id = req.user.id;

    // Find user by id
    const user = await User.findById(id);
    if (!user) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Không tìm thấy tài khoản." });
    }

    // Check if current password is correct
    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        code: 400,
        status: false,
        message: "Mật khẩu hiện tại chưa đúng.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        code: 400,
        status: false,
        message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      });
    }

    // Update user's password
    const result = await User.updateOne(
      { _id: id, password: user.password },
      { $set: { password: await hashPassword(newPassword) }, $inc: { sessionVersion: 1 }, $unset: { resetChallenge: 1 } },
    );
    if (!result.modifiedCount) return res.sendStatus(409);
    res.clearCookie("refreshToken", cookieOptions);

    res.json({
      code: 200,
      status: true,
      message: "Đã đổi mật khẩu.",
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name: newName, email: newEmail, profilePic, gender, birthDate, bio, socialLinks } = req.validated.body;
    const id = req.user.id;

    const result = await User.db.transaction(async (session) => {
      const user = await User.findById(id).select("name email profilePic role isVerified gender birthDate bio socialLinks createdAt updatedAt").session(session);
      if (!user) throw referenceError(400, "Không tìm thấy tài khoản.");
      const photoChanged = profilePic !== undefined && profilePic !== user.profilePic?.toString();
      const emailChanged = newEmail !== user.email;
      if (emailChanged && user.isVerified) throw referenceError(403, "Email đã xác minh không thể thay đổi.");

      if (emailChanged && await User.exists({ email: newEmail, _id: { $ne: id } }).session(session)) {
        throw referenceError(400, "Email này đã được đăng ký.");
      }
      if (photoChanged) {
        await touchFile(profilePic, id, session);
        user.profilePic = profilePic;
      }
      user.name = newName;
      if (gender !== undefined) user.gender = gender;
      if (birthDate !== undefined) user.birthDate = birthDate;
      if (bio !== undefined) user.bio = bio;
      if (socialLinks !== undefined) user.socialLinks = Object.fromEntries(Object.entries(socialLinks).filter(([, value]) => value));
      if (emailChanged) {
        user.email = newEmail;
        user.isVerified = false;
        user.verifyChallenge = undefined;
        user.resetChallenge = undefined;
        user.$inc("sessionVersion", 1);
      }
      await user.save({ session });
      const publicUser = user.toObject({ flattenMaps: true });
      delete publicUser.sessionVersion;
      return { publicUser, emailChanged };
    });
    if (result.emailChanged) res.clearCookie("refreshToken", cookieOptions);
    res.json({
      code: 200,
      status: true,
      message: "Đã cập nhật thông tin cá nhân.",
      data: { user: result.publicUser },
    });
  } catch (error) {
    next(error);
  }
};

export {
  signup,
  signout,
  signin,
  refresh,
  verifyCode,
  verificationCooldown,
  verifyUser,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
};
