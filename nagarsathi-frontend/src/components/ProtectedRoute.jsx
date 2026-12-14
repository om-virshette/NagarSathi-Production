
import { Navigate, useLocation } from "react-router-dom";

const DASHBOARD_ROUTES = {
  CITIZEN: "/citizen/dashboard",
  WORKER: "/worker/dashboard",
  STAFF: "/staff/dashboard",
  ADMIN: "/admin/dashboard",
};

export default function ProtectedRoute({
  children,
  allowedRoles = [],
}) {
  const location = useLocation();

  const token = localStorage.getItem("access_token");
  const savedUser = localStorage.getItem("user");

  let user = null;

  try {
    user = savedUser ? JSON.parse(savedUser) : null;
  } catch {
    user = null;
  }

  if (!token || !user?.role) {
    const loginPath = location.pathname.startsWith("/admin")
      ? "/admin"
      : "/login";

    return <Navigate to={loginPath} replace />;
  }

  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <Navigate
        to={DASHBOARD_ROUTES[user.role] || "/login"}
        replace
      />
    );
  }

  return children;
}
