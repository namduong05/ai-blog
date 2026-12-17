import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SignUpSchema } from "../../schema";
import authStore from "../../store/authStore";
import { useNavigate } from "react-router";
import { toast } from "sonner";

const SignUp = () => {
  const signUp = authStore((state) => state.signUp);
  const loading = authStore((state) => state.loading);
  const error = authStore((state) => state.error);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(SignUpSchema) });

  const onSubmit = async (data) => {
    const reqBody = {
      name: data.name,
      email: data.email,
      password: data.password,
    };

    try {
      const response = await signUp(reqBody);
      toast.success(response.message);
      navigate("/signin");
    } catch {
      toast.error(error || "Sign up failed");
    }
  };

  return (
    <div className="auth-panel">
      <h1 className="auth-title">
        Đăng ký
      </h1>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label className="field-label" htmlFor="signup-name">Tên</label>
          <input id="signup-name"
            type="text"
            className="field"
            placeholder="VD: Nam"
            {...register("name")}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-danger">{errors.name.message}</p>
          )}
        </div>
        <div>
          <label className="field-label" htmlFor="signup-email">Email</label>
          <input id="signup-email"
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
          <label className="field-label" htmlFor="signup-password">Mật khẩu</label>
          <input id="signup-password"
            type="password"
            className="field"
            autoComplete="new-password"
            {...register("password")}
          />
          {errors.password && (
            <p className="mt-1 text-sm text-danger">
              {errors.password.message}
            </p>
          )}
        </div>
        <div>
          <label className="field-label" htmlFor="signup-confirmPassword">Nhập lại mật khẩu</label>
          <input id="signup-confirmPassword"
            type="password"
            className="field"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-danger">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
        <button
          type="submit"
          className="button-primary mt-5 w-full"
          disabled={loading}
        >
          {loading ? "Đang đăng ký..." : "Đăng ký"}
        </button>
      </form>

      <div className="mt-5 text-sm text-muted">
        Bạn đã có tài khoản?{" "}
        <Link to="/signin" className="font-semibold text-accent underline underline-offset-4">
          Đăng nhập ngay
        </Link>
      </div>
    </div>
  );
};

export default SignUp;
