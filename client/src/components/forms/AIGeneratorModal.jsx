import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import api from "../../api/axios";

const AIGeneratorModal = ({ isOpen, onClose, onApplyContent }) => {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await api.post("/ai/generate-content", { topic });

      const data = res.data.data;

      onApplyContent(data.html);
      onClose();
    } catch (err) {
      toast.error("Có lỗi khi tạo nội dung!");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-2xl w-125">
        <h3 className="text-xl font-bold mb-4">Trợ lý viết bài AI</h3>

        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ví dụ: Viết cho tôi một bài giới thiệu về ReactJS cho người mới bắt đầu..."
          className="w-full border p-3 rounded-xl h-32 mb-4 focus:outline-none"
        />

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border rounded-xl"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !topic}
            className="bg-purple-600 text-white px-4 py-2 rounded-xl disabled:opacity-50"
          >
            {loading ? "Đang suy nghĩ..." : "Tạo nội dung"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIGeneratorModal;
