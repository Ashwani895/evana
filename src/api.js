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

export const EVENT_TYPES = [
  "Weddings", "Corporate Events", "Birthday Parties", "Concerts",
  "Exhibitions", "Conferences", "Private Parties", "Trade Shows", "Seminars", "Festivals",
];

export function storeAuth(token, user) {
  if (token) localStorage.setItem("token", token);
  if (user?.name) localStorage.setItem("username", user.name);
  if (user?.role) localStorage.setItem("role", user.role);
  window.dispatchEvent(new Event("evana-auth-changed"));
}

export function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("role");
  window.dispatchEvent(new Event("evana-auth-changed"));
}

export const errorMessage = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || fallback;

export default api;
