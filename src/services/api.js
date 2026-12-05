
import axios from "axios";

const baseURL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/$/, "");

const api = axios.create({
  baseURL: baseURL.endsWith("/api")
    ? baseURL
    : `${baseURL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401 && typeof window !== "undefined") {
      const requestUrl = error?.config?.url || "";

      if (
        !requestUrl.includes("/auth/login") &&
        !requestUrl.includes("/auth/register")
      ) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(
          new CustomEvent("auth:unauthorized")
        );
      }
    }

    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Request failed. Please try again.";

    error.userMessage = message;
    return Promise.reject(error);
  }
);

export default api;
  it 