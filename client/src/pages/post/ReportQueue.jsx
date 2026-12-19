import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import api from "../../api/axios";
import { reportReasons } from "./reportReasons";
import ModerationTable, { ModerationTime } from "./ModerationTable";

const statuses = { pending: "Chờ xử lý", accepted: "Đã chấp nhận", dismissed: "Đã bác", abusive: "Cố ý báo cáo sai" };

function ReportCard({ group, reload }) {
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState("dismissed");
  const { post, reports } = group;
  const pending = reports[0].status === "pending";
  const [abusiveIds, setAbusiveIds] = useState([]);

  async function apply(event) {
    event.preventDefault();
    const explanation = new FormData(event.currentTarget).get("explanation").trim();
    if (!explanation) return toast.error("Vui lòng nhập lý do xử lý.");
    setBusy(true);
    try {
      const { data } = await api.patch(`/post/reports/${reports[0]._id}`, { decision, explanation, abusiveIds });
      toast.success(data.message);
      reload();
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể xử lý báo cáo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <td className="max-w-64 wrap-break-word">
        <p className="font-semibold">
        {post ? <Link className="underline" to={`/posts/${post._id}`}>{post.title}</Link> : "Bài viết đã bị xóa"}
        </p>
        <p className="mt-1 text-muted">{post?.updatedBy?.name ?? "—"}</p>
        {post?.moderationHidden && <p className="mt-1 text-danger">Đang bị ẩn</p>}
        {post?.moderationReason && post.moderationHidden && <p className="mt-1 text-muted">{post.moderationReason}</p>}
      </td>
      <td className="max-w-72">
        <details>
          <summary className="cursor-pointer font-semibold">Xem {group.reportCount} báo cáo</summary>
          <ul className="mt-2 space-y-3">
            {reports.map((report) => (
              <li key={report._id} className="border-t border-line pt-2">
                <p className="font-medium wrap-break-word">{report.reporter?.name ?? "Tài khoản đã xóa"}</p>
                <p>{reportReasons[report.reason] ?? report.reason} · <ModerationTime value={report.createdAt} /></p>
                {report.details && <p className="whitespace-pre-wrap wrap-break-word text-muted">{report.details}</p>}
                {report.reporter?.abusiveReportCount > 5 && <p className="text-danger">Đã cố ý báo cáo sai {report.reporter.abusiveReportCount} lần.</p>}
                {report.reviewReason && <p className="whitespace-pre-wrap wrap-break-word">{report.reviewReason}</p>}
                {report.reviewedAt && <p className="text-muted">{report.reviewedBy?.name ?? "Quản trị viên"} · <ModerationTime value={report.reviewedAt} /></p>}
                {pending && !post?.moderationCase && <label className="mt-1 flex items-center gap-2">
                  <input type="checkbox" checked={abusiveIds.includes(report._id)} disabled={busy}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setAbusiveIds((ids) => checked ? [...ids, report._id] : ids.filter((id) => id !== report._id));
                    }} />
                  Cố ý báo cáo sai (trừ 25 coin)
                </label>}
              </li>
            ))}
          </ul>
        </details>
      </td>
      <td className="tabular-nums">{group.reportCount}</td>
      <td className="whitespace-nowrap"><ModerationTime value={group.createdAt} /></td>
      <td>{statuses[reports[0].status]}</td>
      <td>
      {pending && post?.moderationCase && (
        <p className="mt-2 text-muted">Bài đã được xử lý. Xem kháng nghị trên trang chi tiết bài viết.</p>
      )}
      {pending && !post?.moderationCase && (
        <details className="min-w-32">
        <summary className="cursor-pointer font-semibold">Xử lý báo cáo</summary>
        <form className="mt-3 min-w-56" onSubmit={apply}>
            <label className="field-label">Quyết định
              <select className="field" value={decision} onChange={(event) => setDecision(event.target.value)}>
                <option value="dismissed">Bác nhóm báo cáo</option>
                {post && <option value="accepted">Xác nhận bài vi phạm</option>}
              </select>
            </label>
          <label className="field-label">Lý do xử lý
            <textarea className="field" name="explanation" required maxLength={1000} rows={2} />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="button-primary" disabled={busy}>Xử lý tất cả báo cáo chờ</button>
          </div>
        </form>
        </details>
      )}
      </td>
    </tr>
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
    <section className="mx-auto max-w-7xl">
      <h1 className="page-title mb-4">Kiểm duyệt bài viết</h1>
      <Link to="/moderation/appeals" className="button-secondary mb-4">Kháng nghị chờ xử lý</Link>
      <label className="field-label mb-4 max-w-xs">Trạng thái báo cáo
        <select className="field" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {!current && <p role="status">Đang tải báo cáo…</p>}
      {current?.failed && <div role="alert">Không tải được báo cáo. <button type="button" onClick={reload} className="button-secondary">Thử lại</button></div>}
      {current?.data && (
        <>
          {!current.data.groups.length && <p className="text-muted">Không có báo cáo ở trạng thái này.</p>}
          {current.data.groups.length > 0 && <ModerationTable label="Danh sách báo cáo"
            columns={["Bài viết / tác giả", "Các báo cáo", "Số báo cáo", "Ngày gửi đầu tiên", "Trạng thái", "Thao tác"]}>
            {current.data.groups.map((group) => <ReportCard key={group._id} group={group} reload={reload} />)}
          </ModerationTable>}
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
