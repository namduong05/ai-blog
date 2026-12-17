export default function Skeleton() {
  return (
    <div role="status" className="surface overflow-hidden">
      <span className="sr-only">Đang tải bài viết…</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="aspect-[16/10] bg-soft" />
        <div className="space-y-3 p-5">
          <div className="h-4 w-3/4 rounded-lg bg-soft" />
          <div className="h-3 w-1/2 rounded-lg bg-soft" />
        </div>
      </div>
    </div>
  );
}
