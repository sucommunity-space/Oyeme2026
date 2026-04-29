import apiClient from "../../apiClient";

// Obtener beneficiarios (apoderados y pacientes asignados)
export async function getBeneficiariosAtencion() {
  const response = await apiClient.get("/api/atencion/beneficiarios");
  return response.data;
}

// Listar atenciones del facilitador
export async function getAtenciones() {
  const response = await apiClient.get("/api/atencion");
  return response.data;
}

// Guardar nueva atención
export async function saveAtencion(data) {
  const response = await apiClient.post("/api/atencion", data);
  return response.data;
}

// Subir archivos a una atención
export async function uploadArchivosAtencion(atencionId, files) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("archivos[]", file);
  });

  const response = await apiClient.post(`/api/atencion/${atencionId}/archivos`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
}

// Listar archivos de una atención
export async function getArchivosAtencion(atencionId) {
  const response = await apiClient.get(`/api/atencion/${atencionId}/archivos`);
  return response.data;
}
