import { Compass } from "lucide-react";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center p-5">
      <section className="surface w-full max-w-md p-8 text-center">
        <Compass className="mx-auto mb-4 text-accent" size={36} aria-hidden="true" />
        <h1 className="page-title">Không tìm thấy trang</h1>
        <p className="mt-3 text-sm text-muted">Đường dẫn có thể đã thay đổi hoặc không còn tồn tại.</p>
        <Link to="/" className="button-primary mt-5">Về trang chủ</Link>
      </section>
    </main>
  );
}
