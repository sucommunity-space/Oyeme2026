// frontend/src/services/retroalimentacion/repositorioStaffService.js
import apiClient from "@/apiClient";

/** Lista lo que YO (staff) he registrado */
export async function fetchMisRegistros(params = {}) {
  // params: { seccion?, q?, desde?, hasta?, paciente_id?, para? }
  const res = await apiClient.get("/api/retroalimentacion-staff", { params });
  return res.data;
}

export async function descargarArchivoStaff(tipo, archivoId, inline = false, fallbackFilename = "archivo") {
  const res = await apiClient.get(`/api/retroalimentacion-staff/archivo/${tipo}/${archivoId}`, {
    params: { inline: inline ? 1 : 0 },
    responseType: "blob",
  });

  const filename = extractFilename(res.headers?.["content-disposition"]) || fallbackFilename;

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

// mismo helper
function extractFilename(cd) {
  if (!cd) return null;
  const mStar  = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(cd);
  if (mStar?.[1]) { try { return decodeURIComponent(mStar[1]); } catch {}
  }
  const mPlain = /filename\s*=\s*"?([^"]+)"?/i.exec(cd);
  return mPlain?.[1] || null;
}
