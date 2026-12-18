import { BookOpen } from "lucide-react";
import { Link } from "react-router";

export default function Brand({ to = "/", onClick }) {
  return (
    <Link to={to} className="brand" aria-label="Blog" onClick={onClick}>
      <span className="brand-mark"><BookOpen size={20} strokeWidth={1.75} aria-hidden="true" /></span>
      <span>Blog<span className="brand-dot">.</span></span>
    </Link>
  );
}
