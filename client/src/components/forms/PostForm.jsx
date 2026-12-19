import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { postCoverTypes, postSchema } from "../../schema";
import categoryStore from "../../store/categoryStore";
import TipTapEditor from "../common/TipTapEditor";
import { useEffect, useState } from "react";
import AIGeneratorModal from "./AIGeneratorModal";
import { Link } from "react-router";
import { Sparkles } from "lucide-react";
import api from "../../api/axios";

const PostForm = ({
  initialValues,
  onSubmit,
  isSubmitting,
  buttonText = "Lưu bài viết",
}) => {
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiAccess, setAiAccess] = useState(null);
  const [aiAccessError, setAiAccessError] = useState(false);
  const [eligibilityAttempt, setEligibilityAttempt] = useState(0);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/ai/eligibility", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setAiAccess(data.data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAiAccessError(true);
      });
    return () => controller.abort();
  }, [eligibilityAttempt]);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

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
        file: null,
        category: initialValues.category?._id ?? "",
      });
    }
  }, [initialValues, reset]);

  const handleApplyContent = (content) => {
    setValue("desc", content, { shouldDirty: true, shouldValidate: true });
  };

  return (
    <>
      {aiAccess?.eligible && (
        <button type="button" onClick={() => setIsAiOpen(true)} className="button-secondary mb-5 text-accent">
          <Sparkles size={16} aria-hidden="true" />
          Viết bằng AI
        </button>
      )}
      {aiAccess?.verified && !aiAccess.eligible && (
        <p className="mb-5 text-sm text-muted">Bạn cần {aiAccess.cost} coin để viết bằng AI. Hiện có {aiAccess.balance} coin.</p>
      )}
      {aiAccess && !aiAccess.verified && (
        <p className="mb-5 text-sm text-muted">
          <Link to="/verify-user" className="font-semibold text-accent underline">Xác minh tài khoản</Link> để tạo bài bằng AI.
        </p>
      )}
      {aiAccessError && (
        <p className="mb-5 text-sm text-muted">
          Không kiểm tra được quyền dùng AI.{" "}
          <button type="button" className="font-semibold text-accent underline" onClick={() => {
            setAiAccessError(false);
            setEligibilityAttempt((attempt) => attempt + 1);
          }}>Thử lại</button>
        </p>
      )}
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
          <p id="post-image-label" className="field-label">Ảnh bìa</p>
          <div className="field flex flex-wrap items-center gap-2">
            <input
              id="post-image"
              type="file"
              accept={postCoverTypes.join(",")}
              aria-labelledby="post-image-label post-image-action"
              aria-describedby={errors.file ? "post-image-error" : "post-image-status"}
              aria-invalid={Boolean(errors.file)}
              {...register("file", {
                onChange: (event) => {
                  const image = event.target.files[0];
                  setPreview(image && postCoverTypes.includes(image.type)
                    ? { url: URL.createObjectURL(image) }
                    : null);
                },
              })}
              className="peer sr-only"
            />
            <label id="post-image-action" htmlFor="post-image"
              className="button-secondary cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              Chọn ảnh
            </label>
            <span id="post-image-status" className="min-w-0 break-all text-sm text-muted" aria-live="polite">
              {file?.[0]?.name ?? "Chưa chọn ảnh"}
            </span>
          </div>
          {(preview || initialValues?.file?.url) && (
            <figure className="mt-3 overflow-hidden rounded-xl border border-line bg-soft">
              <img
                src={preview?.url ?? initialValues.file.url}
                alt={preview ? "Xem trước ảnh bìa đã chọn" : "Ảnh bìa hiện tại"}
                className="mx-auto max-h-64 max-w-full object-contain"
              />
              {!preview && <figcaption className="px-3 py-2 text-sm text-muted">Ảnh bìa hiện tại</figcaption>}
            </figure>
          )}
          {file?.length > 0 && (
            <button
              type="button"
              onClick={() => {
                resetField("file");
                setPreview(null);
              }}
              className="button-secondary mt-2"
            >
              Bỏ ảnh đã chọn
            </button>
          )}
          {errors.file && (
            <p id="post-image-error" className="mt-1 text-sm text-danger">{errors.file.message}</p>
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

      {aiAccess?.eligible && <AIGeneratorModal
        isOpen={isAiOpen}
        cost={aiAccess.cost}
        onSettled={() => {
          setEligibilityAttempt((attempt) => attempt + 1);
          window.dispatchEvent(new Event("coin-balance-changed"));
        }}
        onClose={() => setIsAiOpen(false)}
        onApplyContent={handleApplyContent}
      />}
    </>
  );
};

export default PostForm;
