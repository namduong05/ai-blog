import { useEffect, useState } from "react";
import api from "../../api/axios";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });
const numberFormat = new Intl.NumberFormat("vi-VN");
const reasons = {
  post_published: "Thưởng đăng bài",
  report_reward: "Thưởng báo cáo đúng",
  report_abuse: "Phạt báo cáo cố ý sai",
  post_reward_revoked: "Thu hồi thưởng bài vi phạm",
  post_reward_restored: "Hoàn thưởng bài được khôi phục",
  appeal_penalty: "Trừ coin do kháng nghị bị bác",
  ai_generation: "Tạo nội dung bằng AI",
  ai_refund: "Hoàn coin do tạo nội dung AI thất bại",
};

export default function CoinHistory() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState(null);
  const current = result?.page === page && result.retry === retry ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    api.get("/auth/coins", { params: { page }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ page, retry, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ page, retry, failed: true });
      });
    return () => controller.abort();
  }, [page, retry]);

  return (
    <section className="form-panel mx-auto max-w-2xl" aria-labelledby="coin-title" aria-busy={!current}>
      <h1 id="coin-title" className="page-title mb-3">Lịch sử coin</h1>
      {!current && <p role="status">Đang tải giao dịch…</p>}
      {current?.failed && (
        <div role="alert">
          <p>Không tải được lịch sử coin.</p>
          <button type="button" className="button-secondary mt-2" onClick={() => setRetry(retry + 1)}>Thử lại</button>
        </div>
      )}
      {current?.data && (
        <>
          <p className="mb-4 text-xl font-semibold">{numberFormat.format(current.data.balance)} coin</p>
          {current.data.entries.length === 0 && <p className="text-muted">Chưa có giao dịch coin.</p>}
          <ul className="divide-y divide-current/10">
            {current.data.entries.map((entry) => (
              <li key={entry._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p>{reasons[entry.reason] ?? "Điều chỉnh số dư"}</p>
                  <time className="text-sm text-muted" dateTime={entry.createdAt}>{dateFormat.format(new Date(entry.createdAt))}</time>
                </div>
                <span className="font-semibold">{entry.amount > 0 ? "+" : ""}{numberFormat.format(entry.amount)} coin</span>
              </li>
            ))}
          </ul>
          {(page > 1 || current.data.hasNext) && (
            <nav className="mt-4 flex flex-wrap items-center gap-2" aria-label="Phân trang lịch sử coin">
              <button type="button" className="button-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</button>
              <span>Trang {page}</span>
              <button type="button" className="button-secondary" disabled={!current.data.hasNext} onClick={() => setPage(page + 1)}>Trang sau</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
