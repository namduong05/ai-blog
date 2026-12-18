import { useState } from "react";
import { Link } from "react-router";
import api from "../../api/axios";

import { reportReasons } from "./reportReasons";

export default function PostReportForm({ postId, verified }) {
  const [reason, setReason] = useState("spam");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const details = new FormData(event.currentTarget).get("details").trim();
    setBusy(true);
    setError("");
    try {
      await api.post(`/post/${postId}/reports`, { reason, details });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || "Không gửi được báo cáo. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="surface mb-4 p-4">
      <summary className="cursor-pointer font-semibold">Báo cáo bài viết</summary>
      {sent ? <p className="mt-3" role="status">Đã gửi báo cáo để quản trị viên xem xét.</p> : verified ? (
        <form className="mt-3" onSubmit={submit}>
          <label className="field-label">Lý do
            <select className="field" value={reason} onChange={(event) => setReason(event.target.value)}>
              {Object.entries(reportReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="field-label">Mô tả
            <textarea className="field" name="details" maxLength={1000} required={reason === "other"} rows={3} />
          </label>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <button className="button-primary mt-2" disabled={busy}>Gửi báo cáo</button>
        </form>
      ) : <p className="mt-3"><Link className="underline" to="/verify-user">Xác minh tài khoản</Link> để gửi báo cáo.</p>}
    </details>
  );
}
