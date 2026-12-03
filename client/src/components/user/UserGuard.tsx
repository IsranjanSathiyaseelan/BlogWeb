import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

const UserGuard = () => {
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) return <div className="page" role="status">Checking your session…</div>;
  if (!user) return <Navigate to="/signin" replace state={{ from: location }} />;

  return <Outlet />;
};

export default UserGuard;
