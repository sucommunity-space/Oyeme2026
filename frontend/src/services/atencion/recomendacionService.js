import apiClient from "../../apiClient";

// Obtener beneficiarios (pacientes y apoderados)
export async function getBeneficiariosRecomendacion() {
  const res = await apiClient.get("/api/recomendacion/beneficiarios");
  return res.data;
}

// Listar recomendaciones
export async function getRecomendaciones() {
  const res = await apiClient.get("/api/recomendacion");
  return res.data;
}

// Guardar nueva recomendación
export async function saveRecomendacion(data) {
  const res = await apiClient.post("/api/recomendacion", data);
  return res.data;
}

// Subir archivos a una recomendación
export async function uploadArchivosRecomendacion(id, archivos) {
  const formData = new FormData();
  archivos.forEach((file) => formData.append("archivos[]", file));

  const res = await apiClient.post(`/api/recomendacion/${id}/archivos`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

// Listar archivos de una recomendación
export async function getArchivosRecomendacion(id) {
  const res = await apiClient.get(`/api/recomendacion/${id}/archivos`);
  return res.data;
}
