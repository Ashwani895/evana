import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "./components/Cards.css";

import Login from "./components/Login";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Footer from "./components/Footer";
import Signup from "./components/Signup";
import About from "./components/About";
import Services from "./components/Services";
import Contact from "./components/Contact";
import RegisterOrganizer from "./components/RegisterOrganizer";
import ClientDashboard from "./components/ClientDashboard";
import EventManagerDashboard from "./components/EventManagerDashboard";
import Notification from "./components/Notification";
import HirePage from "./components/HirePage";
import ManagerProfile from "./components/ManagerProfile";
import AdminPanel from "./components/AdminPanel";
import ChatPage from "./components/ChatPage";
import ProtectedRoute from "./components/ProtectedRoute";
import Terms from "./components/Terms";
import Privacy from "./components/Privacy";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";
import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./components/NotFound";
import SeoLandingPage from "./components/SeoLandingPage";
import { useLocation } from "react-router-dom";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

function App() {
  const [role, setRole] = useState(localStorage.getItem("role") || "");
  useEffect(() => {
    if (role) localStorage.setItem("role", role);
    else localStorage.removeItem("role");
  }, [role]);

  return (
    <Router>
      <ErrorBoundary>
      <ScrollToTop />
      <Navbar role={role} onRoleUpdate={setRole} />
      <Routes>
        <Route path="/" element={<Hero />} />
        <Route path="/login" element={<Login setRole={setRole} />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/hire" element={<HirePage />} />
        <Route path="/wedding-organizers-delhi" element={<SeoLandingPage />} />
        <Route path="/wedding-organizers-noida" element={<SeoLandingPage />} />
        <Route path="/corporate-event-organizers-delhi" element={<SeoLandingPage />} />
        <Route path="/corporate-event-organizers-noida" element={<SeoLandingPage />} />
        <Route path="/managers/:id" element={<ManagerProfile />} />
        <Route path="/register-organizer" element={<ProtectedRoute><RegisterOrganizer onRoleUpdate={setRole} /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><ClientDashboard /></ProtectedRoute>} />
        <Route path="/my-bookings" element={<Navigate to="/dashboard" replace />} />
        <Route path="/event-manager-dashboard" element={<ProtectedRoute requiredRole={["event_manager", "admin"]}><EventManagerDashboard /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notification /></ProtectedRoute>} />
        <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
        <Route path="/chat/:id" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminPanel /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
      </ErrorBoundary>
    </Router>
  );
}
export default App;
