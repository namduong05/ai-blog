import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import api from "../../api/axios";
import authStore from "../../store/authStore";
import { formatDateVN } from "../../utils/formatDateVN";

function EventForm({ reload }) {
  const requestId = useRef(null);
  const [busy, setBusy] = useState(false);
  async function publish(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    requestId.current ??= crypto.randomUUID();
    setBusy(true);
    try {
      await api.post("/notifications/events", {
        id: requestId.current, title: fields.get("title"), message: fields.get("message"),
      });
      requestId.current = null;
      form.reset();
      toast.success("Đã đăng thông báo sự kiện.");
      reload();
    } catch (error) {
      if (error.response?.status === 400) requestId.current = null;
      toast.error(error.response?.data?.message ?? "Không thể đăng sự kiện. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="surface mb-4 p-4">
      <summary className="cursor-pointer font-semibold">Đăng thông báo sự kiện</summary>
      <form className="mt-3 space-y-3" onSubmit={publish}>
        <label className="field-label">Tiêu đề sự kiện<input className="field" name="title" required maxLength={120} /></label>
        <label className="field-label">Nội dung sự kiện<textarea className="field" name="message" required maxLength={1000} rows={3} /></label>
        <button className="button-primary" disabled={busy}>Đăng sự kiện</button>
      </form>
    </details>
  );
}

export default function Notifications() {
  const admin = authStore((state) => state.user?.role === 1);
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

  async function update(path, body) {
    setBusy(true);
    try {
      await api.patch(path, body);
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
      {admin && <EventForm reload={reload} />}
      {!current && <p role="status">Đang tải thông báo…</p>}
      {current?.failed && <p role="alert">Không tải được thông báo. <button className="button-secondary" onClick={reload}>Thử lại</button></p>}
      {current?.data && <>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p role="status">{current.data.unread} thông báo chưa đọc</p>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!current.data.muted} disabled={busy} onChange={(event) => {
              setPage(1);
              update("/notifications/preferences", { muted: !event.target.checked });
            }} /> Nhận thông báo sự kiện
          </label>
        </div>
        {!current.data.items.length && <p className="text-muted">Chưa có thông báo.</p>}
        <ul className="space-y-3">
          {current.data.items.map((item) => (
            <li key={item._id} className="surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold wrap-break-word">{item.title ?? "Đã hoàn 250 coin cho lượt AI"}</h2>
                <time className="text-sm text-muted" dateTime={item.createdAt}>{formatDateVN(item.createdAt)}</time>
              </div>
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
