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

export const CITIES = [
  "Bengaluru", "Delhi", "Mumbai", "Chennai", "Hyderabad",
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

export function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("role");
  localStorage.removeItem("email");
  window.dispatchEvent(new Event("evana-auth-changed"));
}

export const errorMessage = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || fallback;

export default api;
