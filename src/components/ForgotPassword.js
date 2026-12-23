import React, { useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage, usePageTitle } from "../api";

const ForgotPassword = () => {
  usePageTitle("Forgot Password");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setMessage(""); setError("");
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err) { setError(errorMessage(err, "Something went wrong. Please try again.")); }
    finally { setLoading(false); }
  };

  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-light">
      <div className="card shadow-lg p-4" style={{ width: "400px", maxWidth: "92vw", borderRadius: "15px" }}>
        <h3 className="text-center mb-3">Forgot Password</h3>
        <p className="text-muted text-center">Enter your account email and we will send you a reset link.</p>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3"><label className="form-label">Email</label>
            <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required /></div>
          <button type="submit" className="btn btn-primary w-100" disabled={loading}>{loading ? "Sending..." : "Send reset link"}</button>
        </form>
        <p className="text-center mt-3">Remembered it? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
};
export default ForgotPassword;
