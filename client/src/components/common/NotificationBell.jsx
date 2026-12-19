import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { Bell } from "lucide-react";
import api from "../../api/axios";

export default function NotificationBell({ onClick }) {
  const [unread, setUnread] = useState(0);
  const { key } = useLocation();

  useEffect(() => {
    let request;
    function refresh() {
      if (document.hidden) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      api.get("/notifications/unread-count", { signal: controller.signal })
        .then(({ data }) => { if (!controller.signal.aborted) setUnread(data.unread); })
        .catch(() => {});
    }
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("notification-read", refresh);
    const timer = window.setInterval(refresh, 30_000);
    return () => {
      request?.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("notification-read", refresh);
      window.clearInterval(timer);
    };
  }, [key]);

  return <Link className="icon-button relative" to="/notifications" title="Thông báo" onClick={onClick}
    aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}>
    <Bell size={18} aria-hidden="true" />
    {unread > 0 && <span aria-hidden="true"
      className="pointer-events-none absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
      {unread > 99 ? "99+" : unread}
    </span>}
  </Link>;
}
