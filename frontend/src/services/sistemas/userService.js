import apiClient from "../../apiClient";

export async function getUsuarios(params = {}) {
  const response = await apiClient.get("/api/usuarios", { params });
  return response.data;
}
export async function getUsuario(id) {
  const response = await apiClient.get(`/api/usuarios/${id}`);
  return response.data;
}
export async function createUsuario(data) {
  const response = await apiClient.post("/api/usuarios", data);
  return response.data;
}
export async function updateUsuario(id, data) {
  const response = await apiClient.put(`/api/usuarios/${id}`, data);
  return response.data;
}
export async function deleteUsuario(id) {
  const response = await apiClient.delete(`/api/usuarios/${id}`);
  return response.data;
}

//nuevo: lista de roles (id, nombre)
export async function getRoles() {
  const response = await apiClient.get("/api/usuarios/roles");
  return response.data;
}
