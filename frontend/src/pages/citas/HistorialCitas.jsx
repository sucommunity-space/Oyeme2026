// src/pages/citas/HistorialCitas.jsx
import { useEffect, useMemo, useState } from "react"; // ← único import de hooks
import apiClient from "@/apiClient";
import usePerfilActivo from "@/hooks/usePerfilActivo";

function Section({ title, items, emptyText, onCancel }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold text-slate-700 mb-3">{title}</h2>

      {items.length === 0 ? (
        <div className="text-sm text-slate-500">{emptyText}</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((c) => (
            <div
              key={c.id}
              className={`rounded-2xl border p-4 shadow-sm bg-white/70 ${
                c.estado === "programada"
                  ? "border-emerald-200"
                  : c.estado === "realizada"
                  ? "border-sky-200"
                  : "border-rose-200"
              }`}
            >
              <div className="text-sm text-slate-500">{c.start_iso ? new Date(c.start_iso).toLocaleString() : `${c.fecha} ${c.hora_inicio}`}</div>
              <div className="font-semibold text-slate-800 mt-1">{c.profesional?.nombre || c.profesional || "Profesional"}</div>
              <div className="text-slate-600 text-sm mt-1">
                {c.titular || c.paciente || "—"}
              </div>

              {c.meet_link && c.estado === "programada" && (
                <a
                  href={c.meet_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-3 text-sm underline text-emerald-700"
                >
                  Unirme al Meet
                </a>
              )}

              <div className="mt-3 flex gap-2">
                {c.estado === "programada" ? (
                  <button
                    onClick={() => onCancel?.(c.id)}
                    className="px-3 py-1.5 rounded-xl text-sm bg-rose-500 text-white hover:bg-rose-600"
                  >
                    Cancelar
                  </button>
                ) : (
                  <span className="px-3 py-1.5 rounded-xl text-xs bg-slate-100 text-slate-500">
                    {c.estado}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function HistorialCitas() {
  const { perfilLabel } = usePerfilActivo();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [data, setData] = useState({
    programadas: [],
    realizadas: [],
    canceladas: [],
  });

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      // El backend usa el header Perfil-Activo para filtrar (apoderado/paciente)
      const { data } = await apiClient.get("/api/citas/mias");
      setData({
        programadas: data.programadas ?? [],
        realizadas: data.realizadas ?? [],
        canceladas: data.canceladas ?? [],
      });
    } catch (e) {
      setErr(e?.response?.data?.message || "No se pudo cargar el historial.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancelar = async (id) => {
    if (!id) return;
    if (!confirm("¿Cancelar esta cita? Se eliminará del Google Calendar del profesional si corresponde.")) {
      return;
    }
    try {
      await apiClient.post(`/api/citas/${id}/cancelar`);
      await load();
    } catch (e) {
      alert(e?.response?.data?.message || "No se pudo cancelar la cita.");
    }
  };

  const total = useMemo(
    () =>
      (data.programadas?.length || 0) +
      (data.realizadas?.length || 0) +
      (data.canceladas?.length || 0),
    [data]
  );

  return (
    <div className="p-5">
      <h1 className="text-xl font-bold">Historial de citas</h1>
      <p className="text-slate-600 mt-1">
        Actuando como: <b>{perfilLabel}</b>
      </p>

      {loading && <div className="mt-6 text-slate-600">Cargando…</div>}
      {err && (
        <div className="mt-6 text-rose-600 border border-rose-200 bg-rose-50 p-3 rounded-xl">
          {err}
        </div>
      )}

      {!loading && !err && total === 0 && (
        <div className="mt-6 text-slate-500">No tienes citas.</div>
      )}

      {!loading && !err && total > 0 && (
        <>
          <Section
            title="Programadas"
            items={data.programadas}
            emptyText="No hay citas programadas."
            onCancel={handleCancelar}
          />
          <Section
            title="Realizadas"
            items={data.realizadas}
            emptyText="No hay citas realizadas."
          />
          <Section
            title="Canceladas"
            items={data.canceladas}
            emptyText="No hay citas canceladas."
          />
        </>
      )}
    </div>
  );
}
