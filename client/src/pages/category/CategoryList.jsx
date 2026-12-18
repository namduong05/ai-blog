import { useNavigate } from "react-router";
import categoryStore from "../../store/categoryStore";
import { formatDateVN } from "../../utils/formatDateVN";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useDebounce } from "../../hooks/useDebounce";
import { Search, SquarePen, Trash } from "lucide-react";
import Pagination from "../../components/common/Pagination";

const CategoryList = () => {
  const categories = categoryStore((state) => state.categories);
  const loading = categoryStore((state) => state.loading);
  const error = categoryStore((state) => state.error);
  const getCategories = categoryStore((state) => state.getCategories);
  const deleteCategory = categoryStore((state) => state.deleteCategory);
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");

  const debouncedSearch = useDebounce(search, 500);

  useEffect(() => {
    if (search !== debouncedSearch) return;

    const controller = new AbortController();
    const fetchData = async () => {
      try {
        const response = await getCategories(page, debouncedSearch, controller.signal);
        if (controller.signal.aborted) return;
        const pages = response.data.totalPages;
        setTotalPages(pages);
        if (page > Math.max(1, pages)) setPage(Math.max(1, pages));
      } catch {
        // The store exposes request errors for the retry control below.
      }
    };
    fetchData();
    return () => controller.abort();
  }, [getCategories, page, search, debouncedSearch, reload]);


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
      <div className="relative mb-4 max-w-sm">
        <Search
          size={18} aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
        />
        <input
          type="text"
          className="field pl-10"
          aria-label="Tìm danh mục"
          placeholder="Tìm danh mục…"
          maxLength={100}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {error && !loading && (
        <p role="alert" className="mb-4">
          {error}{" "}
          <button type="button" className="underline" onClick={() => setReload((value) => value + 1)}>
            Thử lại
          </button>
        </p>
      )}

      <div className="surface overflow-x-auto">
        <table className="min-w-[38rem]">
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
          {loading ? (
            <tr>
              <td colSpan={5} className="text-center">
                Đang tải...
              </td>
            </tr>
          ) : error ? null : categories.length === 0 ? (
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
      {!loading && !error && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}
    </div>
  );
};

export default CategoryList;
