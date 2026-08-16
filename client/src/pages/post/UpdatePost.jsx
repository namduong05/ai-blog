import { useNavigate } from "react-router";
import PostForm from "../../components/forms/PostForm";
import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import postStore from "../../store/postStore";

const UpdatePost = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const getPostById = postStore((state) => state.getPostById);
  const updatePost = postStore((state) => state.updatePost);
  const loading = postStore((state) => state.loading);

  const [post, setPost] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await getPostById(id);
        setPost(response?.post);
      } catch (err) {
        toast.error("Lấy dữ liệu thất bại!");
      }
    };
    fetchData();
  }, [id]);

  const handleSubmit = async (data) => {
    try {
      const response = await updatePost(
        post._id,
        data,
        post.file?._id,
        post.file?.imageId,
      );
      toast.success("Cập nhật bài viết thành công!");
      navigate(`/posts/${post._id}`);
    } catch (err) {
      toast.error("Có lỗi khi cập nhật bài viết!");
    }
  };

  if (!post) {
    return (
      <div className="w-full flex justify-center items-center h-[80vh]">
        <h1 className="text-3xl font-bold mb-4 text-center">
          Đang tải dữ liệu bài viết...
        </h1>
      </div>
    );
  }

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
          initialValues={post ?? {}}
          onSubmit={handleSubmit}
          isSubmitting={loading}
          buttonText="Cập nhật bài viết"
        />
      </div>
    </div>
  );
};

export default UpdatePost;
