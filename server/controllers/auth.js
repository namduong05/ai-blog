import File from "../models/File.js";
import { createHmac } from "node:crypto";
import jwt from "jsonwebtoken";
import { findSessionUser, readSessionToken } from "../utils/session.js";
import User from "../models/User.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import generateCode from "../utils/generateCode.js";
import sendEmail from "../utils/sendEmail.js";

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

const verifyCode = issueCode("verifyChallenge", "Email Verification Code", "verify your account", { isVerified: false });
const verifyUser = consumeCode("verifyChallenge", async () => ({ $set: { isVerified: true } }));
const forgotPassword = issueCode("resetChallenge", "Password Reset Code", "reset your password");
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
        .json({ code: 400, status: false, message: "User already exists" });
    }

    //Hash password
    const hashedPassword = await hashPassword(password);

    // Create new user
    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();
    res
      .status(201)
      .json({ code: 201, status: true, message: "User created successfully" });
  } catch (error) {
    next(error);
  }
};

const signin = async (req, res, next) => {
  try {
    const { email, password } = req.validated.body;

    // Find user by email
    const user = await User.findOne({ email }).select("+sessionVersion -verificationCode -forgotPasswordCode");
    if (!user) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Invalid credentials" });
    }

    // Check if password is correct
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Invalid credentials" });
    }

    const version = user.sessionVersion ?? 0;
    const publicUser = user.toObject();
    delete publicUser.password;
    delete publicUser.sessionVersion;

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
      message: "Signin successful",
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
    return res.status(403).json({ message: "Không tìm thấy Refresh Token" });

  const decoded = readSessionToken(refreshToken, process.env.JWT_REFRESH_TOKEN);
  if (!decoded) {
    res.clearCookie("refreshToken", cookieOptions);
    return res.status(403).json({ message: "Refresh Token không hợp lệ" });
  }
  try {
    const user = await findSessionUser(decoded, "+sessionVersion");
    const version = user?.sessionVersion ?? 0;
    if (!user) {
      res.clearCookie("refreshToken", cookieOptions);
      return res.status(403).json({ message: "Phiên đã hết hiệu lực." });
    }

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
        .json({ code: 400, status: false, message: "Invalid user" });
    }

    // Check if current password is correct
    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        code: 400,
        status: false,
        message: "Current password is incorrect",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        code: 400,
        status: false,
        message: "New password cannot be the same as the current password",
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
      message: "Password changed successfully",
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name: newName, email: newEmail, profilePic } = req.validated.body;
    const id = req.user.id;

    // Find user by id
    const user = await User.findById(id).select(
      "-password -verificationCode -forgotPasswordCode",
    );
    if (!user) {
      return res
        .status(400)
        .json({ code: 400, status: false, message: "Invalid user" });
    }

    if (profilePic && !await File.exists({ _id: profilePic, createdBy: id })) {
      return res.status(400).json({ message: "Ảnh hồ sơ không hợp lệ." });
    }

    // Update user's name and email
    if (
      newName === user.name &&
      newEmail === user.email &&
      (profilePic === undefined || profilePic === user.profilePic?.toString())
    ) {
      return res.json({
        code: 204,
        status: true,
        message: "No changes made to the profile",
      });
    }

    // Check if email is being updated and if it already exists
    const isEmailExists = await User.findOne({ email: newEmail });
    if (isEmailExists && isEmailExists._id.toString() !== id) {
      return res.status(400).json({
        code: 400,
        status: false,
        message: "Email already exists",
      });
    }
    user.name = newName;
    if (profilePic !== undefined) user.profilePic = profilePic;

    const emailChanged = newEmail !== user.email;
    if (emailChanged) {
      user.email = newEmail;
      user.isVerified = false;
      user.verifyChallenge = undefined;
      user.resetChallenge = undefined;
      user.$inc("sessionVersion", 1);
    }

    await user.save();
    if (emailChanged) res.clearCookie("refreshToken", cookieOptions);
    const publicUser = user.toObject();
    delete publicUser.sessionVersion;
    res.json({
      code: 200,
      status: true,
      message: "Profile updated successfully",
      data: { user: publicUser },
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
  verifyUser,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
};
