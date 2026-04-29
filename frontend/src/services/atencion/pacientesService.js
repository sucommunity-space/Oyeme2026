// frontend/src/services/atencion/pacientesService.js
import apiClient from "@/apiClient";

/**
 * Lista los pacientes que el staff autenticado puede ver
 * (según asignaciones en asignacion_staff).
 * @param {{ q?: string }} params
 * @returns {Promise<{ total:number, items:Array }>}
 */
export async function fetchPacientesAsignados(params = {}) {
    const { data } = await apiClient.get("/api/staff/pacientes", { params });
    return data;
}

/**
 * Detalle completo de un paciente (para modal "Ver detalles").
 * @param {number|string} pacienteId
 */
export async function fetchPacienteDetalle(pacienteId) {
    if (!pacienteId) throw new Error("pacienteId requerido");
    const { data } = await apiClient.get(`/api/staff/pacientes/${pacienteId}`);
    return data;
}

/**
 * Último Test TCA del paciente (para modal "Ver test").
 * @param {number|string} pacienteId
 
export async function fetchPacienteUltimoTca(pacienteId) {
  if (!pacienteId) throw new Error("pacienteId requerido");
  const { data } = await apiClient.get(`/api/staff/pacientes/${pacienteId}/tca`);
  return data;
}*/

// ÚLTIMO TCA del paciente (ruta nueva que definiste)
export async function fetchPacienteUltimoTca(id) {
    const { data } = await apiClient.get(`/api/staff/pacientes/${id}/tca`);
    // Espera: { paciente_id, fecha, respuesta: {p1..p20} | null }
    return data;
}

/* ===== Helpers opcionales para la UI ===== */

/** Nombre completo con fallback (el index ya entrega 'nombre' concatenado) */
export function nombreCompletoPaciente(item) {
    if (item?.nombre) return item.nombre;
    const n = [item?.nombre, item?.apellido_paterno, item?.apellido_materno]
        .filter(Boolean)
        .join(" ");
    return n || "";
}

/** Calcula edad desde YYYY-MM-DD (si te sirve en la tarjeta) */
export function calcularEdad(fechaNacimiento) {
    if (!fechaNacimiento) return null;
    const fn = new Date(fechaNacimiento);
    if (Number.isNaN(fn.getTime())) return null;
    const hoy = new Date();
    let edad = hoy.getFullYear() - fn.getFullYear();
    const m = hoy.getMonth() - fn.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < fn.getDate())) edad--;
    return edad;
}
