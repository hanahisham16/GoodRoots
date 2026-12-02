
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useApp } from "../context/useApp.js";
import LoadingScreen from "../components/LoadingScreen.jsx";

function RequireAuth({ role }) {
  const { user, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== role) {
    return <Navigate to={`/dashboard/${user.role}`} replace />;
  }

  return <Outlet />;
}

export default RequireAuth;
