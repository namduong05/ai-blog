import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema } from "../../schema";
import { useNavigate } from "react-router";
import authStore from "../../store/authStore";
import { toast } from "sonner";
import { ProfilePanel } from "./PeopleProfile";

const Profile = () => {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);

  const user = authStore((state) => state.user);
  const clearSession = authStore((state) => state.clearSession);
  const changeProfile = authStore((state) => state.changeProfile);
  const loading = authStore((state) => state.loading);
  const error = authStore((state) => state.error);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    reset({
      name: user.name || "",
      email: user.email || "",
    });
  }, [reset, user]);

  const onSubmit = async (data) => {
    const reqBody = {
      name: data.name,
      email: data.email,
    };

    try {
      const response = await changeProfile(reqBody);
      toast.success(response?.message || "Đã cập nhật thông tin cá nhân.");
      setEditing(false);
      if (user.email !== data.email) {
        toast.info("Email đã thay đổi. Vui lòng đăng nhập lại.");
        clearSession();
      }
    } catch {
      toast.error(error || "Không thể cập nhật thông tin cá nhân. Vui lòng thử lại.");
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
      {!user.isVerified && (
        <button
          onClick={() => navigate("/verify-user")}
          className="button-secondary mb-4 mr-2"
        >
          Xác minh người dùng
        </button>
      )}
      <button
        onClick={() => navigate("/change-password")}
        className="button-secondary mb-4 mr-2"
      >
        Đổi mật khẩu
      </button>
      <ProfilePanel key={user.name} id={user._id} own editing={editing} onEdit={() => setEditing((value) => !value)} />
      {editing && <div className="form-panel" id="profile-settings">
        <h2 className="section-title mb-5">Thông tin tài khoản</h2>
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="field-label" htmlFor="profile-name">Tên</label>
            <input id="profile-name"
              type="text"
              className="field"
              placeholder="VD: Nam"
              {...register("name")}
              disabled={user.role === 1}
            />
            {errors.name && (
              <p className="mt-1 text-sm text-danger">{errors.name.message}</p>
            )}
          </div>
          <div>
            <label className="field-label" htmlFor="profile-email">Email</label>
            <input id="profile-email"
              type="email"
              className="field"
              placeholder="email@example.com"
              {...register("email")}
              disabled={user.role === 1}
            />
            {errors.email && (
              <p className="mt-1 text-sm text-danger">
                {errors.email.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="button-primary mt-5 w-full"
            disabled={loading || user.role === 1}
          >
            {loading ? "Đang cập nhật thông tin..." : "Cập nhật"}
          </button>
        </form>
      </div>}
    </div>
  );
};

export default Profile;
