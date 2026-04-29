// src/pages/citas/GestionCitas.jsx
import { useEffect, useMemo, useState } from "react";
import apiClient from "@/apiClient";

export default function GestionCitas() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [data, setData] = useState({
    programadas: [],
    pasadas: [],
    canceladas: [],
    resumen: { programadas: 0, pasadas: 0, canceladas: 0 },
  });

  // Timezone
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Lima";

  // Filtros opcionales (si no los usas, backend los ignora)
  const [fEstado, setFEstado] = useState(""); // programada|realizada|cancelada|no_asistio
  const [fDesde, setFDesde] = useState("");   // YYYY-MM-DD
  const [fHasta, setFHasta] = useState("");   // YYYY-MM-DD

  const params = useMemo(() => {
    const p = { tz };
    if (fEstado) p.estado = fEstado;
    if (fDesde) p.desde = fDesde;
    if (fHasta) p.hasta = fHasta;
    return p;
  }, [tz, fEstado, fDesde, fHasta]);

  async function fetchCitas() {
    setLoading(true);
    setErr("");
    try {
      const { data: json } = await apiClient.get(
        "/api/citas/mias/profesional/agrupadas",
        { params }
      );
      setData({
        programadas: json.programadas || [],
        pasadas: json.pasadas || [],
        canceladas: json.canceladas || [],
        resumen: json.resumen || { programadas: 0, pasadas: 0, canceladas: 0 },
      });
    } catch (e) {
      setErr(axiosErr(e) || "No se pudo cargar las citas.");
    } finally {
      setLoading(false);
    }
  }

  async function cancelarCita(id) {
    if (!id) return;
    const ok = window.confirm("¿Cancelar esta cita? Esta acción no se puede deshacer.");
    if (!ok) return;

    try {
      // Si tu ruta de cancelar es distinta (PATCH/DELETE), cámbiala aquí:
      await apiClient.post(`/api/citas/${id}/cancelar`);
      await fetchCitas();
    } catch (e) {
      alert(axiosErr(e) || "No se pudo cancelar la cita.");
    }
  }

  function formatLocal(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return new Intl.DateTimeFormat("es-PE", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: tz,
      }).format(d);
    } catch {
      return iso;
    }
  }

  useEffect(() => {
    fetchCitas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.tz, params.estado, params.desde, params.hasta]);

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <h1 style={{ margin: 0 }}>Mis Citas</h1>
        <div style={styles.badgesRow}>
          <Badge color="#2563eb" label={`Programadas: ${data.resumen.programadas}`} />
          <Badge color="#059669" label={`Pasadas: ${data.resumen.pasadas}`} />
          <Badge color="#dc2626" label={`Canceladas: ${data.resumen.canceladas}`} />
        </div>
      </div>

      <Filters
        fEstado={fEstado}
        setFEstado={setFEstado}
        fDesde={fDesde}
        setFDesde={setFDesde}
        fHasta={fHasta}
        setFHasta={setFHasta}
        onApply={fetchCitas}
        loading={loading}
      />

      {err && <div style={styles.error}>{err}</div>}

      <div className="gc-columns" style={styles.columns}>
        <Column title="Programadas" tint="#eff6ff">
          {loading && <SkeletonList />}
          {!loading && data.programadas.length === 0 && <EmptyState text="Sin citas programadas." />}
          {!loading &&
            data.programadas.map((c) => (
              <CitaCard
                key={c.id}
                cita={c}
                formatLocal={formatLocal}
                onCancel={cancelarCita}
                showCancel={c.can_cancel}
                highlightSoon={c.is_soon}
              />
            ))}
        </Column>

        <Column title="Pasadas" tint="#ecfdf5">
          {loading && <SkeletonList />}
          {!loading && data.pasadas.length === 0 && <EmptyState text="Aún no hay registros." />}
          {!loading &&
            data.pasadas.map((c) => (
              <CitaCard key={c.id} cita={c} formatLocal={formatLocal} />
            ))}
        </Column>

        <Column title="Canceladas" tint="#fef2f2">
          {loading && <SkeletonList />}
          {!loading && data.canceladas.length === 0 && <EmptyState text="Sin canceladas." />}
          {!loading &&
            data.canceladas.map((c) => (
              <CitaCard key={c.id} cita={c} formatLocal={formatLocal} />
            ))}
        </Column>
      </div>
    </div>
  );
}

/*UI pieces*/

function Column({ title, tint, children }) {
  return (
    <section style={{ ...styles.column, background: tint }}>
      <div style={styles.columnHeader}>
        <h2 style={{ margin: 0, fontSize: 18 }}>{title}</h2>
      </div>
      <div>{children}</div>
    </section>
  );
}

function CitaCard({ cita, formatLocal, onCancel, showCancel = false, highlightSoon = false }) {
  const joinDisabled = !cita.meet_link || cita.estado === "cancelada";
  return (
    <div style={styles.card}>
      <div style={styles.cardHead}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={styles.title}>{cita.titular}</span>
          {highlightSoon && <Pill color="#f59e0b" text="Empieza en ~10 min" />}
        </div>
        <span style={styles.state}>{cita.estado}</span>
      </div>

      <div style={styles.row}>
        <span style={styles.label}>Inicio:</span>
        <span>{formatLocal(cita.start_iso)}</span>
      </div>

      <div style={styles.row}>
        <span style={styles.label}>Fin:</span>
        <span>{formatLocal(cita.end_iso)}</span>
      </div>

      {cita.motivo && (
        <div style={styles.row}>
          <span style={styles.label}>Motivo:</span>
          <span>{cita.motivo}</span>
        </div>
      )}

      <div style={styles.actions}>
        <a
          href={joinDisabled ? "#" : cita.meet_link}
          target="_blank"
          rel="noreferrer"
          aria-disabled={joinDisabled}
          tabIndex={joinDisabled ? -1 : 0}
          style={{ ...styles.button, ...(joinDisabled ? styles.buttonDisabled : {}) }}
          onClick={(e) => { if (joinDisabled) e.preventDefault(); }}
          title={joinDisabled ? "Reunión no disponible" : "Unirse a la reunión"}
        >
          Unirse
        </a>

        {showCancel && (
          <button
            style={{ ...styles.button, background: "#dc2626" }}
            onClick={() => onCancel && onCancel(cita.id)}
            title="Cancelar (≥ 24h de anticipación)"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}

function Badge({ color, label }) {
  return (
    <span
      style={{
        background: color,
        color: "white",
        padding: "6px 10px",
        borderRadius: 999,
        fontSize: 13,
      }}
    >
      {label}
    </span>
  );
}

function Pill({ color, text }) {
  return (
    <span
      style={{
        background: color,
        color: "#fff",
        padding: "4px 8px",
        borderRadius: 999,
        fontSize: 12,
      }}
    >
      {text}
    </span>
  );
}

function Filters({ fEstado, setFEstado, fDesde, setFDesde, fHasta, setFHasta, onApply, loading }) {
  return (
    <div className="gc-filters" style={styles.filters} >
      <div style={styles.filterItem}>
        <label>Estado</label>
        <select value={fEstado} onChange={(e) => setFEstado(e.target.value)}>
          <option value="">Todos</option>
          <option value="programada">Programada</option>
          <option value="realizada">Realizada</option>
          <option value="cancelada">Cancelada</option>
          <option value="no_asistio">No asistió</option>
        </select>
      </div>
      <div style={styles.filterItem}>
        <label>Desde</label>
        <input type="date" value={fDesde} onChange={(e) => setFDesde(e.target.value)} />
      </div>
      <div style={styles.filterItem}>
        <label>Hasta</label>
        <input type="date" value={fHasta} onChange={(e) => setFHasta(e.target.value)} />
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
        <button style={styles.button} onClick={onApply} disabled={loading}>
          {loading ? "Cargando..." : "Aplicar"}
        </button>
        <button
          style={{ ...styles.button, background: "#6b7280" }}
          onClick={() => {
            setFEstado("");
            setFDesde("");
            setFHasta("");
            onApply();
          }}
          disabled={loading}
        >
          Limpiar
        </button>
      </div>
    </div>
  );
}

function EmptyState({ text }) {
  return <div style={styles.empty}>{text}</div>;
}

function SkeletonList() {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} style={styles.skeleton} />
      ))}
    </div>
  );
}

// Extrae mensaje legible de error Axios
function axiosErr(e) {
  return (
    e?.response?.data?.message ||
    e?.response?.data?.error ||
    e?.message ||
    ""
  );
}

const styles = {
  page: { padding: 20, display: "grid", gap: 16 },
  headerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  badgesRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  filters: {
    display: "flex",
    gap: 12,
    alignItems: "flex-end",
    flexWrap: "wrap",
    background: "#f9fafb",
    padding: 12,
    borderRadius: 12,
    border: "1px solid #e5e7eb",
  },
  filterItem: { display: "grid", gap: 6 },
  columns: {
    display: "grid",
    gap: 16,
  },
  column: {
    borderRadius: 16,
    padding: 12,
    border: "1px solid #e5e7eb",
    minHeight: 200,
  },
  columnHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  card: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: 14,
    padding: 12,
    display: "grid",
    gap: 8,
    marginBottom: 10,
    boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
  },
  cardHead: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  title: { fontWeight: 600, fontSize: 16 },
  state: {
    fontSize: 12,
    background: "#111827",
    color: "white",
    padding: "2px 8px",
    borderRadius: 999,
    textTransform: "capitalize",
  },
  row: { display: "flex", gap: 8, fontSize: 14 },
  label: { color: "#6b7280", minWidth: 90 },
  actions: { display: "flex", gap: 8, marginTop: 6 },
  button: {
    background: "#2563eb",
    color: "white",
    border: "none",
    padding: "8px 12px",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 14,
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    background: "#9ca3af",
    cursor: "not-allowed",
  },
  error: {
    background: "#fef2f2",
    color: "#b91c1c",
    padding: 10,
    border: "1px solid #fecaca",
    borderRadius: 12,
  },
  empty: {
    border: "1px dashed #d1d5db",
    padding: 12,
    borderRadius: 12,
    color: "#6b7280",
    textAlign: "center",
  },
  skeleton: {
    height: 84,
    background:
      "linear-gradient(90deg, #f3f4f6 25%, #e5e7eb 37%, #f3f4f6 63%)",
    backgroundSize: "400% 100%",
    animation: "skeleton 1.4s ease infinite",
    borderRadius: 12,
  },
};

// Animación skeleton (inyecta estilo global si no existe)
const styleTag = document.createElement("style");
styleTag.innerHTML = `
@keyframes skeleton { 0%{background-position: 100% 50%} 100%{background-position: 0 50%} }
/* --- Responsive para GestionCitas --- */
.gc-columns { grid-template-columns: 1fr; }               /* móviles */
@media (min-width: 640px) {                                /* sm */
  .gc-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (min-width: 1024px) {                               /* lg */
  .gc-columns { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
`;
if (typeof document !== "undefined") {
  document.head.appendChild(styleTag);
}
