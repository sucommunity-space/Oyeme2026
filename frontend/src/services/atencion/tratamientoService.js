import apiClient from "../../apiClient";

// Obtener beneficiarios (apoderados y pacientes asignados)
export async function getBeneficiariosTratamiento() {
  const response = await apiClient.get("/api/tratamiento/beneficiarios");
  return response.data;
}

// Listar tratamientos del facilitador
export async function getTratamientos() {
  const response = await apiClient.get("/api/tratamiento");
  return response.data;
}

// Guardar nuevo tratamiento
export async function saveTratamiento(data) {
  const response = await apiClient.post("/api/tratamiento", data);
  return response.data;
}
