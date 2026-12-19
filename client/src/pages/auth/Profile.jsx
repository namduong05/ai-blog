import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema } from "../../schema";
import { useNavigate } from "react-router";
import authStore from "../../store/authStore";
import { toast } from "sonner";
import { ProfilePanel } from "./PeopleProfile";
import Modal from "../../components/common/Modal";
import { socialLabels } from "../../utils/profileFields";

const Profile = () => {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [revision, setRevision] = useState(0);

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
      gender: user.gender || "",
      birthDate: user.birthDate || "",
      bio: user.bio || "",
      socialLinks: Object.fromEntries(Object.keys(socialLabels).map((key) => [key, user.socialLinks?.[key] ?? ""])),
    });
  }, [editing, reset, user]);

  const onSubmit = async (data) => {
    try {
      const response = await changeProfile({ ...data, email: user.isVerified ? user.email : data.email });
      toast.success(response?.message || "Đã cập nhật thông tin cá nhân.");
      setEditing(false);
      setRevision((value) => value + 1);
      if (response.data?.user?.email !== user.email) {
        toast.info("Email đã thay đổi. Vui lòng đăng nhập lại.");
        clearSession();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || error || "Không thể cập nhật thông tin cá nhân. Vui lòng thử lại.");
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
      <ProfilePanel key={revision} id={user._id} own editing={editing} onEdit={() => setEditing(true)} />
      {editing && <Modal title="Sửa thông tin" titleId="profile-settings" busy={loading} dismissible onClose={() => setEditing(false)}>
        <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="field-label" htmlFor="profile-name">Họ & Tên</label>
            <input id="profile-name"
              type="text"
              className="field"
              placeholder="VD: Nam"
              {...register("name")}
              maxLength={80}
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
              readOnly={user.isVerified}
            />
            {user.isVerified && <p className="mt-1 text-sm text-muted">Email đã xác minh và được khóa.</p>}
            {errors.email && (
              <p className="mt-1 text-sm text-danger">
                {errors.email.message}
              </p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="field-label">Giới tính
              <select className="field" {...register("gender")}>
                <option value="">Chưa cung cấp</option>
                <option value="female">Nữ</option>
                <option value="male">Nam</option>
                <option value="other">Khác</option>
              </select>
            </label>
            <label className="field-label">Ngày sinh
              <input className="field" type="date" max={new Date().toISOString().slice(0, 10)} {...register("birthDate")} />
            </label>
          </div>
          <label className="field-label">Giới thiệu
            <textarea className="field resize-y" rows={3} maxLength={500} {...register("bio")} />
          </label>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 font-semibold">Mạng xã hội</legend>
            {Object.entries(socialLabels).map(([key, label]) => (
              <label className="field-label" key={key}>{label}
                <input className="field" type="url" placeholder="https://…" maxLength={250} {...register(`socialLinks.${key}`)} />
                {errors.socialLinks?.[key] && <span className="text-danger">{errors.socialLinks[key].message}</span>}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" className="button-secondary" disabled={loading} onClick={() => setEditing(false)}>Hủy</button>
            <button type="submit" className="button-primary" disabled={loading}>{loading ? "Đang lưu…" : "Lưu thay đổi"}</button>
          </div>
        </form>
      </Modal>}
    </div>
  );
};

export default Profile;
