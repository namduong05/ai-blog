import { z } from "zod";
import { isSocialUrl } from "../utils/profileFields";

const SignUpSchema = z
  .object({
    acceptPolicies: z.literal(true, { error: "Bạn cần đồng ý với Chính sách sử dụng và Tiêu chuẩn cộng đồng." }),
    name: z.string().min(1, "Vui lòng nhập họ và tên."),
    email: z.string().email("Địa chỉ email không hợp lệ."),
    password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
    confirmPassword: z
      .string()
      .min(6, "Mật khẩu xác nhận phải có ít nhất 6 ký tự."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Mật khẩu xác nhận không khớp.",
    path: ["confirmPassword"],
  });

const SignInSchema = z.object({
  email: z.string().email("Địa chỉ email không hợp lệ."),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
});

const categorySchema = z.object({
  title: z.string().min(1, "Vui lòng nhập tiêu đề."),
  desc: z.string().optional(),
});

export const postCoverTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const postSchema = z.object({
  title: z.string().min(1, "Vui lòng nhập tiêu đề."),
  desc: z.string().optional(),
  file: z
    .any()
    .optional()
    .refine((files) => {
      if (!files || files.length === 0) return true;

      return postCoverTypes.includes(files[0].type);
    }, "Chọn ảnh JPG, PNG, GIF hoặc WebP.")
    .refine((files) => {
      if (!files || files.length === 0) return true;

      return files[0].size <= 2 * 1024 * 1024;
    }, "Ảnh bìa tối đa 2 MB."),
  category: z.string().min(1, "Vui lòng chọn danh mục."),
});

const profileSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập họ và tên.").max(80),
  email: z.string().email("Địa chỉ email không hợp lệ."),
  gender: z.enum(["", "female", "male", "other"]),
  birthDate: z.union([z.literal(""), z.iso.date()]),
  bio: z.string().trim().max(500),
  socialLinks: z.partialRecord(z.enum(["facebook", "instagram", "tiktok", "github", "linkedin"]),
    z.string().trim().max(250).refine((value) => isSocialUrl(value), "Nhập đường dẫn http:// hoặc https:// hợp lệ.")),
});

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
    newPassword: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    error: "Mật khẩu mới phải khác mật khẩu hiện tại.",
    path: ["newPassword"],
  });

const verificationCode = z.string().regex(/^\d{6}$/, "Mã xác minh phải gồm đúng 6 chữ số.");

const verifyUserSchema = z.object({
  code: verificationCode,
});

const sendCodeSchema = z.object({
  email: z.string().email("Địa chỉ email không hợp lệ."),
});

const resetWithCodeSchema = z.object({
  code: verificationCode,
  newPassword: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
});

export {
  SignUpSchema,
  SignInSchema,
  categorySchema,
  postSchema,
  profileSchema,
  changePasswordSchema,
  verifyUserSchema,
  sendCodeSchema,
  resetWithCodeSchema,
};
