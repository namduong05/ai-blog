import PasswordField from "../../components/common/PasswordField";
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
  } = useForm({ resolver: zodResolver(SignUpSchema), defaultValues: { acceptPolicies: false } });

  const onSubmit = async (data) => {
    const reqBody = {
      name: data.name,
      email: data.email,
      password: data.password,
      acceptPolicies: data.acceptPolicies,
    };

    try {
      const response = await signUp(reqBody);
      toast.success(response.message);
      navigate("/signin");
    } catch {
      toast.error(error || "Không thể đăng ký. Vui lòng thử lại.");
    }
  };

  return (
    <div className="auth-panel">
      <h1 className="auth-title">
        Đăng ký
      </h1>
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label className="field-label" htmlFor="signup-name">Họ & Tên</label>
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
        <PasswordField id="signup-password" label="Mật khẩu" autoComplete="new-password"
          registration={register("password")} error={errors.password?.message} />
        <PasswordField id="signup-confirmPassword" label="Nhập lại mật khẩu" autoComplete="new-password"
          registration={register("confirmPassword")} error={errors.confirmPassword?.message} />
        <div className="mt-4 text-sm">
          <div className="flex items-start gap-2">
            <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-accent" required
              id="signup-accept-policies"
              aria-labelledby="signup-policy-label"
              aria-invalid={Boolean(errors.acceptPolicies)}
              aria-describedby={errors.acceptPolicies ? "signup-policies-error" : undefined}
              {...register("acceptPolicies")} />
            <span id="signup-policy-label">
              <label htmlFor="signup-accept-policies">Tôi đã đọc và đồng ý với </label>
              <Link className="font-semibold text-accent underline" to="/chinh-sach" target="_blank" rel="noopener noreferrer">Chính sách sử dụng</Link>
              {" và "}
              <Link className="font-semibold text-accent underline" to="/tieu-chuan-cong-dong" target="_blank" rel="noopener noreferrer">Tiêu chuẩn cộng đồng</Link>.
            </span>
          </div>
          {errors.acceptPolicies && <p id="signup-policies-error" role="alert" className="mt-1 text-danger">{errors.acceptPolicies.message}</p>}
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
