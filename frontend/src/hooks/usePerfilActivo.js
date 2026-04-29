// frontend/src/hooks/usePerfilActivo.js
import { useMemo } from "react";

/**
 * Lee y parsea el perfil activo desde localStorage.
 * Formato:
 *   - "apoderado"
 *   - "paciente:<ID>"
 */
function parsePerfilRaw(raw) {
  const str = (raw || "").trim();
  if (!str) return { modo: null, pacienteId: null };

  if (str === "apoderado") return { modo: "apoderado", pacienteId: null };

  if (str.startsWith("paciente:")) {
    const id = Number(str.split(":")[1]);
    return Number.isFinite(id) ? { modo: "paciente", pacienteId: id } : { modo: null, pacienteId: null };
  }

  // Compat: si alguien guardó sólo el ID del paciente
  const asNum = Number(str);
  if (Number.isFinite(asNum)) return { modo: "paciente", pacienteId: asNum };

  return { modo: null, pacienteId: null };
}

/**
 * Hook para exponer estado del perfil activo y utilitarios.
 */
export default function usePerfilActivo() {
  const raw = typeof window !== "undefined" ? localStorage.getItem("perfil") : null;
  const tipo = typeof window !== "undefined" ? localStorage.getItem("perfil_tipo") : null;
  const nombre = typeof window !== "undefined" ? localStorage.getItem("perfil_nombre") : null;

  const parsed = useMemo(() => parsePerfilRaw(raw), [raw]);

  const esApoderado = parsed.modo === "apoderado";
  const esPaciente  = parsed.modo === "paciente";
  const pacienteId  = parsed.pacienteId ?? null;

  function makePayloadCita(base = {}) {
    const common = { ...base, actor_tipo: esApoderado ? "apoderado" : "paciente" };
    if (esPaciente && pacienteId) {
      return { ...common, paciente_id: pacienteId };
    }
    return common; // apoderado: el backend identifica al apoderado por el token
  }

  /**
   * Label amigable para UI (chips, encabezados, etc.).
   */
  const perfilLabel = nombre || (esApoderado ? "Apoderado" : esPaciente ? `Paciente #${pacienteId}` : "Sin perfil");

  return {
    // crudo
    rawPerfil: raw,
    perfilTipo: tipo,       // 'apoderado' | 'paciente' (si lo guardaste)
    perfilNombre: nombre,   // para mostrar en UI

    // estado derivado
    esApoderado,
    esPaciente,
    pacienteId,
    perfilLabel,

    // helpers
    makePayloadCita,
  };
}
