import React, { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import api, { storeAuth, errorMessage, usePageTitle, safeNext } from "../api";

const homeFor = (role) => role === "admin" ? "/admin" : role === "event_manager" ? "/event-manager-dashboard" : "/dashboard";

const Login = ({ setRole }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get("next");
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  usePageTitle("Login");
  if (localStorage.getItem("token")) return <Navigate to={safeNext(next, homeFor(localStorage.getItem("role")))} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setMessage("");
    try {
      const { data } = await api.post("/auth/login", formData);
      storeAuth(data.token, data.user);
      setRole && setRole(data.user.role);
      navigate(safeNext(next, homeFor(data.user.role)));
    } catch (err) { setMessage(errorMessage(err, "Login failed")); }
    finally { setLoading(false); }
  };

  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-light">
      <div className="card shadow-lg p-4" style={{ width: "400px", maxWidth: "92vw", borderRadius: "15px" }}>
        <h3 className="text-center mb-4">Welcome Back</h3>
        {message && <div className="alert alert-danger">{message}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3"><label className="form-label" htmlFor="login-email">Email</label>
            <input id="login-email" autoComplete="email" type="email" name="email" className="form-control" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="Enter your email" required /></div>
          <div className="mb-3"><label className="form-label" htmlFor="login-password">Password</label>
            <input id="login-password" autoComplete="current-password" type="password" name="password" className="form-control" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="Enter your password" required /></div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
        </form>
        <p className="text-center mt-3 mb-1"><Link to="/forgot-password">Forgot password?</Link></p>
        <p className="text-center">Don't have an account? <Link to="/signup">Sign Up</Link></p>
      </div>
    </div>
  );
};
export default Login;
