import { useState } from "react";
import { toast } from "sonner";
import api from "../../api/axios";
import Modal from "../../components/common/Modal";
import authStore from "../../store/authStore";

const actions = {
  hide: { title: "Ẩn bài", suffix: "moderation-action", data: { action: "hide" } },
  remove: { title: "Đưa bài vào diện xóa", suffix: "moderation-action", data: { action: "remove" } },
  appeal: { title: "Gửi kháng nghị", suffix: "appeal" },
  restore: { title: "Khôi phục bài", suffix: "appeal", decision: "restore" },
  reject: { title: "Bác kháng nghị", suffix: "appeal", decision: "remove" },
  confirm: { title: "Xác nhận xóa vĩnh viễn", suffix: "appeal", decision: "remove" },
  uphold: { title: "Xác nhận giữ bài ẩn", suffix: "appeal", decision: "remove" },
};

export default function PostModerationActions({ post, mine, admin, onChange, onRemove }) {
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const userId = authStore((state) => state.user?._id);
  const incident = post.moderationCase;
  const appealed = incident?.status === "appealed";
  const start = incident?.createdAt ?? post.moderatedAt;
  const deadline = incident?.appealDeadline ? Date.parse(incident.appealDeadline) : start ? Date.parse(start) + 14 * 86400000 : Infinity;
  const [now] = useState(Date.now);
  const expired = deadline <= now;
  const independent = Boolean(incident?.openedBy && incident.openedBy !== userId);
  const available = [];
  if (mine && post.moderationHidden && !post.reportPriority && !expired && (!incident || incident.status === "open")) available.push("appeal");
  if (admin && !mine) {
    if (appealed && independent) available.push("restore", "reject");
    else if (expired && incident?.status === "open" && independent) available.push("restore", incident.action === "remove" ? "confirm" : "uphold");
    else if ((!post.moderationHidden || post.reportPriority) && !incident) available.push("hide", "remove");
  }
  const action = actions[selected];

  async function submit(event) {
    event.preventDefault();
    const explanation = new FormData(event.currentTarget).get("explanation").trim();
    if (!explanation) return setError("Vui lòng nhập lý do.");
    setBusy(true);
    setError("");
    try {
      const { data } = await api[action.decision ? "patch" : "post"](
        `/post/${post._id}/${action.suffix}`,
        { explanation, ...action.data, ...(action.decision ? { decision: action.decision } : {}) },
      );
      setSelected(null);
      toast.success(data.message);
      if (data.removed) onRemove();
      else onChange();
    } catch (err) {
      setError(err.response?.data?.message ?? "Không thể thực hiện. Vui lòng thử lại.");
    } finally { setBusy(false); }
  }

  if (!available.length && !appealed && !(admin && post.moderationHidden)) return null;
  return (
    <section className="surface mb-4 p-4" aria-label="Kiểm duyệt bài viết">
      {mine && available.includes("appeal") && Number.isFinite(deadline) && <p>Hạn kháng nghị: {new Date(deadline).toLocaleString("vi-VN")}</p>}
      {admin && !appealed && post.moderationHidden && !post.reportPriority && !available.length && (
        <p role="status">{incident?.status === "upheld" ? "Kháng nghị đã bị bác." : expired ? "Đã hết hạn kháng nghị." : "Đang chờ tác giả gửi kháng nghị."}</p>
      )}
      {appealed && (
        <div className="mb-3">
          <p className="font-semibold">Kháng nghị đang chờ xử lý</p>
          <p className="whitespace-pre-wrap wrap-break-word text-muted">{incident.appeal}</p>
          {admin && !independent && <p role="status" className="mt-2">Kháng nghị cần được xét bởi một quản trị viên khác với người xử lý ban đầu.</p>}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {available.map((key) => (
          <button key={key} type="button" aria-haspopup="dialog"
            className={["remove", "reject", "confirm"].includes(key) ? "button-danger" : "button-secondary"}
            onClick={() => { setError(""); setSelected(key); }}>{actions[key].title}</button>
        ))}
      </div>
      {action && <Modal title={action.title} titleId="post-moderation-action" busy={busy} onClose={() => setSelected(null)}>
        {selected === "remove" && <p className="mb-3 text-muted">Bài sẽ bị ẩn và tác giả có thể kháng nghị.</p>}
        {action.decision === "remove" && <p className="mb-3 text-danger">{incident.action === "remove"
          ? "Bài sẽ bị xóa vĩnh viễn. Tổng mức trừ của tác giả là 5 coin, tính cả khoản đã thu hồi trước đó."
          : "Bài viết sẽ tiếp tục bị ẩn."}</p>}
        <form onSubmit={submit}>
          <label className="field-label">{selected === "appeal" ? "Nội dung kháng nghị" : "Lý do"}
            <textarea className="field" name="explanation" maxLength={1000} rows={4} required />
          </label>
          {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="button-secondary" disabled={busy} onClick={() => setSelected(null)}>Hủy</button>
            <button className={selected === "reject" ? "button-danger" : "button-primary"} disabled={busy}>{busy ? "Đang xử lý…" : action.title}</button>
          </div>
        </form>
      </Modal>}
    </section>
  );
}
