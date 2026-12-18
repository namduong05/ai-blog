import PasswordField from "../../components/common/PasswordField";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordSchema } from "../../schema";
import { useNavigate } from "react-router";
import authStore from "../../store/authStore";
import { toast } from "sonner";

const ChangePassword = () => {
  const navigate = useNavigate();

  const changePassword = authStore((state) => state.changePassword);
  const loading = authStore((state) => state.loading);
  const error = authStore((state) => state.error);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
  });

  const onSubmit = async (data) => {
    const reqBody = {
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    };

    try {
      const response = await changePassword(reqBody);
      toast.success(response?.message || "Đã đổi mật khẩu.");
      reset({
        currentPassword: "",
        newPassword: "",
      });
    } catch {
      toast.error(error || "Không thể đổi mật khẩu. Vui lòng thử lại.");
    }
  };
  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate("/")}
        className="button-secondary mb-4 mr-2"
      >
        Trở lại
      </button>
      <button
        onClick={() => navigate("/profile")}
        className="button-secondary mb-4 mr-2"
      >
        Trang cá nhân
      </button>
      <div className="form-panel">
        <h1 className="page-title mb-5">Đổi mật khẩu</h1>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <PasswordField id="changepassword-currentPassword" label="Mật khẩu hiện tại" autoComplete="current-password"
            registration={register("currentPassword")} error={errors.currentPassword?.message} />
          <PasswordField id="changepassword-newPassword" label="Mật khẩu mới" autoComplete="new-password"
            registration={register("newPassword")} error={errors.newPassword?.message} />
          <button
            type="submit"
            className="button-primary mt-5 w-full"
            disabled={loading}
          >
            {loading ? "Đang đổi mật khẩu..." : "Đổi mật khẩu"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChangePassword;
