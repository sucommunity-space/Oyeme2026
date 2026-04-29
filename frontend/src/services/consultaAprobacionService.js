import apiClient from "../apiClient"; // mismo que usas para login y menú

export async function getConsultaAprobacion(params = {}) {
  const res = await apiClient.get("/api/consulta-aprobacion", { params });
  return res.data;
}

export async function cambiarEstadoUsuario(id) {
  const res = await apiClient.patch(`/api/consulta-aprobacion/${id}/cambiar-estado`);
  return res.data;
}
