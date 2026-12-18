import { LoaderCircle, Search, X } from "lucide-react";
import { useRef } from "react";

export default function SearchField({ value, onChange, label, pending, className = "" }) {
  const input = useRef(null);

  return (
    <div className={`relative ${className}`}>
      <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input ref={input} type="search" className="field pl-10 pr-11 [&::-webkit-search-cancel-button]:appearance-none" aria-label={label}
        placeholder={label + "…"} maxLength={100} value={value} onChange={(event) => onChange(event.target.value)} />
      {pending ? (
        <span className="pointer-events-none absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center text-accent" aria-hidden="true">
          <LoaderCircle size={16} className="motion-safe:animate-spin" />
        </span>
      ) : value && (
        <button type="button" aria-label="Xóa từ khóa tìm kiếm"
          className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink"
          onClick={() => {
            input.current?.focus();
            onChange("");
          }}>
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
