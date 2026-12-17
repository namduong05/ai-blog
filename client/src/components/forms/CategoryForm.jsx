import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categorySchema } from "../../schema";
import categoryStore from "../../store/categoryStore";
import { toast } from "sonner";
import { useNavigate } from "react-router";
import { useEffect } from "react";

const CategoryForm = ({ formData }) => {
  const createCategory = categoryStore((state) => state.createCategory);
  const updateCategory = categoryStore((state) => state.updateCategory);
  const loading = categoryStore((state) => state.loading);

  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      title: "",
      desc: "",
    },
  });

  useEffect(() => {
    if (formData) {
      reset({
        title: formData.title,
        desc: formData.desc,
      });
    }
  }, [formData, reset]);

  const onSubmit = async (data) => {
    const reqBody = {
      title: data.title,
      desc: data.desc,
    };

    if (formData) {
      try {
        const response = await updateCategory(formData._id, reqBody);
        toast.success(response?.message || "Cập nhật thể loại thành công!");
        navigate("/categories");
      } catch (err) {
        toast.error(err.response?.data?.message || "Có lỗi khi cập nhật thể loại!");
      }
    } else {
      try {
        const response = await createCategory(reqBody);
        toast.success(response?.message || "Thêm thể loại thành công!");
        navigate("/categories");
      } catch (err) {
        toast.error(err.response?.data?.message || "Có lỗi khi thêm thể loại!");
      }
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <div>
        <label className="field-label" htmlFor="categoryform-title">Tiêu đề</label>
        <input id="categoryform-title"
          type="text"
          className="field"
          placeholder="VD: Technology"
          {...register("title")}
        />
        {errors.title && (
          <p className="mt-1 text-sm text-danger">{errors.title.message}</p>
        )}
      </div>

      <div>
        <label className="field-label" htmlFor="categoryform-desc">Mô tả:</label>
        <textarea id="categoryform-desc"
          {...register("desc")}
          placeholder="Description"
          className="field"
        />
        {errors.desc && (
          <p className="mt-1 text-sm text-danger">{errors.desc.message}</p>
        )}
      </div>
      <button
        type="submit"
        className="button-primary mt-5 w-full sm:w-auto"
        disabled={loading}
      >
        {loading
          ? formData
            ? "Đang cập nhật..."
            : "Đang thêm..."
          : formData
            ? "Cập nhật"
            : "Thêm"}
      </button>
    </form>
  );
};

export default CategoryForm;
