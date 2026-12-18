import z from "zod";
import { objectIdSchema } from "../utils/checkId.js";

const verificationCode = z.string().regex(/^\d{6}$/, "Mã xác minh phải gồm đúng 6 chữ số.");

const signupSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Vui lòng nhập họ và tên."),
    email: z
      .string()
      .email("Địa chỉ email không hợp lệ.")
      .min(1, "Vui lòng nhập email."),
    password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
  }),
});

const signinSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email("Địa chỉ email không hợp lệ.")
      .min(1, "Vui lòng nhập email."),
    password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
  }),
});

const emailSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email("Địa chỉ email không hợp lệ.")
      .min(1, "Vui lòng nhập email."),
  }),
});

const verifyUserSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email("Địa chỉ email không hợp lệ.")
      .min(1, "Vui lòng nhập email."),
    code: verificationCode,
  }),
});

const forgotPasswordSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email("Địa chỉ email không hợp lệ.")
      .min(1, "Vui lòng nhập email."),
    code: verificationCode,
    newPassword: z
      .string()
      .min(6, "Mật khẩu mới phải có ít nhất 6 ký tự."),
  }),
});

const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z
      .string()
      .min(6, "Mật khẩu hiện tại phải có ít nhất 6 ký tự."),
    newPassword: z
      .string()
      .min(6, "Mật khẩu mới phải có ít nhất 6 ký tự."),
  }),
});

const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Vui lòng nhập họ và tên."),
    email: z
      .string()
      .email("Địa chỉ email không hợp lệ.")
      .min(1, "Vui lòng nhập email."),
    profilePic: objectIdSchema.optional(),
  }),
});

export {
  signupSchema,
  signinSchema,
  emailSchema,
  verifyUserSchema,
  forgotPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
};
