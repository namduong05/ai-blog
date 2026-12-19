import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import api from "../../api/axios";

export default function AIGeneratorModal({ isOpen, onClose, onApplyContent, cost, onSettled }) {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const dialog = useRef(null);
  const request = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    if (isOpen && !element.open) element.showModal();
    if (!isOpen && element.open) element.close();
    return () => request.current?.abort();
  }, [isOpen]);

  const handleGenerate = async (event) => {
    event.preventDefault();
    if (topic.trim().length < 3 || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      const res = await api.post("/ai/generate-content", { topic: topic.trim() }, {
        timeout: 45000,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        onApplyContent(res.data.data.html);
        onClose();
      }
    } catch (err) {
      if (!controller.signal.aborted) toast.error(err.response?.data?.message || "Có lỗi khi tạo nội dung.");
    } finally {
      request.current = null;
      setLoading(false);
      if (!controller.signal.aborted) onSettled();
    }
  };

  return (
    <dialog ref={dialog} className="surface fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-auto p-5 text-ink backdrop:bg-black/55 sm:p-7"
      aria-labelledby="ai-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <h2 id="ai-title" className="section-title flex items-center gap-2">
        <Sparkles size={21} className="text-accent" aria-hidden="true" /> Trợ lý viết bài AI
      </h2>
      <p className="mt-2 mb-5 text-sm leading-6 text-muted">
        Mỗi lượt tạo nội dung dùng {cost} coin. Tối đa 4 lượt mỗi ngày. Nếu AI lỗi, coin sẽ được hoàn lại.
      </p>
      <form onSubmit={handleGenerate}>
        <label className="field-label" htmlFor="ai-topic">Chủ đề bài viết</label>
        <textarea id="ai-topic" rows={4} maxLength={200} minLength={3} required value={topic}
          placeholder="Ví dụ: Giới thiệu React cho người mới bắt đầu"
          className="field resize-y" onChange={(event) => setTopic(event.target.value)} />
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="button-secondary">Hủy</button>
          <button type="submit" disabled={loading || topic.trim().length < 3} className="button-primary" aria-busy={loading}>
            {loading ? "Đang tạo nội dung…" : "Tạo nội dung"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
