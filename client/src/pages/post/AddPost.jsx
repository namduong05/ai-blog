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
    <div className="w-full">
      <button
        onClick={() => navigate(-1)}
        className="bg-gray-300  rounded-xl p-2 m-2 hover:bg-gray-400 cursor-pointer"
      >
        Trở lại
      </button>
      <div className="m-10">
        <h1 className="text-3xl font-bold mb-4 text-center">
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
