import { useEffect } from "react";
import axios from "axios";

// Single API base URL for the whole frontend.
// Set REACT_APP_API_URL in the root .env for local dev (see .env.example).
export const API_URL = (process.env.REACT_APP_API_URL || "https://evana-spk5.onrender.com").replace(/\/$/, "");

const api = axios.create({ baseURL: `${API_URL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired/invalid session: clear auth and send the user to login (once),
// preserving where they were. Auth endpoints themselves are exempt so a
// wrong-password 400/401 still shows inline on the login form.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err?.config?.url || "";
    const isAuthCall = /\/auth\/(login|register|forgot-password|reset-password)/.test(url);
    if (err?.response?.status === 401 && localStorage.getItem("token") && !isAuthCall) {
      clearAuth();
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      if (!window.location.pathname.startsWith("/login")) window.location.assign(`/login?next=${next}`);
    }
    return Promise.reject(err);
  }
);

// Only allow internal redirect targets after login (no open redirects).
export function safeNext(next, fallback = "/dashboard") {
  if (!next || typeof next !== "string") return fallback;
  return next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

// Normalise a user-entered website to a safe http(s) href, or null.
export function websiteHref(value) {
  const v = String(value || "").trim();
  if (!v) return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withScheme);
    return ["http:", "https:"].includes(u.protocol) && u.hostname.includes(".") ? u.toString() : null;
  } catch { return null; }
}

export const EVENT_TYPES = [
  "Weddings", "Corporate Events", "Birthday Parties", "Concerts",
  "Exhibitions", "Conferences", "Private Parties", "Trade Shows", "Seminars", "Festivals",
];

export const CITIES = [
  "Delhi", "Noida", "Bengaluru", "Mumbai", "Chennai", "Hyderabad",
  "Kolkata", "Pune", "Ahmedabad", "Jaipur", "Lucknow",
];

// The client's selected city, shared across navbar / home / hire page.
export function getSelectedLocation() {
  return localStorage.getItem("evana_location") || "";
}
export function setSelectedLocation(city) {
  if (city) localStorage.setItem("evana_location", city);
  else localStorage.removeItem("evana_location");
  window.dispatchEvent(new CustomEvent("evana-location-changed", { detail: city || "" }));
}

// Start (or fetch) a chat and return its conversation id.
export async function startChat(payload) {
  const res = await api.post("/chat/conversations", payload);
  return res.data.data._id;
}

export function storeAuth(token, user) {
  if (token) localStorage.setItem("token", token);
  if (user?.name) localStorage.setItem("username", user.name);
  if (user?.role) localStorage.setItem("role", user.role);
  if (user?.email) localStorage.setItem("email", user.email);
  window.dispatchEvent(new Event("evana-auth-changed"));
}

export function clearAuth({ userLogout = false } = {}) {
  // Flag so ProtectedRoute does not treat a deliberate logout as an
  // expired session and bounce the next login back to this page.
  if (userLogout) sessionStorage.setItem("evana_logout", "1");
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("role");
  localStorage.removeItem("email");
  window.dispatchEvent(new Event("evana-auth-changed"));
}

export const errorMessage = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || fallback;

export default api;

// Per-page document title, e.g. usePageTitle("Hire Event Organizers").
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Evana` : "Evana — Hire Event Organizers in India";
  }, [title]);
}

// Per-page title + meta description (restores the site default on unmount).
export function usePageMeta(title, description) {
  useEffect(() => {
    document.title = title ? `${title} — Evana` : "Evana — Hire Event Organizers in India";
    const tag = document.querySelector('meta[name="description"]');
    if (!tag || !description) return undefined;
    const previous = tag.getAttribute("content");
    tag.setAttribute("content", description);
    return () => { if (previous) tag.setAttribute("content", previous); };
  }, [title, description]);
}

// Phone helpers: tel: link keeps +/digits; WhatsApp needs digits only
// (assume India +91 when a bare 10-digit number is given).
export const telHref = (phone) => `tel:${String(phone || "").replace(/[^\d+]/g, "")}`;
export const whatsappHref = (phone) => {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  return `https://wa.me/${digits}`;
};
