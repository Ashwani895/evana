import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api, { errorMessage, storeAuth, usePageTitle } from "../api";

const Signup = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });
  
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  usePageTitle("Sign Up");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    if (formData.password !== formData.confirmPassword) { setError("Passwords do not match"); return; }
    if (formData.password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", { name: formData.name.trim(), email: formData.email.trim(), password: formData.password });
      // Register returns a token: log the new user straight in.
      if (data.token) storeAuth(data.token, data.user);
      setSuccess("Account created successfully! Taking you to your dashboard...");
      setTimeout(() => navigate(data.token ? "/dashboard" : "/login"), 900);
    } catch (err) {
      setError(errorMessage(err, "Something went wrong"));
    } finally { setLoading(false); }
  };

  return (
    <section className="py-5 bg-light" id="signup">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-10 col-lg-8 col-xl-6">
            <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
              <div className="bg-primary p-1"></div>
              
              <div className="card-body p-4 p-lg-5">
                <div className="text-center mb-4">
                  <div className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 p-3 rounded-circle mb-3">
                    <i className="bi bi-person-plus text-primary fs-3"></i>
                  </div>
                  <h2 className="fw-bold">Create Account</h2>
                  <p className="text-muted">Join Evana to start planning your events</p>
                </div>
                
                {success && <div className="alert alert-success" role="alert">
                  <i className="bi bi-check-circle-fill me-2"></i>{success}
                </div>}
                {error && <div className="alert alert-danger" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>{error}
                </div>}
                
                <form onSubmit={handleSubmit}>
                  <div className="form-floating mb-3">
                    <input
                      type="text"
                      className="form-control"
                      id="floatingName"
                      name="name" autoComplete="name"
                      placeholder="Full Name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                    <label htmlFor="floatingName">
                      <i className="bi bi-person me-2 text-muted"></i>
                      Full Name
                    </label>
                  </div>

                  <div className="form-floating mb-3">
                    <input
                      type="email"
                      className="form-control"
                      id="floatingEmail"
                      name="email" autoComplete="email"
                      placeholder="Email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                    <label htmlFor="floatingEmail">
                      <i className="bi bi-envelope me-2 text-muted"></i>
                      Email Address
                    </label>
                  </div>

                  <div className="form-floating mb-3 position-relative">
                    <input
                      type={passwordVisible ? "text" : "password"}
                      className="form-control"
                      id="floatingPassword"
                      name="password" autoComplete="new-password"
                      placeholder="Password (at least 6 characters)"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      minLength="6"
                    />
                    <label htmlFor="floatingPassword">
                      <i className="bi bi-lock me-2 text-muted"></i>
                      Password
                    </label>
                    <button 
                      type="button"
                      className="btn position-absolute top-50 end-0 translate-middle-y me-2 text-muted border-0 bg-transparent"
                      onClick={togglePasswordVisibility}
                      aria-label={passwordVisible ? "Hide password" : "Show password"}
                    >
                      <i className={`bi ${passwordVisible ? "bi-eye-slash" : "bi-eye"}`}></i>
                    </button>
                  </div>

                  <div className="form-floating mb-4">
                    <input
                      type="password"
                      className="form-control"
                      id="floatingConfirmPassword"
                      name="confirmPassword"
                      placeholder="Confirm Password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                    />
                    <label htmlFor="floatingConfirmPassword">
                      <i className="bi bi-shield-lock me-2 text-muted"></i>
                      Confirm Password
                    </label>
                  </div>

                  <div className="form-check mb-4">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="termsCheck" 
                      required
                    />
                    <label className="form-check-label text-muted" htmlFor="termsCheck">
                      I agree to the{" "}
                      <Link to="/terms" target="_blank" rel="noreferrer">Terms of Service</Link>{" "}
                      and{" "}
                      <Link to="/privacy" target="_blank" rel="noreferrer">Privacy Policy</Link>
                    </label>
                  </div>

                  <div className="d-grid">
                    <button 
                      type="submit" 
                      className="btn btn-primary btn-lg rounded-pill py-3"
                      disabled={loading}
                    >
                      {loading ? "Creating Account..." : "Sign Up"}
                    </button>
                  </div>
                </form>


                <div className="text-center mt-4">
                  <p className="mb-0 text-muted">
                    Already have an account?{" "}
                    <Link to="/login" className="text-decoration-none fw-semibold">
                      Log In
                    </Link>
                  </p>
                </div>
              </div>
            </div>

            <div className="text-center mt-3">
              <small className="text-muted d-flex align-items-center justify-content-center">
                <i className="bi bi-shield-lock me-1"></i>
                Your information is secure and encrypted
              </small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Signup;