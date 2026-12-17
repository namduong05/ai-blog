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
      navigate(`/posts/${post._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Có lỗi khi cập nhật bài viết!");
    }
  };

  if (!post) return <PostLoadState error={error} missing={missing} retry={retry} />;

  return (
    <div className="w-full">
      <button
        onClick={() => navigate(-1)}
        className="bg-gray-300  rounded-xl p-2 m-2 hover:bg-gray-400 cursor-pointer"
      >
        Trở lại
      </button>
      <div className="m-10">
        <h1 className="text-3xl font-bold mb-4 text-center">
          Cập nhật bài viết
        </h1>
        <PostForm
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
