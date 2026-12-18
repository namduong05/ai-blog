import { useNavigate } from "react-router";
import CategoryForm from "../../components/forms/CategoryForm";
import categoryStore from "../../store/categoryStore";
import { useParams } from "react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";

const UpdateCategory = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const getCategoryById = categoryStore((state) => state.getCategoryById);

  const [category, setCategory] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await getCategoryById(id);
        setCategory(response?.category);
      } catch (err) {
        toast.error(err.response?.data?.message || "Không thể tải danh mục.");
      }
    };
    fetchData();
  }, [id, getCategoryById]);

  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate(-1)}
        className="button-secondary mb-4 mr-2"
      >
        Trở lại
      </button>
      <div className="form-panel">
        <h1 className="page-title mb-5">
          Cập nhật thể loại
        </h1>
        <CategoryForm formData={category} />
      </div>
    </div>
  );
};

export default UpdateCategory;
