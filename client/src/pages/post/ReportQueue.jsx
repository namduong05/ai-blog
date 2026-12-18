import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import api from "../../api/axios";
import { reportReasons } from "./reportReasons";

const statuses = { pending: "Chờ xử lý", accepted: "Đã chấp nhận", dismissed: "Đã bác", abusive: "Cố ý báo cáo sai" };

function ReportCard({ report, reload }) {
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState("dismissed");
  const post = report.post;

  async function apply(event) {
    event.preventDefault();
    const explanation = new FormData(event.currentTarget).get("explanation").trim();
    const visibility = event.nativeEvent.submitter?.value === "visibility";
    if (!explanation) return toast.error("Vui lòng nhập lý do xử lý.");
    setBusy(true);
    try {
      const { data } = visibility
        ? await api.patch(`/post/${post._id}/moderation`, { hidden: !post.moderationHidden, explanation })
        : await api.patch(`/post/reports/${report._id}`, { decision, explanation });
      toast.success(data.message);
      reload();
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể xử lý báo cáo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="surface p-4 sm:p-5">
      <h2 className="text-lg font-semibold wrap-break-word">
        {post ? <Link className="underline" to={`/posts/${post._id}`}>{post.title}</Link> : "Bài viết đã bị xóa"}
      </h2>
      {post?.moderationHidden && <p className="text-danger">Đang bị ẩn</p>}
      <p className="mt-2">{reportReasons[report.reason]} · {report.reporter?.name ?? "Tài khoản đã xóa"}</p>
      {report.reporter?.abusiveReportCount > 5 && (
        <p className="text-danger">Đã cố ý báo cáo sai {report.reporter.abusiveReportCount} lần. Cần xem xét tài khoản.</p>
      )}
      {report.details && <p className="mt-2 whitespace-pre-wrap wrap-break-word text-muted">{report.details}</p>}
      {report.reviewReason && <p className="mt-2 wrap-break-word">Lý do xử lý: {report.reviewReason}</p>}
      {(report.status === "pending" || post) && (
        <form className="mt-4" onSubmit={apply}>
          {report.status === "pending" && (
            <label className="field-label">Quyết định
              <select className="field" value={decision} onChange={(event) => setDecision(event.target.value)}>
                <option value="dismissed">Bác báo cáo</option>
                {post && <option value="accepted">Chấp nhận báo cáo</option>}
                <option value="abusive">Bác và trừ 25 coin do cố ý báo cáo sai</option>
              </select>
            </label>
          )}
          <label className="field-label">Lý do xử lý
            <textarea className="field" name="explanation" required maxLength={1000} rows={2} />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {report.status === "pending" && <button className="button-primary" disabled={busy}>Lưu quyết định</button>}
            {post && <button className="button-secondary" value="visibility" disabled={busy}>
              {post.moderationHidden ? "Khôi phục bài" : "Ẩn tạm bài"}
            </button>}
          </div>
        </form>
      )}
    </li>
  );
}

export default function ReportQueue() {
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const key = `${status}:${page}:${version}`;
  const current = result?.key === key ? result : null;
  const reload = () => setVersion((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/post/reports", { params: { status, page }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ key, data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ key, failed: true }); });
    return () => controller.abort();
  }, [key, status, page]);

  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="page-title mb-4">Kiểm duyệt bài viết</h1>
      <label className="field-label mb-4 max-w-xs">Trạng thái báo cáo
        <select className="field" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {!current && <p role="status">Đang tải báo cáo…</p>}
      {current?.failed && <div role="alert">Không tải được báo cáo. <button type="button" onClick={reload} className="button-secondary">Thử lại</button></div>}
      {current?.data && (
        <>
          {!current.data.reports.length && <p className="text-muted">Không có báo cáo ở trạng thái này.</p>}
          <ul className="space-y-3">
            {current.data.reports.map((report) => <ReportCard key={report._id} report={report} reload={reload} />)}
          </ul>
          {(page > 1 || current.data.hasNext) && (
            <nav className="mt-4 flex items-center gap-2" aria-label="Phân trang báo cáo">
              <button className="button-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</button>
              <span>Trang {page}</span>
              <button className="button-secondary" disabled={!current.data.hasNext} onClick={() => setPage(page + 1)}>Trang sau</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
