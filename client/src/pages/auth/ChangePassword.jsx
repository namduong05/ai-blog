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
      toast.success(response?.message || "Password changed successfully.");
      reset({
        currentPassword: "",
        newPassword: "",
      });
    } catch {
      toast.error(error || "Password change failed.");
    }
  };
  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate(-1)}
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
        <form onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="field-label" htmlFor="changepassword-currentPassword">Mật khẩu hiện tại</label>
            <input id="changepassword-currentPassword"
              type="password"
              className="field"
              placeholder="**********"
              {...register("currentPassword")}
            />
            {errors.currentPassword && (
              <p className="mt-1 text-sm text-danger">
                {errors.currentPassword.message}
              </p>
            )}
          </div>
          <div>
            <label className="field-label" htmlFor="changepassword-newPassword">Mật khẩu mới:</label>
            <input id="changepassword-newPassword"
              type="password"
              className="field"
              placeholder="**********"
              {...register("newPassword")}
            />
            {errors.newPassword && (
              <p className="mt-1 text-sm text-danger">
                {errors.newPassword.message}
              </p>
            )}
          </div>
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
