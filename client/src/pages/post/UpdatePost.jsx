import { useNavigate } from "react-router";
import PostForm from "../../components/forms/PostForm";
import { usePost } from "../../hooks/usePost";
import PostLoadState from "../../components/common/PostLoadState";
import { useParams } from "react-router";
import { toast } from "sonner";
import postStore from "../../store/postStore";

const UpdatePost = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const updatePost = postStore((state) => state.updatePost);
  const loading = postStore((state) => state.loading);

  const { post, error, missing, retry } = usePost(id);

  const handleSubmit = async (data) => {
    try {
      await updatePost(post._id, data, post.file?._id);
      toast.success("Cập nhật bài viết thành công!");
      navigate("/posts", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Có lỗi khi cập nhật bài viết!");
    }
  };

  if (!post) return <PostLoadState error={error} missing={missing} retry={retry} />;

  return (
    <div className="page-editor">
      <button
        onClick={() => navigate(-1)}
        className="button-secondary mb-4 mr-2"
      >
        Trở lại
      </button>
      <div className="form-panel">
        <h1 className="page-title mb-5">
          Cập nhật bài viết
        </h1>
        <PostForm
          key={post._id}
          initialValues={post}
          onSubmit={handleSubmit}
          isSubmitting={loading}
          buttonText="Cập nhật bài viết"
        />
      </div>
    </div>
  );
};

export default UpdatePost;
