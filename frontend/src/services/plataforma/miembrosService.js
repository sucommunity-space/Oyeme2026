import apiClient from "../../apiClient";

// Apoderados
export async function getApoderados(params = {}) {
  const res = await apiClient.get("/api/miembros/apoderados", { params });
  return res.data;
}
export async function getApoderadoDetalle(id) {
  const res = await apiClient.get(`/api/miembros/apoderados/${id}`);
  return res.data;
}

// Pacientes
export async function getPacientes(params = {}) {
  const res = await apiClient.get("/api/miembros/pacientes", { params });
  return res.data;
}
export async function getPacienteDetalle(id) {
  const res = await apiClient.get(`/api/miembros/pacientes/${id}`);
  return res.data;
}

// Facilitadores
export async function getFacilitadores(params = {}) {
  const res = await apiClient.get("/api/miembros/facilitadores", { params });
  return res.data;
}
export async function getFacilitadorDetalle(id) {
  const res = await apiClient.get(`/api/miembros/facilitadores/${id}`);
  return res.data;
}

// Mentores
export async function getMentores(params = {}) {
  const res = await apiClient.get("/api/miembros/mentores", { params });
  return res.data;
}
export async function getMentorDetalle(id) {
  const res = await apiClient.get(`/api/miembros/mentores/${id}`);
  return res.data;
}

// Operarios
export async function getOperarios(params = {}) {
  const res = await apiClient.get("/api/miembros/operarios", { params });
  return res.data;
}
export async function getOperarioDetalle(id) {
  const res = await apiClient.get(`/api/miembros/operarios/${id}`);
  return res.data;
}
