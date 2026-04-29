// frontend/src/services/retroalimentacion/retroalimentacionService.js
import apiClient from "@/apiClient";

/**
 * Obtiene el historial del repositorio según el perfil activo.
 * Soporta fallback: si llamas con perfil='auto' e id=0, mandará el header Perfil-Activo
 * a partir de localStorage (apoderado o paciente:<id>).
 *
 * @param {'paciente'|'apoderado'|'auto'} perfil
 * @param {number|string} id
 * @param {{ seccion?: 'atencion'|'recomendacion'|'tratamiento'|'tca', q?: string, desde?: string, hasta?: string }} params
 * @param {{ headers?: Record<string,string> }} opts - opcional: headers extra
 */
export async function fetchHistorial(perfil, id, params = {}, opts = {}) {
  const headers = { ...(opts.headers || {}) };

  // Si usamos el modo auto/0, infiere Perfil-Activo desde localStorage
  if (String(perfil) === "auto" && Number(id) === 0 && !headers["Perfil-Activo"]) {
    const raw = typeof window !== "undefined" ? localStorage.getItem("perfil") : "";
    if (raw === "apoderado") {
      headers["Perfil-Activo"] = "apoderado";
    } else if (raw && raw.startsWith("paciente:")) {
      headers["Perfil-Activo"] = raw; // ej: "paciente:1"
    }
  }

  const res = await apiClient.get(`/api/retroalimentacion/${perfil}/${id}`, {
    params,
    headers,
  });
  return res.data;
}

/**
 * Descarga o previsualiza un archivo de atención o recomendación.
 * @param {'atencion'|'recomendacion'} tipo
 * @param {number|string} archivoId
 * @param {boolean} inline  // true = abrir en navegador (si soporta), false = descargar
 * @param {string} fallbackFilename  // opcional
 */
export async function descargarArchivo(tipo, archivoId, inline = false, fallbackFilename = "archivo") {
  const res = await apiClient.get(`/api/retroalimentacion/archivo/${tipo}/${archivoId}`, {
    params: { inline: inline ? 1 : 0 },
    responseType: "blob",
  });

  // Intentar obtener nombre de archivo desde Content-Disposition
  let filename = extractFilename(res.headers?.["content-disposition"]) || fallbackFilename;

  const blob = new Blob([res.data], {
    type: res.headers?.["content-type"] || "application/octet-stream",
  });
  const url = URL.createObjectURL(blob);

  if (inline) {
    window.open(url, "_blank", "noopener,noreferrer");
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || fallbackFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/*Helpers*/

/** Extrae filename desde Content-Disposition (RFC 5987) */
function extractFilename(contentDisposition) {
  if (!contentDisposition) return null;

  // filename*=UTF-8''codificado
  const mStar = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(contentDisposition);
  if (mStar && mStar[1]) {
    try { return decodeURIComponent(mStar[1]); } catch { /* noop */ }
  }

  // filename="nombre.ext" o filename=nombre.ext
  const mPlain = /filename\s*=\s*"?([^"]+)"?/i.exec(contentDisposition);
  if (mPlain && mPlain[1]) return mPlain[1];

  return null;
}
