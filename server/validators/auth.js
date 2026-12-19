import z from "zod";
import { objectIdSchema } from "../utils/checkId.js";

const verificationCode = z.string().regex(/^\d{6}$/, "Mã xác minh phải gồm đúng 6 chữ số.");

const signupSchema = z.object({
  body: z.object({
    acceptPolicies: z.literal(true, { error: "Bạn cần đồng ý với Chính sách sử dụng và Tiêu chuẩn cộng đồng." }),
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
    name: z.string().trim().min(1, "Vui lòng nhập họ và tên.").max(80, "Tên dài tối đa 80 ký tự."),
    email: z
      .string()
      .email("Địa chỉ email không hợp lệ.")
      .min(1, "Vui lòng nhập email."),
    profilePic: objectIdSchema.optional(),
    gender: z.enum(["", "female", "male", "other"]).optional(),
    birthDate: z.union([z.literal(""), z.iso.date().refine((value) => value <= new Date().toISOString().slice(0, 10), {
      message: "Ngày sinh không được ở tương lai.",
    })]).optional(),
    bio: z.string().trim().max(500, "Giới thiệu dài tối đa 500 ký tự.").optional(),
    socialLinks: z.partialRecord(z.enum(["facebook", "instagram", "tiktok", "github", "linkedin"]), z.string().trim().max(250)
      .refine((value) => {
        if (!value) return true;
        try {
          const url = new URL(value);
          return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
        } catch { return false; }
      }, "Đường dẫn mạng xã hội phải bắt đầu bằng http:// hoặc https://.")).optional(),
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
