import apiClient from "../../apiClient";

// Obtener opciones de staff por categoría
export async function getOpcionesStaff() {
  const response = await apiClient.get("/api/staff/opciones");
  return response.data;
}

// Obtener asignación actual del usuario
export async function getAsignacionStaff() {
  const response = await apiClient.get("/api/staff/asignacion");
  return response.data;
}

// Guardar asignación
export async function saveAsignacionStaff(data) {
  const response = await apiClient.post("/api/staff/asignacion", data);
  return response.data;
}
