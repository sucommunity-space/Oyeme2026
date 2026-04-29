import apiClient from "../apiClient";

// Registro
export const register = async (data) => {
  const response = await apiClient.post("/api/register", data);
  if (response.data.token) {
    localStorage.setItem("auth_token", response.data.token);
  }
  return response.data;
};

// Login
export const login = async (data) => {
  const response = await apiClient.post("/api/login", data);
  if (response.data.token) {
    localStorage.setItem("auth_token", response.data.token);
  }
  return response.data;
};

// Logout
export const logout = async () => {
  try {
    await apiClient.post("/api/logout");
  } catch (error) {
    console.error("Error al cerrar sesión", error);
  } finally {
    localStorage.removeItem("auth_token");
  }
};

// Usuario autenticado
export const getUser = () => {
  return apiClient.get("/api/user");
};
