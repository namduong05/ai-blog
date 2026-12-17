import { SignInSchema } from "../../schema";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import authStore from "../../store/authStore";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const SignIn = () => {
  const signIn = authStore((state) => state.signIn);
  const loading = authStore((state) => state.loading);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(SignInSchema) });

  const onSubmit = async (data) => {
    const reqBody = {
      email: data.email,
      password: data.password,
    };

    try {
      await signIn(reqBody);
      toast.success("Đã đăng nhập.");
      navigate("/");
    } catch (error) {
      toast.error(error.response?.status === 400 ? "Email hoặc mật khẩu chưa đúng." : "Chưa thể đăng nhập. Vui lòng thử lại.");
    }
  };

  return (
    <div className="auth-panel">
      <h1 className="auth-title">Đăng nhập</h1>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label className="field-label" htmlFor="signin-email">Email</label>
          <input id="signin-email"
            type="email"
            autoComplete="email"
            className="field"
            placeholder="email@example.com"
            {...register("email")}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-danger">
              {errors.email.message}
            </p>
          )}
        </div>
        <div>
          <label className="field-label" htmlFor="signin-password">Mật khẩu</label>
          <div className="relative">
            <input id="signin-password"
              type={showPassword ? "text" : "password"}
              className="field pr-12"
              autoComplete="current-password"
              {...register("password")}
            />
            <button type="button" className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-soft"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((visible) => !visible)}>
              {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-sm text-danger">
              {errors.password.message}
            </p>
          )}
        </div>

        <Link to="/forgot-password" className="mt-3 inline-block text-sm font-semibold text-accent underline underline-offset-4">
          Quên mật khẩu?
        </Link>

        <button
          type="submit"
          className="button-primary mt-5 w-full"
          disabled={loading}
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>

      <div className="mt-5 text-sm text-muted">
        Bạn chưa có tài khoản?{" "}
        <Link to="/signup" className="font-semibold text-accent underline underline-offset-4">
          Đăng ký ngay
        </Link>
      </div>
    </div>
  );
};

export default SignIn;
