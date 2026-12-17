import { useNavigate } from "react-router";
import PostForm from "../../components/forms/PostForm";
import { toast } from "sonner";
import postStore from "../../store/postStore";

const AddPost = () => {
  const navigate = useNavigate();

  const createPost = postStore((state) => state.createPost);
  const loading = postStore((state) => state.loading);

  const handleSubmit = async (data) => {
    try {
      await createPost(data);
      toast.success("Đăng bài thành công!");
      navigate("/posts");
    } catch (err) {
      toast.error(err.response?.data?.message || "Có lỗi khi đăng bài!");
    }
  };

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
          Viết bài đăng mới
        </h1>
        <PostForm
          onSubmit={handleSubmit}
          isSubmitting={loading}
          buttonText="Tạo bài viết"
        />
      </div>
    </div>
  );
};

export default AddPost;
