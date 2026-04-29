import apiClient from "@/apiClient";

/** Busca un paciente o apoderado por su DNI y obtiene el staff disponible */
export async function buscarPacientePorDni(numDocumento) {
  const { data } = await apiClient.post("/api/citas/asistida/buscar", { num_documento: numDocumento });
  return data;
}

/** Valida si el horario de la cita tiene solape y si cumple con la regla de 24 horas */
export async function validarCita(payload) {
  const { data } = await apiClient.post("/api/citas/asistida/validar", payload);
  return data;
}

/** Convierte un slot (start/end ISO) a payload para el backend */
export function buildCitaAsistidaPayloadFromSlot({
  slot,
  pacienteId,
  profesionalId,
  tz = "America/Lima",
  slotMinutos = 30,
  motivo = "",
  correoContacto = "",
  invitadosExtra = [],
}) {
  if (!slot?.start) throw new Error("slot.start es requerido");

  const startIso = String(slot.start);
  const endIso = slot?.end ? String(slot.end) : addMinutesISO(startIso, slotMinutos);

  // Para compatibilidad con tu backend actual (fecha + hora_inicio)
  const [fecha, timeWithOffset = ""] = startIso.split("T");
  const hora_inicio = timeWithOffset.slice(0, 5); // "HH:mm"

  const payload = {
    // --- forma NUEVA (recomendada) ---
    start: startIso,
    end: endIso,
    tz,
    motivo: motivo || undefined,
    invitados_extra:
      Array.isArray(invitadosExtra) && invitadosExtra.length ? invitadosExtra : undefined,

    // --- forma ANTIGUA (compatibilidad) ---
    profesional_id: Number(profesionalId),
    fecha,
    hora_inicio,
    slot_minutos: Number(slotMinutos),
  };

  // Enviar paciente_id SOLO si existe (evita NaN cuando agenda el apoderado)
  const pId = Number(pacienteId);
  if (Number.isFinite(pId) && pId > 0) {
    payload.paciente_id = pId;
  }

  // Solo enviamos el correo si el usuario lo sobreescribe
  const correo = (correoContacto || "").trim();
  if (correo) {
    payload.correo_contacto = correo; // nombre que ya usabas
  }

  return payload;
}

/** Llama al backend para crear la cita asistida */
export async function crearCitaAsistida(payload) {
  const { data } = await apiClient.post("/api/citas/asistida", payload);
  return data;
}

/** Llama al backend para obtener la disponibilidad de un profesional */
export async function obtenerDisponibilidadCitaAsistida(payload) {
  const { data } = await apiClient.post("/api/citas/asistida/disponibilidad", payload);
  return data;
}

/** Aux: suma minutos a un ISO con offset y devuelve otro ISO con el mismo offset */
function addMinutesISO(iso, minutes) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  d.setMinutes(d.getMinutes() + Number(minutes || 0));
  // Conserva el offset del ISO original si lo tenía
  const match = iso.match(/([+-]\d{2}:\d{2}|Z)$/);
  const tzSuffix = match ? match[1] : "Z";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}${tzSuffix}`;
}
