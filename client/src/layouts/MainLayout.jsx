import { Outlet } from "react-router";
import Header from "./Header";

export default function MainLayout({ theme }) {
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-panel focus:p-3">
        Chuyển đến nội dung
      </a>
      <Header theme={theme} />
      <main id="main-content" className="site-main">
        <Outlet />
      </main>
    </>
  );
}
