import apiClient from "../apiClient";

export const registrarUsuario = async (data) => {
  const response = await apiClient.post("/api/register", data);
  if (response.data.token) {
    localStorage.setItem("auth_token", response.data.token);
  }
  return response.data;
};
