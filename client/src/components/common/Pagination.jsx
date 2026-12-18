import { ChevronLeft, ChevronRight } from "lucide-react";
import { getPaginationItems } from "../../utils/getPaginationItems";

export default function Pagination({ page, totalPages, onChange, disabled = false }) {
  if (totalPages < 2) return null;
  return (
    <nav className="mt-7 flex flex-wrap items-center justify-center gap-1.5" aria-label="Phân trang">
      <button type="button" className="icon-button" aria-label="Trang trước" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      {getPaginationItems(page, totalPages).map((item, index) => item === "..." ? (
        <span key={`ellipsis-${index}`} className="px-2 text-muted" aria-hidden="true">…</span>
      ) : (
        <button key={item} type="button" className={page === item ? "button-primary min-w-10 px-2" : "button-secondary min-w-10 px-2"}
          aria-label={`Trang ${item}`} aria-current={page === item ? "page" : undefined} disabled={disabled} onClick={() => onChange(item)}>
          {item}
        </button>
      ))}
      <button type="button" className="icon-button" aria-label="Trang sau" disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}
