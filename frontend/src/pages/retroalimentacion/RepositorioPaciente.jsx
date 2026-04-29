// frontend/src/pages/retroalimentacion/RepositorioPaciente.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { fetchMisRegistros, descargarArchivoStaff } from "@/services/retroalimentacion/repositorioStaffService";
import { useAuth } from "@/context/AuthContext";

const CHIP_MAP = [
  { key: "tratamiento", label: "Tratamiento" },
  { key: "atencion", label: "Atención" },
  { key: "recomendacion", label: "Recomendación" },
];

// Chips para filtrar destinatario de lo atendido
const DEST_CHIPS = [
  { key: null, label: "Todos" },
  { key: "paciente", label: "Paciente" },
  { key: "apoderado", label: "Apoderado" },
];

export default function RepositorioPaciente() {
  const { user } = useAuth();

  // Filtros
  const [chip, setChip] = useState(null);         // null = todas las secciones
  const [para, setPara] = useState(null);         // null = ambos destinatarios
  const [q, setQ] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [pacienteId, setPacienteId] = useState(""); // opcional

  // Estado data
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [payload, setPayload] = useState({
    totales: { atencion: 0, tratamiento: 0, recomendacion: 0 },
    filtros: { seccion: null, paciente_id: null, q: null, desde: null, hasta: null, para: null },
    data: { atencion: [], tratamiento: [], recomendacion: [] },
  });

  const chips = useMemo(() => CHIP_MAP, []);

  const nice = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "—");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetchMisRegistros({
        seccion: chip || undefined,
        q: q || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        paciente_id: pacienteId || undefined,
        para: para || undefined, // ← filtro por destinatario
      });
      setPayload(res);
    } catch (e) {
      setErr(e?.response?.data?.message || "No se pudo cargar el repositorio.");
    } finally {
      setLoading(false);
    }
  }, [chip, q, desde, hasta, pacienteId, para]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => { e.preventDefault(); load(); };
  const onChip = (key) => setChip((prev) => (prev === key ? null : key));

  return (
    <div className="p-6 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Repositorio de Paciente</h1>
        <p className="text-gray-600">
          Viendo lo que <b>tú</b> has registrado {user?.nombre ? `(${user.nombre})` : ""}.
        </p>
      </header>

      {/* Barra de búsqueda responsive */}
      <form
        onSubmit={handleSearch}
        className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto_auto] gap-3 items-center"
      >
        <div className="flex items-center gap-2 rounded-full border px-4 py-2 min-w-0">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar (diagnóstico, observaciones, categoría, etc.)"
            className="flex-1 outline-none bg-transparent min-w-0"
          />
          <button
            type="submit"
            className="rounded-full px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            Buscar
          </button>
        </div>
        {/* 
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={pacienteId}
          onChange={(e) => setPacienteId(e.target.value.replace(/\D/g, ""))}
          placeholder="Paciente ID (opcional)"
          className="border rounded-lg px-3 py-2 w-full min-w-0"
          title="ID numérico del paciente"
        />*/}

        <input
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
          className="border rounded-lg px-3 py-2 w-full min-w-0"
        />
        <input
          type="date"
          value={hasta}
          onChange={(e) => setHasta(e.target.value)}
          className="border rounded-lg px-3 py-2 w-full min-w-0"
        />

        <button
          type="button"
          onClick={() => { setDesde(""); setHasta(""); setQ(""); setPacienteId(""); setPara(null); setTimeout(load, 0); }}
          className="rounded-lg px-3 py-2 border hover:bg-gray-50 w-full"
        >
          Limpiar
        </button>
      </form>

      {/* Chips de sección */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onChip(null)}
          className={`px-4 py-2 rounded-full border transition-colors ${chip === null ? "bg-indigo-600 text-white" : "bg-white hover:bg-gray-50"
            }`}
        >
          Todas
        </button>
        {chips.map((c) => (
          <button
            key={c.key}
            onClick={() => onChip(c.key)}
            className={`px-4 py-2 rounded-full border transition-colors ${chip === c.key ? "bg-indigo-600 text-white" : "bg-white hover:bg-gray-50"
              }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Chips de destinatario (para) */}
      <div className="flex flex-wrap gap-2 mt-1">
        {DEST_CHIPS.map((c) => (
          <button
            key={String(c.key)}
            onClick={() => setPara(prev => prev === c.key ? null : c.key)}
            className={`px-3 py-1.5 rounded-full border text-sm transition-colors ${para === c.key ? "bg-rose-600 text-white" : "bg-white hover:bg-gray-50"
              }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {err && (
        <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700">
          {err}
        </div>
      )}

      {loading ? (
        <div className="text-gray-500">Cargando…</div>
      ) : (
        <div className="space-y-8">
          {/* Tratamientos */}
          {(!chip || chip === "tratamiento") && (
            <section>
              <h2 className="text-xl font-semibold mb-3">
                Tratamientos ({payload?.totales?.tratamiento || 0})
              </h2>
              {payload?.data?.tratamiento?.length ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {payload.data.tratamiento.map((t) => (
                    <article key={t.id} className="border rounded-2xl p-4 space-y-1">
                      <div className="font-medium">Inicio: {t.fecha_inicio}</div>

                      <div className="text-sm text-gray-600">
                        Atendido: <b>{t.atendido?.nombre || "—"}</b> — {nice(t.atendido?.tipo)}
                      </div>

                      <div className="text-sm text-gray-600">Diagnóstico: {t.diagnostico || "-"}</div>
                      <div className="text-sm text-gray-600">Objetivos: {t.objetivos || "-"}</div>
                      <div className="text-sm text-gray-600">Intervenciones: {t.intervenciones || "-"}</div>
                      <div className="text-sm text-gray-600">Frecuencia: {t.frecuencia || "-"}</div>
                      <div className="text-sm text-gray-600">Semanas: {t.semanas ?? "-"}</div>
                      <div className="text-sm text-gray-600">Prioridad: {t.prioridad || "-"}</div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="text-gray-500">No hay tratamientos.</div>
              )}
            </section>
          )}

          {/* Atenciones */}
          {(!chip || chip === "atencion") && (
            <section>
              <h2 className="text-xl font-semibold mb-3">
                Atenciones ({payload?.totales?.atencion || 0})
              </h2>
              {payload?.data?.atencion?.length ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {payload.data.atencion.map((a) => (
                    <article key={a.id} className="border rounded-2xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">{a.tipo_atencion || "Atención"}</div>
                        <div className="text-sm text-gray-500">{a.fecha_atencion}</div>
                      </div>

                      <div className="text-sm text-gray-600">
                        Atendido: <b>{a.atendido?.nombre || "—"}</b> — {nice(a.atendido?.tipo)}
                      </div>

                      <div className="text-sm text-gray-600">
                        Estado: <span className="font-medium">{a.estado || "-"}</span>
                      </div>

                      {a.observaciones && (
                        <div className="text-sm text-gray-600 whitespace-pre-wrap break-words">
                          Obs.: {a.observaciones}
                        </div>
                      )}

                      {/* Archivos */}
                      {a.archivos?.length ? (
                        <div className="pt-2">
                          <div className="text-sm font-medium mb-1">Archivos</div>
                          <div className="flex flex-col gap-2">
                            {a.archivos.map((f) => (
                              <div key={f.id} className="flex items-center justify-between text-sm">
                                <span className="truncate">{f.nombre_original || f.path}</span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => descargarArchivoStaff("atencion", f.id, true, f.nombre_original)}
                                    className="text-indigo-600 hover:text-indigo-800 underline-offset-2 hover:underline transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-300 rounded-md px-1"
                                  >
                                    Ver
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => descargarArchivoStaff("atencion", f.id, false, f.nombre_original)}
                                    className="text-indigo-600 hover:text-indigo-800 underline-offset-2 hover:underline transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-300 rounded-md px-1"
                                  >
                                    Descargar
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500">Sin archivos.</div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="text-gray-500">No hay atenciones.</div>
              )}
            </section>
          )}

          {/* Recomendaciones */}
          {(!chip || chip === "recomendacion") && (
            <section>
              <h2 className="text-xl font-semibold mb-3">
                Recomendaciones ({payload?.totales?.recomendacion || 0})
              </h2>
              {payload?.data?.recomendacion?.length ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {payload.data.recomendacion.map((r) => (
                    <article key={r.id} className="border rounded-2xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">{r.categoria || "Recomendación"}</div>
                        <div className="text-xs rounded-full px-2 py-1 bg-yellow-100 text-yellow-700">
                          {r.prioridad || "—"}
                        </div>
                      </div>

                      <div className="text-sm text-gray-600">
                        Atendido: <b>{r.atendido?.nombre || "—"}</b> — {nice(r.atendido?.tipo)}
                      </div>

                      <div className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                        {r.recomendacion || "-"}
                      </div>

                      {/* Archivos */}
                      {r.archivos?.length ? (
                        <div className="pt-2">
                          <div className="text-sm font-medium mb-1">Archivos</div>
                          <div className="flex flex-col gap-2">
                            {r.archivos.map((f) => (
                              <div key={f.id} className="flex items-center justify-between text-sm">
                                <span className="truncate">{f.nombre_original || f.path}</span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => descargarArchivoStaff("recomendacion", f.id, true, f.nombre_original)}
                                    className="text-indigo-600 hover:text-indigo-800 underline-offset-2 hover:underline transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-300 rounded-md px-1"
                                  >
                                    Ver
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => descargarArchivoStaff("recomendacion", f.id, false, f.nombre_original)}
                                    className="text-indigo-600 hover:text-indigo-800 underline-offset-2 hover:underline transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-300 rounded-md px-1"
                                  >
                                    Descargar
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500">Sin archivos.</div>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">No hay recomendaciones.</div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
