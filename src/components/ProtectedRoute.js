import React from "react";
import { Navigate } from "react-router-dom";

// requiredRole may be a string or an array of allowed roles.
const ProtectedRoute = ({ children, requiredRole }) => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  if (!token) return <Navigate to="/login" replace />;
  const allowed = !requiredRole ? null : (Array.isArray(requiredRole) ? requiredRole : [requiredRole]);
  if (allowed && !allowed.includes(role)) {
    return <Navigate to={role === "admin" ? "/admin" : "/dashboard"} replace />;
  }
  return children;
};
export default ProtectedRoute;
