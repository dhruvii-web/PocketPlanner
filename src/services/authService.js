import api from "./api";

export const registerUser = async ({ fullName, email, password }) => {
  const { data } = await api.post("/auth/register", { fullName, email, password });
  if (data.token) {
    localStorage.setItem("token", data.token);
  }
  if (data.user) {
    localStorage.setItem("user", JSON.stringify(data.user));
  }
  return data;
};

export const loginUser = async ({ email, password }) => {
  const { data } = await api.post("/auth/login", { email, password });
  if (data.token) {
    localStorage.setItem("token", data.token);
  }
  if (data.user) {
    localStorage.setItem("user", JSON.stringify(data.user));
  }
  return data;
};

export const getProfile = async () => {
  const { data } = await api.get("/users/profile");
  if (data.user) {
    localStorage.setItem("user", JSON.stringify(data.user));
  }
  return data.user;
};

export const updateProfile = async (updates) => {
  const { data } = await api.put("/users/profile", updates);
  if (data.user) {
    localStorage.setItem("user", JSON.stringify(data.user));
  }
  return data.user;
};

export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
