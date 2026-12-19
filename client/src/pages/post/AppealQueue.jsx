import { useEffect, useState } from "react";
import { Link } from "react-router";
import api from "../../api/axios";
import ModerationTable, { ModerationTime } from "./ModerationTable";

export default function AppealQueue() {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const current = result?.page === page && result.attempt === attempt ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    api.get("/post/appeals", { signal: controller.signal, params: { page } })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ page, attempt, data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ page, attempt, failed: true }); });
    return () => controller.abort();
  }, [page, attempt]);

  return (
    <section className="mx-auto max-w-7xl">
      <Link className="button-secondary mb-3" to="/moderation">Về hàng chờ báo cáo</Link>
      <h1 className="page-title mb-4">Kháng nghị chờ xử lý</h1>
      {!current && <p role="status">Đang tải kháng nghị…</p>}
      {current?.failed && <p role="alert">Không tải được kháng nghị. <button type="button" className="button-secondary"
        onClick={() => setAttempt((value) => value + 1)}>Thử lại</button></p>}
      {current?.data && <>
        {!current.data.items.length && <p className="text-muted">Không có kháng nghị đang chờ.</p>}
        {current.data.items.length > 0 && <ModerationTable label="Danh sách kháng nghị"
          columns={["Bài viết / tác giả", "Xử lý ban đầu", "Nội dung kháng nghị", "Ngày gửi / hạn chót", "Trạng thái", "Thao tác"]}>
          {current.data.items.map((item) => (
            <tr key={item._id}>
              <td className="max-w-64 wrap-break-word">
                <Link className="font-semibold underline" to={`/posts/${item.post}`}>{item.title}</Link>
                <p className="mt-1 text-muted">{item.author?.name ?? "—"}</p>
              </td>
              <td className="max-w-60 wrap-break-word">
                <p className="font-medium">{item.action === "remove" ? "Đề nghị xóa" : "Ẩn bài"}</p>
                <p className="text-muted">{item.openedBy?.name ?? "Quản trị viên"}</p>
                {item.reason && <p className="mt-1 whitespace-pre-wrap">{item.reason}</p>}
              </td>
              <td className="max-w-72 whitespace-pre-wrap wrap-break-word">{item.appeal || "—"}</td>
              <td className="whitespace-nowrap">
                <p>Gửi: <ModerationTime value={item.appealedAt} /></p>
                <p>Hạn: <ModerationTime value={item.appealDeadline ?? (item.createdAt ? new Date(Date.parse(item.createdAt) + 14 * 86_400_000).toISOString() : null)} /></p>
              </td>
              <td>{item.status === "appealed" ? "Chờ xét kháng nghị" : "Hết hạn, chờ xác nhận"}</td>
              <td><Link className="button-secondary whitespace-nowrap" to={`/posts/${item.post}`}>Mở hồ sơ</Link></td>
            </tr>
          ))}
        </ModerationTable>}
        {(page > 1 || current.data.hasNext) && <nav className="mt-4 flex items-center gap-2" aria-label="Phân trang kháng nghị">
          <button className="button-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</button>
          <span>Trang {page}</span>
          <button className="button-secondary" disabled={!current.data.hasNext} onClick={() => setPage(page + 1)}>Trang sau</button>
        </nav>}
      </>}
    </section>
  );
}
