import { useEffect, useState } from "react";
import api from "../api/axios";

export function usePost(id) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/post/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ id, attempt, post: data.data.post, liked: data.data.liked });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        const missing = status === 404 || status === 400;
        setResult({
          id,
          attempt,
          error: missing ? "Không tìm thấy bài viết." : "Không tải được bài viết.",
          missing,
        });
      });
    return () => controller.abort();
  }, [id, attempt]);

  const current = result && result.id === id && result.attempt === attempt ? result : null;
  return { ...current, retry: () => setAttempt((value) => value + 1) };
}
