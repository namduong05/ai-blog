import { Outlet } from "react-router";
import Brand from "../components/common/Brand";
import ThemeControl from "../components/common/ThemeControl";

export default function PublicLayout({ theme }) {
  return (
    <>
      <header className="site-header">
        <div className="site-bar">
          <Brand to="/signin" />
          <ThemeControl {...theme} />
        </div>
      </header>
      <main className="auth-layout">
        <div className="auth-art" aria-hidden="true">
          <img src="/editorial-hero.jpg" alt="" width="1200" height="800" />
        </div>
        <div className="auth-content"><Outlet /></div>
      </main>
    </>
  );
}
