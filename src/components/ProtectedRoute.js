import React from "react";
import { Navigate, useLocation } from "react-router-dom";

// requiredRole may be a string or an array of allowed roles.
const ProtectedRoute = ({ children, requiredRole }) => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const location = useLocation();
  if (!token) {
    if (sessionStorage.getItem("evana_logout")) {
      sessionStorage.removeItem("evana_logout");
      return <Navigate to="/login" replace />;
    }
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  const allowed = !requiredRole ? null : (Array.isArray(requiredRole) ? requiredRole : [requiredRole]);
  if (allowed && !allowed.includes(role)) {
    return <Navigate to={role === "admin" ? "/admin" : "/dashboard"} replace />;
  }
  return children;
};
export default ProtectedRoute;
