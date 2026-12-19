import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { Coins } from "lucide-react";
import api from "../../api/axios";

const format = new Intl.NumberFormat("vi-VN");

export default function CoinBalanceLink({ userId }) {
  const { key } = useLocation();
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    let request;
    const refresh = () => {
      if (document.hidden) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      api.get("/auth/coins/balance", { signal: controller.signal })
        .then(({ data }) => { if (!controller.signal.aborted) setBalance(data.balance); })
        .catch(() => {});
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("coin-balance-changed", refresh);
    const timer = window.setInterval(refresh, 30_000);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("coin-balance-changed", refresh);
    };
  }, [key, userId]);

  const amount = balance === null ? null : format.format(balance);
  return (
    <Link to="/coins" className="button-secondary shrink-0 gap-1 px-2 tabular-nums"
      aria-label={amount === null ? "Lịch sử coin" : `Lịch sử coin, số dư ${amount} coin`} title="Lịch sử coin">
      <Coins size={17} aria-hidden="true" />
      {amount ?? "…"}
    </Link>
  );
}
