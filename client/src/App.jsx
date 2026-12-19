import { Routes, Route } from "react-router";
import { Toaster } from "sonner";
import { lazy, Suspense } from "react";

// --- CÁC COMPONENT LAYOUT / ROUTE CORES (Nên giữ nguyên import tĩnh nếu dùng thường xuyên) ---
import ProtectedRoutes from "./routes/ProtectedRoutes";
import PublicRoutes from "./routes/PublicRoutes";
import MainLayout from "./layouts/MainLayout";
import PublicLayout from "./layouts/PublicLayout";
import NotFound from "./pages/NotFound";
import PolicyLinks from "./components/common/PolicyLinks";
import CommunityPolicy from "./pages/CommunityPolicy";
import { useTheme } from "./hooks/useTheme";

// --- CẤU HÌNH LAZY LOAD CHO CÁC PAGES TRANH CHỦ, PROFILE, PUBLIC ---
const HomePage = lazy(() => import("./pages/HomePage"));
const Profile = lazy(() => import("./pages/auth/Profile"));
const CoinHistory = lazy(() => import("./pages/auth/CoinHistory"));
const PeopleProfile = lazy(() => import("./pages/auth/PeopleProfile"));
const Notifications = lazy(() => import("./pages/auth/Notifications"));
const ChangePassword = lazy(() => import("./pages/auth/ChangePassword"));
const VerifyUser = lazy(() => import("./pages/auth/VerifyUser"));

const SignIn = lazy(() => import("./pages/auth/SignIn"));
const SignUp = lazy(() => import("./pages/auth/SignUp"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));

// --- LAZY LOAD CHO CATEGORIES ---
const CategoryList = lazy(() => import("./pages/category/CategoryList"));
const AddCategory = lazy(() => import("./pages/category/AddCategory"));
const UpdateCategory = lazy(() => import("./pages/category/UpdateCategory"));

// --- LAZY LOAD CHO POSTS ---
const PostList = lazy(() => import("./pages/post/PostList"));
const AddPost = lazy(() => import("./pages/post/AddPost"));
const DetailPost = lazy(() => import("./pages/post/DetailPost"));
const UpdatePost = lazy(() => import("./pages/post/UpdatePost"));
const ReportQueue = lazy(() => import("./pages/post/ReportQueue"));
const AppealQueue = lazy(() => import("./pages/post/AppealQueue"));

function App() {
  const theme = useTheme();
  return (
    <>
      <Toaster position="bottom-right" richColors theme={theme.theme} closeButton
        containerAriaLabel="Thông báo" toastOptions={{ closeButtonAriaLabel: "Đóng thông báo" }} />
      <Suspense
        fallback={<div role="status" className="text-center p-8 text-muted">Đang tải trang…</div>}
      >
        <Routes>
          {/* Protected Routes */}
          <Route element={<ProtectedRoutes />}>
            <Route element={<MainLayout theme={theme} />}>
              <Route index element={<HomePage />} />
              <Route path="profile" element={<Profile />} />
              <Route path="coins" element={<CoinHistory />} />
              <Route path="people/:id" element={<PeopleProfile />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="change-password" element={<ChangePassword />} />
              <Route path="verify-user" element={<VerifyUser />} />

              {/* Categories */}
              <Route element={<ProtectedRoutes adminOnly />}>
                <Route path="moderation" element={<ReportQueue />} />
                <Route path="moderation/appeals" element={<AppealQueue />} />
                <Route path="categories" element={<CategoryList />} />
                <Route path="categories/new-category" element={<AddCategory />} />
                <Route path="categories/update-category/:id" element={<UpdateCategory />} />
              </Route>

              {/* Posts */}
              <Route path="posts" element={<PostList />} />
              <Route path="posts/new-post" element={<AddPost />} />
              <Route path="posts/:id" element={<DetailPost />} />
              <Route path="posts/update-post/:id" element={<UpdatePost />} />
            </Route>
          </Route>

          {/* Public Routes */}
          <Route element={<PublicRoutes />}>
            <Route element={<PublicLayout theme={theme} />}>
              <Route path="/signin" element={<SignIn />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>
          </Route>

          {/* NotFound Page */}
          <Route path="/chinh-sach" element={<CommunityPolicy />} />
          <Route path="/tieu-chuan-cong-dong" element={<CommunityPolicy standards />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <footer className="border-t border-line px-3 py-3"><div className="mx-auto max-w-7xl"><PolicyLinks /></div></footer>
    </>
  );
}

export default App;
