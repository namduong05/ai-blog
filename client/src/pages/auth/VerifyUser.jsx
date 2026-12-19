import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { verifyUserSchema } from "../../schema";
import { useNavigate } from "react-router";
import authStore from "../../store/authStore";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import api from "../../api/axios";

const currentTime = () => Date.now();

function readDeadline(key) {
  try { return Number(localStorage.getItem(key)) || 0; }
  catch { return 0; }
}

const VerifyUser = () => {
  const navigate = useNavigate();

  const user = authStore((state) => state.user);
  const cooldownKey = `blog:verify-email:${user?._id}`;
  const [deadline, setDeadline] = useState(() => readDeadline(cooldownKey));
  const [now, setNow] = useState(currentTime);
  const [checked, setChecked] = useState(false);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const sendCode = authStore((state) => state.sendCode);
  const verifyUser = authStore((state) => state.verifyUser);
  const loading = authStore((state) => state.loading);
  const error = authStore((state) => state.error);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(verifyUserSchema),
  });

  const onSubmit = async (data) => {
    const reqBody = {
      email: user?.email,
      code: data?.code,
    };

    try {
      const response = await verifyUser(reqBody);
      toast.success(response?.message || "Đã xác minh tài khoản.");
      navigate("/");
    } catch {
      toast.error(error || "Không thể xác minh tài khoản.");
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    api.get("/auth/verification-cooldown", { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted && data.retryAfterMs > 0) {
          setDeadline((current) => Math.max(current, currentTime() + data.retryAfterMs));
        }
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setChecked(true); });
    const sync = (event) => {
      if (event.key === cooldownKey) setDeadline((current) => Math.max(current, readDeadline(cooldownKey)));
    };
    window.addEventListener("storage", sync);
    return () => {
      controller.abort();
      window.removeEventListener("storage", sync);
    };
  }, [cooldownKey]);

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setNow(currentTime()), 250);
    return () => clearTimeout(timer);
  }, [seconds, now]);

  const handleSendCode = async () => {
    if (!user?.email) {
      toast.error("Không tìm thấy thông tin email người dùng!");
      return;
    }

    const current = currentTime();
    if (!checked || loading || user.isVerified || Math.max(deadline, readDeadline(cooldownKey)) > current) return;
    const until = current + 60_000;
    setNow(current);
    setDeadline(until);
    try { localStorage.setItem(cooldownKey, String(until)); } catch { /* The server still enforces the cooldown. */ }
    const reqBody = {
      email: user?.email,
    };
    try {
      const response = await sendCode(reqBody);
      toast.success(
        response?.message || "Nếu tài khoản phù hợp, mã sẽ được gửi qua email.",
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể gửi mã xác minh.");
    }
  };
  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => navigate("/")}
        className="button-secondary mb-4 mr-2"
      >
        Trở lại
      </button>
      <button
        onClick={handleSendCode}
        disabled={!checked || loading || seconds > 0 || user?.isVerified}
        className="button-secondary mb-4 mr-2"
      >
        {`Gửi mã${seconds ? ` (${seconds}s)` : ""}`}
      </button>
      <div className="form-panel">
        <h1 className="page-title mb-5">
          Xác minh người dùng
        </h1>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="field-label" htmlFor="verifyuser-code">Mã xác minh</label>
            <input id="verifyuser-code"
              type="text"
              className="field"
              {...register("code")}
            />
            {errors.code && (
              <p className="mt-1 text-sm text-danger">{errors.code.message}</p>
            )}
          </div>

          <button
            type="submit"
            className="button-primary mt-5 w-full"
            disabled={loading}
          >
            {loading ? "Đang xác minh..." : "Xác minh"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default VerifyUser;
