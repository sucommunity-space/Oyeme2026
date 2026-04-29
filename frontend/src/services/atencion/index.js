import apiClient from "../../apiClient";

export const atencionService = {
  // Gestión de Pacientes
  getPacientes: async (search = '') => {
    const res = await apiClient.get('/api/atencion/pacientes', {
      params: { search }
    });
    return res.data?.data || [];
  },

  getPaciente: async (id) => {
    const res = await apiClient.get(`/api/atencion/pacientes/${id}`);
    return res.data?.data || null;
  },

  // Historial de Atención
  getHistorial: async (pacienteId) => {
    const res = await apiClient.get(`/api/atencion/historial/${pacienteId}`);
    return res.data?.data || [];
  },

  getAtencion: async (id) => {
    const res = await apiClient.get(`/api/atencion/historial/detalle/${id}`);
    return res.data?.data || null;
  },

  // Registrar Atención
  createAtencion: async (pacienteId, data) => {
    const res = await apiClient.post(`/api/atencion/registrar/${pacienteId}`, data);
    return res.data?.data || null;
  },

  // Registrar Recomendación
  createRecomendacion: async (atencionId, data) => {
    const res = await apiClient.post(`/api/atencion/recomendaciones/${atencionId}`, data);
    return res.data?.data || null;
  },

  getRecomendaciones: async (atencionId) => {
    const res = await apiClient.get(`/api/atencion/recomendaciones/${atencionId}`);
    return res.data?.data || [];
  }
};