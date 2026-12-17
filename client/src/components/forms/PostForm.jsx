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
        className="bg-purple-600 text-white px-3 py-1.5 my-3 rounded-lg text-sm flex justify-between items-center hover:bg-purple-700"
      >
        ✨ Viết bằng AI
      </button>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div>
          <input
            type="text"
            className="border border-gray-300 rounded px-3 py-2 w-full bg-white outline-[#884413]"
            placeholder="Nhập tiêu đề bài viết của bạn..."
            {...register("title")}
          />
          {errors.title && (
            <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
          )}
        </div>

        <div className="mt-4">
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            {...register("file")}
            className="border border-gray-300 rounded px-3 py-2 w-full bg-white outline-[#884413]"
          />
          {file && file.length > 0 && (
            <button
              type="button"
              onClick={() => resetField("file")}
              className="bg-red-500 hover:bg-red-600 text-white mt-2 border border-red-500 p-1 rounded-sm cursor-pointer"
            >
              Xóa tệp
            </button>
          )}
          {errors.file && (
            <p className="text-red-500 text-sm mt-1">{errors.file.message}</p>
          )}
        </div>
        <div className="mt-4">
          <select
            name="category"
            {...register("category")}
            className="border border-gray-300 rounded px-3 py-2 w-full bg-white outline-[#884413]"
          >
            <option value="">-- Chọn mục --</option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>
                {category.title}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="text-red-500 text-sm mt-1">
              {errors.category.message}
            </p>
          )}
        </div>

        <div className="mt-4">
          {errors.desc && (
            <p className="text-red-500 text-sm mt-1">{errors.desc.message}</p>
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
          className="bg-[#884413] text-white rounded-xl p-2 mt-2 w-full hover:opacity-85 cursor-pointer"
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
