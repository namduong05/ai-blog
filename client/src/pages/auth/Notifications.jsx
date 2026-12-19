import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import api from "../../api/axios";
import { formatDateVN } from "../../utils/formatDateVN";

export default function Notifications() {
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const current = result?.page === page && result.version === version ? result : null;
  const reload = () => setVersion((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/notifications", { params: { page }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ page, version, data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ page, version, failed: true }); });
    return () => controller.abort();
  }, [page, version]);

  async function update(path) {
    setBusy(true);
    try {
      await api.patch(path);
      window.dispatchEvent(new Event("notification-read"));
      reload();
    } catch {
      toast.error("Không thể cập nhật thông báo. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="page-title mb-4">Thông báo</h1>
      {!current && <p role="status">Đang tải thông báo…</p>}
      {current?.failed && <p role="alert">Không tải được thông báo. <button className="button-secondary" onClick={reload}>Thử lại</button></p>}
      {current?.data && <>
        <p className="mb-4" role="status">{current.data.unread} thông báo chưa đọc</p>
        {!current.data.items.length && <p className="text-muted">Chưa có thông báo.</p>}
        <ul className="space-y-3">
          {current.data.items.map((item) => (
            <li key={item._id} className="surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold wrap-break-word">{item.title}</h2>
                <time className="text-sm text-muted" dateTime={item.createdAt}>{formatDateVN(item.createdAt)}</time>
              </div>
              {item.actor && <Link className="mt-2 inline-block underline" to={`/people/${item.actor._id}`}>{item.actor.name}</Link>}
              {item.message && <p className="mt-2 whitespace-pre-wrap wrap-break-word">{item.message}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {item.post && <Link className="button-secondary" to={`/posts/${item.post}`}>Xem bài viết</Link>}
                {!item.readAt && <button className="button-secondary" disabled={busy}
                  onClick={() => update(`/notifications/${encodeURIComponent(item._id)}/read`)}>Đánh dấu đã đọc</button>}
              </div>
            </li>
          ))}
        </ul>
        {(page > 1 || current.data.hasNext) && <nav className="mt-4 flex items-center gap-2" aria-label="Phân trang thông báo">
          <button className="button-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button>
          <span>Trang {page}</span>
          <button className="button-secondary" disabled={!current.data.hasNext} onClick={() => setPage(page + 1)}>Trang sau</button>
        </nav>}
      </>}
    </section>
  );
}
