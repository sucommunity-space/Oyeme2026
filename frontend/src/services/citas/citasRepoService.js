import apiClient from "@/apiClient";

/**
 * Lista citas del repositorio con filtros opcionales.
 * @param {Object} params
 * @returns {Promise<{data: Array, resumen: {programadas:number,pasadas:number,canceladas:number}}>}
 */
export async function fetchRepositorioCitas(params = {}) {
  const q = new URLSearchParams();

  const {
    estado = "",     // "", "programada","cancelada","realizada","no_asistio","pasadas"
    rol = "",        // "Terapeuta","Médico","Nutricionista","Mentor Familiar","Mentor de Pares","Doctora"
    desde = "",
    hasta = "",
    documento = "",
    pacienteId = "",
    apoderadoId = "",
    tz = "America/Lima",
  } = params;

  if (estado) q.set("estado", estado);
  if (rol) q.set("rol", rol);
  if (desde) q.set("desde", desde);
  if (hasta) q.set("hasta", hasta);
  if (documento) q.set("documento", documento);
  if (pacienteId) q.set("paciente_id", String(pacienteId));
  if (apoderadoId) q.set("apoderado_id", String(apoderadoId));
  if (tz) q.set("tz", tz);

  const { data } = await apiClient.get(`/api/citas/repositorio?${q.toString()}`);
  return data;
}
