import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ArrowLeft, Heart, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import api from "../../api/axios";
import Avatar from "../../components/common/Avatar";
import postStore from "../../store/postStore";
import authStore from "../../store/authStore";
import { usePost } from "../../hooks/usePost";
import PostLoadState from "../../components/common/PostLoadState";
import { formatDateVN } from "../../utils/formatDateVN";
import { toast } from "sonner";
import DOMPurify from "isomorphic-dompurify";
import PostReportForm from "./PostReportForm";

function LikeButton({ post, liked }) {
  const [reaction, setReaction] = useState({ liked, likeCount: post.likeCount ?? 0 });
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      const { data } = await api[reaction.liked ? "delete" : "put"](`/post/${post._id}/like`);
      setReaction(data);
    } catch (error) {
      toast.error(error.response?.data?.message ?? "Không thể cập nhật lượt thích.");
    } finally { setBusy(false); }
  }
  return (
    <button type="button" className="button-secondary" disabled={busy} aria-pressed={reaction.liked} onClick={toggle}>
      <Heart size={17} fill={reaction.liked ? "currentColor" : "none"} aria-hidden="true" />
      {reaction.liked ? "Bỏ thích" : "Thích"} · {reaction.likeCount}
    </button>
  );
}

export default function DetailPost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const backTo = state?.postList === "/posts" ? "/posts" : "/";
  const backLabel = backTo === "/" ? "Về trang chủ" : "Về bài viết của tôi";
  const user = authStore((state) => state.user);
  const deletePost = postStore((state) => state.deletePost);
  const loading = postStore((state) => state.loading);
  const { post, liked, error, missing, retry } = usePost(id);

  const handleDelete = async () => {
    if (!confirm("Bạn có muốn xóa bài viết này không?")) return;
    try {
      await deletePost(id);
      toast.success("Đã xóa bài viết.");
      navigate(backTo);
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể xóa bài viết.");
    }
  };

  if (!post) return <PostLoadState error={error} missing={missing} retry={retry} backTo={backTo} backLabel={backLabel} />;
  const mine = user?._id === post.updatedBy?._id;

  return (
    <article className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <Link to={backTo} className="button-secondary"><ArrowLeft size={16} aria-hidden="true" /> {backLabel}</Link>
        <div className="flex flex-wrap gap-2">
          {!post.moderationHidden && <LikeButton key={post._id} post={post} liked={liked} />}
          {mine && !post.moderationHidden && (
            <Link to={"/posts/update-post/" + post._id} className="button-secondary">
              <Pencil size={16} aria-hidden="true" /> Sửa bài
            </Link>
          )}
          {(mine || user?.role === 1) && !post.moderationHidden && (
            <button type="button" className="button-danger" onClick={handleDelete} disabled={loading}>
              <Trash2 size={16} aria-hidden="true" /> Xóa bài
            </button>
          )}
        </div>
      </div>
      {post.moderationHidden && (
        <p className="surface mb-4 p-4" role="status">Bài viết đang bị ẩn. {post.moderationReason}</p>
      )}
      {!mine && !post.moderationHidden && (
        <PostReportForm key={post._id} postId={post._id} verified={user?.isVerified} />
      )}

      <div className="surface overflow-hidden">
        {post.file?.url && (
          <img className="aspect-[2/1] w-full object-cover" src={post.file.url} alt="" />
        )}
        <div className="px-5 py-7 sm:px-10 sm:py-10">
          <header className="mx-auto max-w-[68ch] border-b border-line pb-5">
            {post.category?.title && <p className="mb-2 text-sm font-semibold text-accent">{post.category.title}</p>}
            <h1 className="page-title wrap-break-word">{post.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
              {post.updatedBy?.name && <Link className="inline-flex items-center gap-2 underline" to={mine ? "/profile" : `/people/${post.updatedBy._id}`}>
                <Avatar name={post.updatedBy.name} url={post.updatedBy.profilePic?.url} className="size-7" />
                {post.updatedBy.name}
              </Link>}
              {post.createdAt && <time dateTime={post.createdAt}>{formatDateVN(post.createdAt)}</time>}
            </div>
          </header>
          <div className="reading-content mx-auto mt-6 max-w-[68ch]" dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(post.desc || ""),
          }} />
        </div>
      </div>
    </article>
  );
}
