import axios from "axios";
import config from "../config/env";

const api = axios.create({
  baseURL: config.apiUrl,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("serveos_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("serveos_token");
      localStorage.removeItem("serveos_user");
      // Intentionally avoiding window.location.href to prevent hard refresh loops.
      // AuthContext's onAuthStateChanged or React Router will handle the redirect centrally.
    }
    return Promise.reject(err);
  }
);

export default api;