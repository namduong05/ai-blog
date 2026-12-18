import { Navigate, Outlet } from "react-router";
import authStore from "../store/authStore";

const ProtectedRoutes = ({ adminOnly = false }) => {
  const user = authStore((state) => state.user);
  if (!user) {
    return <Navigate to="/signin" />;
  }
  if (adminOnly && user.role !== 1) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

export default ProtectedRoutes;
