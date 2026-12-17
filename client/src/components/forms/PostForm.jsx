import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { postSchema } from "../../schema";
import categoryStore from "../../store/categoryStore";
import TipTapEditor from "../common/TipTapEditor";
import { useEffect, useState } from "react";
import AIGeneratorModal from "./AIGeneratorModal";

const PostForm = ({
  initialValues,
  onSubmit,
  isSubmitting,
  buttonText = "Lưu bài viết",
}) => {
  const [isAiOpen, setIsAiOpen] = useState(false);

  const categories = categoryStore((state) => state.options);
  const getAllCategories = categoryStore((state) => state.getAllCategories);
  useEffect(() => {
    const controller = new AbortController();
    getAllCategories(controller.signal).catch((error) => {
      if (!controller.signal.aborted) console.error("Không tải được danh mục:", error.code);
    });
    return () => controller.abort();
  }, [getAllCategories]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    resetField,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: "",
      desc: "",
      file: null,
      category: "",
    },
  });

  const file = useWatch({ control, name: "file" });

  useEffect(() => {
    if (initialValues) {
      reset({
        title: initialValues.title,
        desc: initialValues.desc || "",
        category: initialValues.category?._id ?? "",
      });
    }
  }, [initialValues, reset]);

  const handleApplyContent = (content) => {
    setValue("desc", content, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsAiOpen(true)}
        className="button-secondary mb-5 text-accent"
      >
        ✨ Viết bằng AI
      </button>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label className="field-label" htmlFor="post-title">Tiêu đề</label>
          <input
            id="post-title"
            type="text"
            className="field"
            placeholder="Nhập tiêu đề bài viết…"
            {...register("title")}
          />
          {errors.title && (
            <p className="mt-1 text-sm text-danger">{errors.title.message}</p>
          )}
        </div>

        <div className="mt-4">
          <label className="field-label" htmlFor="post-image">Ảnh bìa</label>
          <input
            id="post-image"
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            {...register("file")}
            className="field"
          />
          {file && file.length > 0 && (
            <button
              type="button"
              onClick={() => resetField("file")}
              className="button-danger mt-2"
            >
              Xóa tệp
            </button>
          )}
          {errors.file && (
            <p className="mt-1 text-sm text-danger">{errors.file.message}</p>
          )}
        </div>
        <div className="mt-4">
          <label className="field-label" htmlFor="post-category">Danh mục</label>
          <select
            id="post-category"
            {...register("category")}
            className="field"
          >
            <option value="">Chọn danh mục</option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>
                {category.title}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-sm text-danger">
              {errors.category.message}
            </p>
          )}
        </div>

        <div className="mt-4">
          <p className="field-label">Nội dung</p>
          {errors.desc && (
            <p className="mt-1 text-sm text-danger">{errors.desc.message}</p>
          )}
          <Controller
            name="desc"
            control={control}
            render={({ field }) => (
              <TipTapEditor value={field.value} onChange={field.onChange} />
            )}
          />
        </div>

        <button
          type="submit"
          className="button-primary mt-5 w-full sm:w-auto"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Đang xử lý..." : buttonText}
        </button>
      </form>

      <AIGeneratorModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        onApplyContent={handleApplyContent}
      />
    </>
  );
};

export default PostForm;
