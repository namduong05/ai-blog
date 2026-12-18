import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import postStore from "../../store/postStore";
import authStore from "../../store/authStore";
import { usePost } from "../../hooks/usePost";
import PostLoadState from "../../components/common/PostLoadState";
import { formatDateVN } from "../../utils/formatDateVN";
import { toast } from "sonner";
import DOMPurify from "isomorphic-dompurify";
import PostReportForm from "./PostReportForm";

export default function DetailPost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = authStore((state) => state.user);
  const deletePost = postStore((state) => state.deletePost);
  const loading = postStore((state) => state.loading);
  const { post, error, missing, retry } = usePost(id);

  const handleDelete = async () => {
    if (!confirm("Bạn có muốn xóa bài viết này không?")) return;
    try {
      await deletePost(id);
      toast.success("Đã xóa bài viết.");
      navigate("/posts");
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể xóa bài viết.");
    }
  };

  if (!post) return <PostLoadState error={error} missing={missing} retry={retry} />;
  const mine = user?._id === post.updatedBy?._id;

  return (
    <article className="mx-auto max-w-4xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <Link to="/posts" className="button-secondary"><ArrowLeft size={16} aria-hidden="true" /> Danh sách bài viết</Link>
        <div className="flex flex-wrap gap-2">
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
            <div className="mt-3 flex flex-wrap gap-2 text-sm text-muted">
              {post.updatedBy?.name && <><span>{post.updatedBy.name}</span><span aria-hidden="true">·</span></>}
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
