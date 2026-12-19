import { Link } from "react-router";

export default function PolicyLinks() {
  return <nav aria-label="Quy định của Blog" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
    <Link className="underline" to="/chinh-sach">Chính sách sử dụng</Link>
    <Link className="underline" to="/tieu-chuan-cong-dong">Tiêu chuẩn cộng đồng</Link>
  </nav>;
}
