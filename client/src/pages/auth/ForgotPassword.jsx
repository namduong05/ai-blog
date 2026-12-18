import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sendCodeSchema, resetWithCodeSchema } from "../../schema";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useState } from "react";
import authStore from "../../store/authStore";

const ForgotPassword = () => {
  const sendResetCode = authStore((state) => state.sendResetCode);
  const resetPassword = authStore((state) => state.resetPassword);
  const loading = authStore((state) => state.loading);
  const error = authStore((state) => state.error);
  const navigate = useNavigate();

  const [isCodeSent, setIsCodeSent] = useState(false);
  const [savedEmail, setSavedEmail] = useState("");

  const emailForm = useForm({
    resolver: zodResolver(sendCodeSchema),
  });

  const resetForm = useForm({
    resolver: zodResolver(resetWithCodeSchema),
  });

  const onSendCodeSubmit = async (data) => {
    try {
      const response = await sendResetCode(data);
      toast.info(response.message);
      setSavedEmail(data.email);
      setIsCodeSent(true);
    } catch {
      toast.error(error || "Không thể gửi mã. Vui lòng thử lại.");
    }
  };

  const onResetSubmit = async (data) => {
    const payload = {
      email: savedEmail,
      code: data.code,
      newPassword: data.newPassword,
    };

    try {
      await resetPassword(payload);
      toast.success("Đã đặt lại mật khẩu.");
      navigate("/signin");
    } catch {
      toast.error(error || "Mã OTP không đúng hoặc đã hết hạn.");
    }
  };

  return (
    <div className="auth-panel">
      <button
        onClick={() => navigate("/")}
        className="button-secondary mb-4 mr-2"
      >
        Trở lại
      </button>
      <h2 className="auth-title">Quên mật khẩu</h2>

      {/* GIAI ĐOẠN 1: NHẬP EMAIL */}
      {!isCodeSent ? (
        <form noValidate onSubmit={emailForm.handleSubmit(onSendCodeSubmit)}>
          <div>
            <label className="field-label" htmlFor="forgotpassword-email">
              Điền email của bạn:
            </label>
            <input id="forgotpassword-email"
              type="email"
              className="field"
              {...emailForm.register("email")}
            />
            {emailForm.formState.errors.email && (
              <p className="mt-1 text-sm text-danger">
                {emailForm.formState.errors.email.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="button-primary mt-4 w-full"
            disabled={loading}
          >
            {loading ? "Đang gửi mã OTP cho bạn..." : "Gửi mã OTP"}
          </button>
        </form>
      ) : (
        // GIAI ĐOẠN 2: NHẬP CODE & PASS (ẨN HOÀN TOÀN INPUT EMAIL)
        <form onSubmit={resetForm.handleSubmit(onResetSubmit)}>
          <p className="mb-4 rounded-xl bg-soft p-3 text-sm text-muted">
            Kiểm tra hộp thư của <strong>{savedEmail}</strong> để lấy mã OTP nếu tài khoản đủ điều kiện.
          </p>

          <div className="mb-3">
            <label className="field-label" htmlFor="forgotpassword-code">Mã OTP</label>
            <input id="forgotpassword-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="field"
              {...resetForm.register("code")}
            />
            {resetForm.formState.errors.code && (
              <p className="mt-1 text-sm text-danger">
                {resetForm.formState.errors.code.message}
              </p>
            )}
          </div>

          <div className="mb-3">
            <label className="field-label" htmlFor="forgotpassword-newPassword">Mật khẩu mới</label>
            <input id="forgotpassword-newPassword"
              type="password"
              autoComplete="new-password"
              className="field"
              {...resetForm.register("newPassword")}
            />
            {resetForm.formState.errors.newPassword && (
              <p className="mt-1 text-sm text-danger">
                {resetForm.formState.errors.newPassword.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="button-primary mt-4 w-full"
            disabled={loading}
          >
            {loading ? "Đang đổi mật khẩu..." : "Xác nhận thay đổi mật khẩu"}
          </button>
          <button
            type="button"
            className="mt-3 text-sm underline"
            disabled={loading}
            onClick={() => {
              resetForm.reset();
              setIsCodeSent(false);
            }}
          >
            Gửi lại mã hoặc đổi email
          </button>
        </form>
      )}
    </div>
  );
};

export default ForgotPassword;
