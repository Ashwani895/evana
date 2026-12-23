import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import evanaLogo from "../images/evana.png";
import api, { clearAuth, CITIES, getSelectedLocation, setSelectedLocation } from "../api";
import "./Navbar.css";

const Navbar = ({ onRoleUpdate }) => {
  const navigate = useNavigate();
  const route = useLocation();
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [username, setUsername] = useState(localStorage.getItem("username"));
  const [role, setRole] = useState(localStorage.getItem("role"));
  const [isManager, setIsManager] = useState(false);
  const [location, setLocation] = useState(getSelectedLocation());
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState({ chat: 0, notifications: 0 });

  useEffect(() => { setMenuOpen(false); }, [route.pathname]);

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
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("evana-auth-changed", sync);
      window.removeEventListener("evana-location-changed", syncLocation);
    };
  }, []);

  useEffect(() => {
    if (!token) { setIsManager(false); return; }
    api.get("/event-manager/status")
      .then((res) => setIsManager(!!res.data.registered))
      .catch(() => setIsManager(false));
  }, [token, role]);

  // Unread badges for Chat / Notifications, refreshed periodically.
  useEffect(() => {
    if (!token) { setUnread({ chat: 0, notifications: 0 }); return; }
    let cancelled = false;
    const load = () => {
      if (document.hidden) return;
      Promise.allSettled([api.get("/chat/unread-count"), api.get("/notifications")]).then(([c, n]) => {
        if (cancelled) return;
        setUnread({
          chat: c.status === "fulfilled" ? c.value.data.unreadCount || 0 : 0,
          notifications: n.status === "fulfilled" ? n.value.data.unreadCount || 0 : 0,
        });
      });
    };
    load();
    const t = setInterval(load, 30000);
    return () => { cancelled = true; clearInterval(t); };
  }, [token, route.pathname]);

  const handleLogout = () => { clearAuth({ userLogout: true }); onRoleUpdate && onRoleUpdate(""); navigate("/login"); };
  const changeLocation = (city) => {
    setLocation(city);
    setSelectedLocation(city);
    navigate(city ? `/hire?location=${encodeURIComponent(city)}` : "/hire");
  };

  const links = [
    { to: "/", label: "Home", end: true },
    { to: "/hire", label: "Hire" },
    ...(!token ? [
      { to: "/services", label: "Services" },
      { to: "/about", label: "About" },
      { to: "/contact", label: "Contact" },
    ] : []),
    ...(role === "admin" ? [{ to: "/admin", label: "Admin Panel", className: "admin-link" }] : []),
    ...(token ? [{ to: "/dashboard", label: "My Bookings" }] : []),
    ...(token && (isManager || role === "event_manager") ? [{ to: "/event-manager-dashboard", label: "Manager Dashboard" }] : []),
    ...(token && !isManager && role !== "admin" ? [{ to: "/register-organizer", label: "Register as Organizer" }] : []),
    ...(token ? [{ to: "/chat", label: "Chat", badge: unread.chat }, { to: "/notifications", label: "Notifications", badge: unread.notifications }] : []),
  ];

  const locationSelect = (
    <label className="evana-location">
      <i className="bi bi-geo-alt-fill" aria-hidden="true"></i>
      <select value={location} aria-label="Select Location" onChange={(e) => changeLocation(e.target.value)}>
        <option value="">All Locations</option>
        {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
      </select>
    </label>
  );

  const authActions = !token ? (
    <>
      <Link to="/login" className="evana-btn evana-btn-outline">Login</Link>
      <Link to="/signup" className="evana-btn evana-btn-dark">Sign up</Link>
    </>
  ) : (
    <div className="evana-user">
      <span className="evana-user-name"><i className="bi bi-person-circle" aria-hidden="true"></i>{username || "User"}</span>
      <button type="button" className="evana-btn evana-btn-logout" onClick={handleLogout}>Logout</button>
    </div>
  );

  return (
    <header className="evana-navbar">
      <div className="evana-navbar-inner">
        <Link className="evana-brand" to="/">
          <img src={evanaLogo} alt="Evana" />
          <span>Evana</span>
        </Link>

        <nav aria-label="Main">
          <ul className="evana-links">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end} className={({ isActive }) => `${l.className || ""} ${isActive ? "active" : ""}`.trim()}>
                  {l.label}
                  {l.badge > 0 && <span className="evana-badge" aria-label={`${l.badge} unread`}>{l.badge > 99 ? "99+" : l.badge}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="evana-actions">
          {locationSelect}
          {authActions}
        </div>

        <button type="button" className="evana-toggler" aria-label="Toggle navigation" aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}>
          <i className={`bi ${menuOpen ? "bi-x-lg" : "bi-list"}`} aria-hidden="true"></i>
        </button>
      </div>

      <div className={`evana-mobile ${menuOpen ? "open" : ""}`}>
        <nav aria-label="Mobile">
          {links.map((l) => <Link key={l.to} to={l.to}>{l.label}{l.badge > 0 && <span className="evana-badge">{l.badge > 99 ? "99+" : l.badge}</span>}</Link>)}
        </nav>
        {locationSelect}
        <div className="evana-mobile-actions">{authActions}</div>
      </div>
    </header>
  );
};

export default Navbar;
