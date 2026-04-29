import { useEffect, useMemo, useRef, useState } from "react";
import { fetchRepositorioCitas } from "@/services/citas/citasRepoService";

const ROLES = [
  "", "Terapeuta", "Médico", "Nutricionista", "Mentor Familiar", "Mentor de Pares", "Doctora",
];

const ESTADOS = [
  "", "programada", "cancelada", "realizada", "no_asistio", "pasadas",
];

function Badge({ children, kind }) {
  const base = "inline-block px-2 py-0.5 rounded-full text-xs border";
  const map = {
    programada: "bg-blue-50 text-blue-700 border-blue-200",
    cancelada: "bg-rose-50 text-rose-700 border-rose-200",
    pasada: "bg-amber-50 text-amber-800 border-amber-200",
    realizada: "bg-emerald-50 text-emerald-700 border-emerald-200",
    no_asistio: "bg-orange-50 text-orange-700 border-orange-200",
    neutral: "bg-slate-50 text-slate-700 border-slate-200",
  };
  return <span className={`${base} ${map[kind] || map.neutral}`}>{children}</span>;
}

export default function RepositorioCitas() {
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState([]);
  const [resumen, setResumen] = useState({ programadas: 0, pasadas: 0, canceladas: 0 });
  const [totalPages, setTotalPages] = useState(1);  // Total de páginas
  const [currentPage, setCurrentPage] = useState(1);  // Página actual
  const [filtros, setFiltros] = useState({
    estado: "",
    rol: "",
    desde: "",
    hasta: "",
    documento: "",
    pacienteId: "",
    apoderadoId: "",
  });

  const [docError, setDocError] = useState("");
  const validarDocumento = (v) =>
    v === "" || /^[A-Za-z0-9]{8,12}$/.test(v);

  const debounceRef = useRef(null);
  const reqSeqRef = useRef(0); // secuencia para ignorar respuestas antiguas

  const cargar = async (page) => {
    setLoading(true);
    const seq = ++reqSeqRef.current;
    try {
      const { data, resumen, pagination } = await fetchRepositorioCitas({
        estado: filtros.estado,
        rol: filtros.rol,
        desde: filtros.desde,
        hasta: filtros.hasta,
        documento: filtros.documento.trim(),
        pacienteId: filtros.pacienteId,
        apoderadoId: filtros.apoderadoId,
        page,  // Pasamos la página actual
        tz: "America/Lima",
      });
      if (seq === reqSeqRef.current) {
        setList(data || []);
        setResumen(resumen || { programadas: 0, pasadas: 0, canceladas: 0 });
        setTotalPages(pagination.last_page);  // Establecer el total de páginas
      }
    } catch (err) {
      if (seq === reqSeqRef.current) {
        console.error(err);
      }
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    cargar(currentPage);  // Cargar datos cuando la página cambie
  }, [filtros, currentPage]);

  const total = useMemo(() => list.length, [list]);

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-xl font-semibold mb-4">Repositorio de Citas</h1>

      {/* Filtros (sin botón) */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3 bg-white p-4 rounded-xl border">
        <div className="flex flex-col">
          <label className="text-xs text-slate-500 mb-1">Estado</label>
          <select
            className="border rounded-lg px-3 py-2"
            value={filtros.estado}
            onChange={(e) => setFiltros((f) => ({ ...f, estado: e.target.value }))}>
            {ESTADOS.map((s) => (
              <option key={s} value={s}>{s || "Todos"}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-slate-500 mb-1">Rol profesional</label>
          <select
            className="border rounded-lg px-3 py-2"
            value={filtros.rol}
            onChange={(e) => setFiltros((f) => ({ ...f, rol: e.target.value }))}>
            {ROLES.map((r) => (
              <option key={r} value={r}>{r || "Todos"}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-slate-500 mb-1">Desde</label>
          <input
            type="date"
            className="border rounded-lg px-3 py-2"
            value={filtros.desde}
            onChange={(e) => setFiltros((f) => ({ ...f, desde: e.target.value }))} />
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-slate-500 mb-1">Hasta</label>
          <input
            type="date"
            className="border rounded-lg px-3 py-2"
            value={filtros.hasta}
            onChange={(e) => setFiltros((f) => ({ ...f, hasta: e.target.value }))} />
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-slate-500 mb-1">Nro de Documento</label>
          <input
            placeholder="DNI / doc (8–12)"
            className={`border rounded-lg px-3 py-2 ${docError ? "border-rose-400" : ""}`}
            value={filtros.documento}
            onChange={(e) => setFiltros((f) => ({ ...f, documento: e.target.value }))} />
          {docError && <span className="text-xs text-rose-600 mt-1">{docError}</span>}
        </div>
      </div>

      {/* Resumen */}
      <div className="flex flex-wrap items-center gap-3 mt-4">
        <span className="text-sm text-slate-600">Total: <b>{total}</b></span>
        <Badge kind="programada">Programadas: {resumen.programadas || 0}</Badge>
        <Badge kind="pasada">Pasadas: {resumen.pasadas || 0}</Badge>
        <Badge kind="cancelada">Canceladas: {resumen.canceladas || 0}</Badge>
        {loading && <span className="text-xs text-slate-500">Cargando…</span>}
      </div>

      {/* Tabla */}
      <div className="mt-4 overflow-auto border rounded-xl bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Fecha</th>
              <th className="text-left p-3">Hora</th>
              <th className="text-left p-3">Estado</th>
              <th className="text-left p-3">Profesional</th>
              <th className="text-left p-3">Rol</th>
              <th className="text-left p-3">Titular</th>
              <th className="text-left p-3">Tipo</th> {/* Nueva columna para el tipo */}
              <th className="text-left p-3">Motivo</th>
              <th className="text-left p-3">Meet</th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} className="border-t hover:bg-slate-50">
                <td className="p-3">{c.fecha}</td>
                <td className="p-3">
                  {c.hora_inicio}{c.hora_fin ? ` – ${c.hora_fin}` : ""}
                </td>
                <td className="p-3">
                  <Badge kind={c.bucket || c.estado}>{c.estado}</Badge>
                </td>
                <td className="p-3">{c.profesional?.nombre || "-"}</td>
                <td className="p-3">{c.profesional?.rol || "-"}</td>
                <td className="p-3">{c.titular}</td>
                <td className="p-3">{c.tipo || "-"}</td> {/* Aquí se muestra el tipo */}
                <td className="p-3">{c.motivo || "-"}</td>
                <td className="p-3">
                  {c.meet_link ? (
                    <a className="text-blue-700 underline" href={c.meet_link} target="_blank" rel="noreferrer">
                      enlace
                    </a>
                  ) : "-"}
                </td>
              </tr>
            ))}
            {list.length === 0 && !loading && (
              <tr>
                <td className="p-6 text-center text-slate-500" colSpan={8}>
                  Sin resultados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      <div className="mt-4 flex justify-between items-center">
        <button
          className="px-4 py-2 border rounded-lg"
          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
          disabled={currentPage === 1}
        >
          Anterior
        </button>
        <span>Página {currentPage} de {totalPages}</span>
        <button
          className="px-4 py-2 border rounded-lg"
          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
          disabled={currentPage === totalPages}
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}
