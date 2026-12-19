import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { Camera, LoaderCircle, Pencil } from "lucide-react";
import { toast } from "sonner";
import Avatar from "../../components/common/Avatar";
import api from "../../api/axios";
import authStore from "../../store/authStore";
import { isSocialUrl, socialLabels } from "../../utils/profileFields";

export function ProfilePanel({ id, own, editing, onEdit }) {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const current = result?.id === id && result.revision === revision ? result : null;
  const reload = () => setRevision((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/people/${id}`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ id, revision, data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ id, revision, failed: true }); });
    return () => controller.abort();
  }, [id, revision]);

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error("Chọn ảnh JPEG, PNG, GIF hoặc WebP không quá 5 MB.");
      return;
    }
    setBusy(true);
    let fileId;
    try {
      const image = new FormData();
      image.append("image", file);
      ({ data: { fileId } } = await api.post("/file/upload", image));
      await api.patch("/people/me/avatar", { fileId });
      toast.success("Đã cập nhật ảnh đại diện.");
      reload();
    } catch (error) {
      if (fileId && error.response?.status && error.response.status < 500) {
        await api.delete("/file/delete", { data: { fileId } }).catch(() => {});
      }
      toast.error(error.response?.data?.message ?? "Không thể cập nhật ảnh đại diện.");
    } finally { setBusy(false); }
  }

  async function toggleFollow() {
    setBusy(true);
    try {
      await api[current.data.followed ? "delete" : "put"](`/people/${id}/follow`);
      reload();
    } catch (error) {
      toast.error(error.response?.data?.message ?? "Không thể cập nhật theo dõi.");
    } finally { setBusy(false); }
  }

  if (!current) return <p role="status">Đang tải trang cá nhân…</p>;
  if (current.failed) return <p role="alert">Không tải được trang cá nhân. <button className="button-secondary" onClick={reload}>Thử lại</button></p>;
  const { user, followers, following, followed, posts, recentFollowers, recentFollowing } = current.data;
  return (
    <section className="surface mb-5 p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative mr-2 shrink-0">
          <Avatar name={user.name} url={user.profilePic?.url} className="size-20 text-3xl" />
          {own && (
            <label className="icon-button absolute -right-2 bottom-0 size-8 min-h-0 cursor-pointer shadow-sm focus-within:outline"
              title="Đổi ảnh đại diện">
              <input type="file" className="sr-only" accept="image/jpeg,image/png,image/gif,image/webp"
                aria-label="Đổi ảnh đại diện" disabled={busy} onChange={upload} />
              {busy ? <LoaderCircle size={15} className="motion-safe:animate-spin" aria-hidden="true" />
                : <Camera size={15} aria-hidden="true" />}
            </label>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="page-title wrap-break-word">{user.name}</h1>
          <p className="mt-2 text-sm text-muted">{followers} người theo dõi · Đang theo dõi {following}</p>
        </div>
        {own ? (
          <button type="button" className="button-secondary ml-auto" aria-haspopup="dialog" aria-expanded={editing} onClick={onEdit}>
            <Pencil size={15} aria-hidden="true" /> Sửa thông tin
          </button>
        ) : <button className={followed ? "button-secondary" : "button-primary"} aria-pressed={followed} disabled={busy}
          onClick={toggleFollow}>{followed ? "Bỏ theo dõi" : "Theo dõi"}</button>}
      </div>
      {user.bio && <p className="mt-4 whitespace-pre-wrap wrap-break-word">{user.bio}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.entries(socialLabels).map(([key, label]) => {
          const url = user.socialLinks?.[key];
          return url && isSocialUrl(url) ? <a key={key} className="button-secondary" href={url} target="_blank" rel="noopener noreferrer">{label}</a> : null;
        })}
      </div>
      {[["Người theo dõi gần đây", recentFollowers], ["Đang theo dõi gần đây", recentFollowing]].map(([label, people]) => people.length > 0 && (
        <details key={label} className="mt-4">
          <summary className="cursor-pointer font-semibold">{label}</summary>
          <ul className="mt-2 flex flex-wrap gap-2">
            {people.map((person) => <li key={person._id}><Link className="button-secondary" to={`/people/${person._id}`}>{person.name}</Link></li>)}
          </ul>
        </details>
      ))}
      <h2 className="section-title mt-5">Bài viết gần đây</h2>
      {posts.length === 0 && <p className="mt-2 text-muted">Chưa có bài viết.</p>}
      <ul className="mt-2 space-y-2">
        {posts.map((post) => <li key={post._id}><Link className="underline wrap-break-word" to={`/posts/${post._id}`}>{post.title}</Link></li>)}
      </ul>
    </section>
  );
}

export default function PeopleProfile() {
  const { id } = useParams();
  const own = authStore((state) => state.user?._id === id.toLowerCase());
  if (own) return <Navigate to="/profile" replace />;
  return <div className="mx-auto max-w-2xl"><ProfilePanel key={id} id={id} /></div>;
}
