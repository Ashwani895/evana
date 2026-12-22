import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import evanaLogo from "../images/evana.png";
import api, { clearAuth, CITIES, getSelectedLocation, setSelectedLocation } from "../api";

const Navbar = ({ onRoleUpdate }) => {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [username, setUsername] = useState(localStorage.getItem("username"));
  const [role, setRole] = useState(localStorage.getItem("role"));
  const [isManager, setIsManager] = useState(false);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState(getSelectedLocation());

  useEffect(() => {
    const sync = () => {
      setToken(localStorage.getItem("token"));
      setUsername(localStorage.getItem("username"));
      setRole(localStorage.getItem("role"));
    };
    const syncLocation = () => setLocation(getSelectedLocation());
    window.addEventListener("storage", sync);
    window.addEventListener("evana-auth-changed", sync);
    window.addEventListener("evana-location-changed", syncLocation);
    sync();
    return () => { window.removeEventListener("storage", sync); window.removeEventListener("evana-auth-changed", sync); window.removeEventListener("evana-location-changed", syncLocation); };
  }, []);

  useEffect(() => {
    if (!token) { setIsManager(false); return; }
    api.get("/event-manager/status")
      .then((res) => setIsManager(!!res.data.registered))
      .catch(() => setIsManager(false));
  }, [token, role]);

  const handleLogout = () => { clearAuth(); onRoleUpdate && onRoleUpdate(""); navigate("/login"); };
  const submitSearch = (e) => { e.preventDefault(); navigate(search ? `/hire?search=${encodeURIComponent(search)}` : "/hire"); };
  const changeLocation = (city) => {
    setLocation(city);
    setSelectedLocation(city);
    navigate(city ? `/hire?location=${encodeURIComponent(city)}` : "/hire");
  };

  return (
    <nav className="navbar navbar-expand-lg bg-white navbar-light shadow-sm">
      <div className="container-fluid px-4">
        <Link className="navbar-brand fw-bold text-black fs-3 d-flex align-items-center" to="/">
          <img src={evanaLogo} alt="Evana Logo" style={{ height: "40px", marginRight: "8px" }} /> Evana
        </Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item"><Link className="nav-link text-black" to="/">Home</Link></li>
            <li className="nav-item"><Link className="nav-link text-black fw-bold" to="/hire">Hire</Link></li>
            <li className="nav-item"><Link className="nav-link text-black" to="/services">Services</Link></li>
            <li className="nav-item"><Link className="nav-link text-black" to="/about">About</Link></li>
            <li className="nav-item"><Link className="nav-link text-black" to="/contact">Contact</Link></li>
            {role === "admin" && <li className="nav-item"><Link className="nav-link text-danger fw-bold" to="/admin">Admin Panel</Link></li>}
            {token && <li className="nav-item"><Link className="nav-link text-black" to="/dashboard">My Bookings</Link></li>}
            {token && (isManager || role === "event_manager") && <li className="nav-item"><Link className="nav-link text-black" to="/event-manager-dashboard">Manager Dashboard</Link></li>}
            {token && !isManager && role !== "admin" && <li className="nav-item"><Link className="nav-link text-black" to="/register-organizer">Register as Organizer</Link></li>}
            {token && <li className="nav-item"><Link className="nav-link text-black" to="/chat">Chat</Link></li>}
            {token && <li className="nav-item"><Link className="nav-link text-black" to="/notifications">Notifications</Link></li>}
          </ul>
          <form className="input-group mx-3" style={{ maxWidth: "260px" }} onSubmit={submitSearch}>
            <input type="search" className="form-control" placeholder="Search event managers..." aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button className="btn btn-outline-secondary" type="submit" aria-label="Search"><i className="bi bi-search"></i></button>
          </form>
          <select className="form-select me-3" style={{ maxWidth: "170px" }} value={location} aria-label="Select Location"
            onChange={(e) => changeLocation(e.target.value)}>
            <option value="">All Locations</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
          {!token ? (
            <><Link to="/signup" className="btn btn-dark me-2">Signup</Link><Link to="/login" className="btn btn-outline-dark">Login</Link></>
          ) : (
            <div className="d-flex align-items-center" style={{ gap: "0.75rem", whiteSpace: "nowrap" }}>
              <span className="d-flex align-items-center fw-semibold" style={{ gap: "0.4rem" }}>
                <i className="bi bi-person-circle" style={{ fontSize: "1.3rem" }}></i>{username || "User"}
              </span>
              <button className="btn btn-danger btn-sm" onClick={handleLogout}>Logout</button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
export default Navbar;
