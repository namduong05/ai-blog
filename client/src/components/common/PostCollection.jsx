import { Link } from "react-router";
import { ArrowUpRight, BookOpen, Search, SlidersHorizontal, X } from "lucide-react";
import { formatDateVN } from "../../utils/formatDateVN";
import Skeleton from "./Skeleton";
import Pagination from "./Pagination";

export function PostFilters({ search, category, categories, onSearch, onCategory, onReset }) {
  return (
    <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative min-w-0 sm:min-w-48 sm:flex-1">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input type="search" className="field pl-10" aria-label="Tìm bài viết theo tiêu đề"
          placeholder="Tìm bài viết theo tiêu đề…" maxLength={100} value={search} onChange={(event) => onSearch(event.target.value)} />
      </div>
      <div className="relative min-w-0 sm:max-w-64 sm:flex-1">
        <SlidersHorizontal size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
        <select className="field pl-9" aria-label="Lọc theo danh mục" value={category} onChange={(event) => onCategory(event.target.value)}>
          <option value="">Tất cả danh mục</option>
          {categories.map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}
        </select>
      </div>
      {(search || category) && (
        <button type="button" className="button-secondary" onClick={onReset}><X size={15} aria-hidden="true" /> Xóa bộ lọc</button>
      )}
    </div>
  );
}

export default function PostCollection({ posts, loading, error, onRetry, page, totalPages, onPage, filtered, mine }) {
  return (
    <>
      {error && !loading ? (
        <div role="alert" className="surface flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm">Không tải được bài viết. Vui lòng thử lại.</p>
          <button type="button" className="button-secondary" onClick={onRetry}>Thử lại</button>
        </div>
      ) : loading || posts.length ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy={loading}>
          {loading ? [1, 2, 3].map((key) => <Skeleton key={key} />) : posts.map((post) => (
            <Link key={post._id} to={`/posts/${post._id}`} className="post-card">
              <div className="post-cover">
                {post.file?.url ? <img src={post.file.url} alt="" loading="lazy" decoding="async" /> :
                  <div className="grid h-full place-items-center text-muted"><BookOpen size={42} strokeWidth={1.25} aria-hidden="true" /></div>}
              </div>
              <div className="p-4 sm:p-5">
                {post.category?.title && <p className="mb-2 text-xs font-semibold text-accent">{post.category.title}</p>}
                <div className="flex items-start justify-between gap-3">
                  <h3 className="line-clamp-2 font-editorial text-xl leading-snug font-semibold">{post.title}</h3>
                  <ArrowUpRight size={17} className="mt-1 shrink-0 text-muted" aria-hidden="true" />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                  {!mine && post.updatedBy?.name && (
                    <>
                      {post.updatedBy.profilePic?.url && <img src={post.updatedBy.profilePic.url} alt="" loading="lazy" className="size-5 rounded-full object-cover" />}
                      <span>{post.updatedBy.name}</span><span aria-hidden="true">·</span>
                    </>
                  )}
                  {post.createdAt && <time dateTime={post.createdAt}>{formatDateVN(post.createdAt)}</time>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="surface flex flex-col items-center p-8 text-center sm:p-10">
          <span className="mb-3 grid size-12 place-items-center rounded-xl bg-soft text-accent">
            {filtered ? <Search size={22} aria-hidden="true" /> : <BookOpen size={23} aria-hidden="true" />}
          </span>
          <p className="font-editorial text-xl font-semibold">
            {filtered ? "Không tìm thấy bài phù hợp" : (mine ? "Bạn chưa có bài viết" : "Chưa có bài viết")}
          </p>
          <p className="mt-1.5 text-sm text-muted">{filtered ? "Thử từ khóa khác hoặc đổi danh mục." : "Bắt đầu bằng bài viết đầu tiên."}</p>
          {!filtered && <Link to="/posts/new-post" className="button-primary mt-4">Viết bài mới</Link>}
        </div>
      )}
      {!error && !loading && <Pagination page={page} totalPages={totalPages} onChange={onPage} />}
    </>
  );
}
