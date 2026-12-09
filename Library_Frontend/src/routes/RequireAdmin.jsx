import { Navigate, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth";

const RequireAdmin = () => {
  const { user } = useAuth();

  if (user?.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default RequireAdmin;
