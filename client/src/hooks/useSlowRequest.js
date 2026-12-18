import { useCallback, useState } from "react";

export function useSlowRequest() {
  const [slow, setSlow] = useState(false);
  const track = useCallback(async (request, signal) => {
    const timer = setTimeout(() => setSlow(true), 200);

    const stop = () => {
      clearTimeout(timer);
      setSlow(false);
    };
    signal.addEventListener("abort", stop, { once: true });
    try {
      return await request();
    } finally {
      signal.removeEventListener("abort", stop);
      if (!signal.aborted) stop();
    }
  }, []);

  return { slow, track };
}
