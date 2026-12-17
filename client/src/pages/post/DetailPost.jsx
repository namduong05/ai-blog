import { useNavigate, useParams } from "react-router";
import postStore from "../../store/postStore";
import authStore from "../../store/authStore";
import { usePost } from "../../hooks/usePost";
import PostLoadState from "../../components/common/PostLoadState";
import { formatDateVN } from "../../utils/formatDateVN";
import { toast } from "sonner";
import DOMPurify from "isomorphic-dompurify";

const DetailPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = authStore((state) => state.user);

  const deletePost = postStore((state) => state.deletePost);
  const loading = postStore((state) => state.loading);

  const { post, error, missing, retry } = usePost(id);

  const handleDelete = async (id) => {
    if (confirm("Are you sure you want to delete it?")) {
      try {
        const response = await deletePost(id);
        toast.success(response?.message || "Delete success!");
        navigate("/posts");
      } catch (err) {
        toast.error(err.response?.data?.message || "Delete failed!!!");
      }
    }
  };

  if (!post) return <PostLoadState error={error} missing={missing} retry={retry} />;

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="bg-gray-300  rounded-xl p-2 m-2 hover:bg-gray-400 cursor-pointer"
      >
        Trở lại
      </button>
      {user._id === post.updatedBy?._id && (
        <>
          <button
            onClick={() => navigate(`/posts/update-post/${post._id}`)}
            className="bg-gray-300 hover:bg-gray-400 rounded-xl p-2 mt-2 mr-2"
          >
            Cập nhật bài viết
          </button>
          <button
            onClick={() => handleDelete(post._id)}
            disabled={loading}
            className="bg-gray-300 hover:bg-gray-400 rounded-xl p-2 mt-2"
          >
            Xóa bài viết
          </button>
        </>
      )}

      <div className="w-3/4 mx-auto">
        <h2 className="text-3xl text-center font-bold">{post.title}</h2>
        <div className="mb-4">
          <p>
            <strong>Mục: </strong> {post.category?.title}
          </p>
          <p>
            <strong>Thời gian: </strong> {formatDateVN(post.createdAt)}
          </p>
          {user._id !== post.updatedBy?._id && (
            <p>
              <strong>Tác giả:</strong> {post.updatedBy?.name}
            </p>
          )}
        </div>

        <hr />

        {post.file?.url && (
          <img
            className="w-full h-136 object-cover rounded-lg my-4"
            src={post.file?.url}
            alt={post.title}
          />
        )}
        <div
          className="prose max-w-none text-gray-800"
          dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(post?.desc),
          }}
        />

      </div>
    </div>
  );
};

export default DetailPost;
