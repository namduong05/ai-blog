import { useState } from "react";
import { Link, NavLink, matchPath, useLocation } from "react-router";
import { Bell, LogOut, Menu, Plus, X } from "lucide-react";
import { toast } from "sonner";
import authStore from "../store/authStore";
import Brand from "../components/common/Brand";
import ThemeControl from "../components/common/ThemeControl";
import CoinBalanceLink from "../components/common/CoinBalanceLink";

export default function Header({ theme }) {
  const { pathname, state } = useLocation();
  const detail = matchPath("/posts/:id", pathname);
  const postList = detail && detail.params.id !== "new-post" ? (state?.postList === "/posts" ? "/posts" : "/") : null;
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const user = authStore((state) => state.user);
  const signOut = authStore((state) => state.signOut);
  const links = [
    ["/", "Khám phá"],
    ["/posts", "Bài viết của tôi"],
    ...(user?.role === 1 ? [["/categories", "Danh mục"], ["/moderation", "Kiểm duyệt"]] : []),
    ["/profile", "Trang cá nhân"],
  ];

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      toast.info("Bạn đã đăng xuất.");
    } catch {
      toast.error("Không thể đăng xuất. Vui lòng thử lại.");
      setSigningOut(false);
    }
  };

  const navLinks = links.map(([path, label]) => postList && (path === "/" || path === "/posts") ? (
    <Link key={path} className="nav-item" to={path} aria-current={path === postList ? "location" : undefined}
      onClick={() => setIsOpen(false)}>{label}</Link>
  ) : (
    <NavLink key={path} end={path === "/"} className="nav-item" to={path} onClick={() => setIsOpen(false)}>
      {label}
    </NavLink>
  ));

  return (
    <header className="site-header" onKeyDown={(event) => {
      if (event.key === "Escape") setIsOpen(false);
    }}>
      <div className="site-bar px-2 min-[400px]:px-4 sm:px-7 [&_.brand>span:last-child]:max-[399px]:hidden">
        <Brand onClick={() => setIsOpen(false)} />
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
          {navLinks}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <ThemeControl {...theme} />
          {user?._id && <CoinBalanceLink key={user._id} userId={user._id} />}
          <Link className="icon-button" to="/notifications" aria-label="Thông báo" title="Thông báo"
            onClick={() => setIsOpen(false)}><Bell size={18} aria-hidden="true" /></Link>
          <Link className="button-primary px-2.5 sm:px-3.5" to="/posts/new-post" aria-label="Viết bài"
            onClick={() => setIsOpen(false)}>
            <Plus size={17} aria-hidden="true" /> <span className="hidden min-[480px]:inline">Viết bài</span>
          </Link>
          <button type="button" className="icon-button hidden lg:inline-flex" aria-label="Đăng xuất" title="Đăng xuất"
            onClick={handleSignOut} disabled={signingOut}>
            <LogOut size={18} aria-hidden="true" />
          </button>
          <button type="button" className="icon-button lg:hidden" aria-label={isOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isOpen} aria-controls="mobile-navigation" onClick={() => setIsOpen((open) => !open)}>
            {isOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <nav id="mobile-navigation" aria-label="Điều hướng di động" hidden={!isOpen}
        className="border-t border-line px-4 py-3 lg:hidden">
        <div className="flex flex-col gap-1">
          {navLinks}
          <button type="button" disabled={signingOut} onClick={handleSignOut} className="nav-item">
            <LogOut size={16} aria-hidden="true" /> Đăng xuất
          </button>
        </div>
      </nav>
    </header>
  );
}
