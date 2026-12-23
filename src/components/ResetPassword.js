import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api, { errorMessage, usePageTitle } from "../api";

const ResetPassword = () => {
  usePageTitle("Reset Password");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setMessage(""); setError("");
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/reset-password", { token, password });
      setMessage(data.message);
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) { setError(errorMessage(err, "Could not reset password.")); }
    finally { setLoading(false); }
  };

  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-light">
      <div className="card shadow-lg p-4" style={{ width: "400px", maxWidth: "92vw", borderRadius: "15px" }}>
        <h3 className="text-center mb-4">Reset Password</h3>
        {!token && <div className="alert alert-warning">This link is missing its reset token. <Link to="/forgot-password">Request a new reset link</Link>.</div>}
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3"><label className="form-label">New password</label>
            <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" required /></div>
          <div className="mb-3"><label className="form-label">Confirm new password</label>
            <input type="password" className="form-control" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat new password" required /></div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading || !token}>{loading ? "Updating..." : "Set new password"}</button>
        </form>
        <p className="text-center mt-3"><Link to="/login">Back to login</Link></p>
      </div>
    </div>
  );
};
export default ResetPassword;
