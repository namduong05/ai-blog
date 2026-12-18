import { useNavigate } from "react-router";
import CategoryForm from "../../components/forms/CategoryForm";

const AddCategory = () => {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate(-1)}
        className="button-secondary mb-4"
      >
        Trở lại
      </button>
      <div className="form-panel">
        <h1 className="page-title mb-5">Thêm danh mục</h1>
        <CategoryForm formData={null} />
      </div>
    </div>
  );
};

export default AddCategory;
