import { useNavigate } from "react-router";
import categoryStore from "../../store/categoryStore";
import { formatDateVN } from "../../utils/formatDateVN";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useDebounce } from "../../hooks/useDebounce";
import { useSlowRequest } from "../../hooks/useSlowRequest";
import { SquarePen, Trash } from "lucide-react";
import Pagination from "../../components/common/Pagination";
import SearchField from "../../components/common/SearchField";

const CategoryList = () => {
  const categories = categoryStore((state) => state.categories);
  const loading = categoryStore((state) => state.loading);
  const error = categoryStore((state) => state.error);
  const getCategories = categoryStore((state) => state.getCategories);
  const deleteCategory = categoryStore((state) => state.deleteCategory);
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");

  const debouncedSearch = useDebounce(search, 500);
  const pending = loading || search !== debouncedSearch;
  const { slow, track } = useSlowRequest();
  const locked = Boolean(result && slow);

  useEffect(() => {
    if (search !== debouncedSearch) return;

    const controller = new AbortController();
    const fetchData = async () => {
      try {
        const response = await track(
          () => getCategories(page, debouncedSearch, controller.signal),
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const pages = response.data.totalPages;
        setResult({ page, totalPages: pages });
        if (page > Math.max(1, pages)) setPage(Math.max(1, pages));
      } catch {
        // The store exposes request errors for the retry control below.
      }
    };
    fetchData();
    return () => controller.abort();
  }, [getCategories, page, search, debouncedSearch, reload, track]);


  const handleDelete = async (id) => {
    if (confirm("Bạn có muốn xóa danh mục này không?")) {
      try {
        const response = await deleteCategory(id);
        toast.success(response?.message || "Đã xóa danh mục.");
        setReload((value) => value + 1);
      } catch (err) {
        toast.error(err.response?.data?.message || "Không thể xóa danh mục.");
      }
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Danh mục</h1>
        <button type="button" className="button-primary" onClick={() => navigate("new-category")}>Thêm danh mục</button>
      </div>
      <SearchField value={search} pending={pending} label="Tìm danh mục" className="mb-4 max-w-sm"
        onChange={(value) => { setSearch(value); setPage(1); }} />

      <p role="status" className="sr-only">{pending ? "Đang tải danh mục…" : ""}</p>
      {error && !pending && (
        <p role="alert" className="mb-4">
          {error}{" "}
          <button type="button" className="underline" onClick={() => setReload((value) => value + 1)}>
            Thử lại
          </button>
        </p>
      )}

      <div className={locked ? "opacity-70" : undefined} inert={locked}>
        <div className="surface overflow-x-auto">
          <table className="min-w-[38rem]" aria-busy={pending}>
          <thead>
            <tr>
              <th>Tiêu đề</th>
              <th>Mô tả</th>
              <th>Ngày tạo</th>
              <th>Ngày cập nhật</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {!result && !error ? (
              <tr>
                <td colSpan={5} className="text-center">
                  Đang tải...
                </td>
              </tr>
            ) : error && !pending ? null : categories.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center">
                  Không có dữ liệu để hiển thị!
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <tr key={category._id}>
                  <td>{category.title}</td>
                  <td>{category.desc}</td>
                  <td>{formatDateVN(category.createdAt)}</td>
                  <td>{formatDateVN(category.updatedAt)}</td>
                  <td>
                    <button
                      onClick={() => navigate(`update-category/${category._id}`)}
                      className="button-secondary mr-2 mb-1"
                    >
                      <SquarePen size={15} aria-hidden="true" /> Sửa
                    </button>
                    <button
                      onClick={() => handleDelete(category._id)}
                      className="button-danger mb-1"
                    >
                      <Trash size={15} aria-hidden="true" /> Xóa
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          </table>
        </div>
        {result && (!error || pending) && (
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} disabled={pending} />
        )}
      </div>
    </div>
  );
};

export default CategoryList;
