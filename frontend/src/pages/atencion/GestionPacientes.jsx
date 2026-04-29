// frontend/src/pages/atencion/GestionPacientes.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  fetchPacientesAsignados,
  fetchPacienteDetalle,
  fetchPacienteUltimoTca,
  nombreCompletoPaciente,
  calcularEdad,
} from "@/services/atencion/pacientesService";

/* ====== Utilidades UI ====== */
function classNames(...xs) {
  return xs.filter(Boolean).join(" ");
}

function formatDate(d) {
  if (!d) return "-";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/* Mapa amigable para labels del TCA */
const TCA_LABELS = {
  p1_como_te_sientes: "¿Cómo te sientes con tu cuerpo y comida?",
  p2_evitas_comidas: "¿Evitas algunos alimentos?",
  p2_cuales_evitas: "¿Cuáles evitas?",
  p3_sueles_comer: "¿Sueles comer sola o acompañada?",
  p4_culpa_despues_comer: "¿Sientes culpa después de comer?",
  p5_espejo: "¿Cómo te sientes al mirarte al espejo?",
  p6_comparacion_chicas: "¿Te comparas con otras chicas?",
  p7_cambiar_algo: "¿Te gustaría cambiar algo de tu cuerpo?",
  p7_que_cambiarias: "¿Qué cambiarías?",
  p8_parte_favorita: "¿Cuál es tu parte favorita de tu cuerpo?",
  p9_veces_comes: "¿Cuántas veces comes al día?",
  p10_ejercicio_compensar: "¿Ejercicio para compensar comida?",
  p11_horarios_comida: "¿Tienes horarios de comida?",
  p12_saltar_comidas: "¿Sueles saltarte comidas?",
  p13_estado_animo: "¿Cómo ha estado tu ánimo?",
  p14_estado_animo_comida: "Relación ánimo ↔ comida",
  p15_presion_familiar: "¿Sientes presión familiar sobre tu cuerpo?",
  p16_tranquilidad_felicidad: "¿Qué te da tranquilidad/felicidad?",
  p17_con_quien_hablas: "¿Con quién hablas cuando te sientes mal?",
  p18_familia_entendimiento: "¿Tu familia entiende lo que sientes?",
  p19_amigos_entendimiento: "¿Tus amigos entienden lo que sientes?",
  p20_quiere_apoyo: "¿Te gustaría recibir apoyo?",
};

/* ====== Modales ====== */
function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
        aria-hidden
      />
      <div
        className={classNames(
          "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-2xl shadow-xl",
          "w-[95vw] max-h-[85vh] overflow-auto",
          wide ? "max-w-5xl" : "max-w-3xl"
        )}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg px-3 py-1 border text-slate-600 hover:bg-slate-50"
          >
            Cerrar
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ====== Página principal ====== */
export default function GestionPacientes() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);

  // Estado modal Detalles
  const [openDetalles, setOpenDetalles] = useState(false);
  const [detalleLoading, setDetalleLoading] = useState(false);
  const [detalle, setDetalle] = useState(null);

  // Estado modal TCA
  const [openTca, setOpenTca] = useState(false);
  const [tcaLoading, setTcaLoading] = useState(false);
  const [tca, setTca] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetchPacientesAsignados({ q: q || undefined });
      setItems(Array.isArray(res?.items) ? res.items : []);
      setTotal(Number(res?.total || 0));
    } catch (e) {
      setErr(e?.response?.data?.message || "No se pudo cargar la lista.");
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearch = (e) => {
    e.preventDefault();
    load();
  };

  const verDetalles = async (pacienteId) => {
    setOpenDetalles(true);
    setDetalle(null);
    setDetalleLoading(true);
    try {
      const data = await fetchPacienteDetalle(pacienteId);
      setDetalle(data?.paciente || data);
    } catch (e) {
      setDetalle({ __error: e?.response?.data?.message || "Error al cargar detalles." });
    } finally {
      setDetalleLoading(false);
    }
  };

  const verTca = async (pacienteId) => {
    setOpenTca(true);
    setTca(null);
    setTcaLoading(true);
    try {
      const data = await fetchPacienteUltimoTca(pacienteId);
      setTca(data);
    } catch (e) {
      setTca({ __error: e?.response?.data?.message || "Error al cargar el test." });
    } finally {
      setTcaLoading(false);
    }
  };

  const gridCols = useMemo(
    () => "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
    []
  );

  return (
    <div className="p-6 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Gestión de Pacientes</h1>
        <p className="text-gray-600">Administra la información de tus pacientes asignados.</p>
      </header>

      {/* Buscador */}
      <form
        onSubmit={handleSearch}
        className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2 rounded-full border px-4 py-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre, apellidos, diagnóstico, etc."
            className="flex-1 outline-none bg-transparent"
          />
          <button
            type="submit"
            className="rounded-full px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            Buscar
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setQ("");
            setTimeout(load, 0);
          }}
          className="rounded-lg px-3 py-2 border hover:bg-gray-50"
        >
          Limpiar
        </button>
      </form>

      {err && (
        <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700">
          {err}
        </div>
      )}

      {/* Grid de tarjetas */}
      {loading ? (
        <div className="text-gray-500">Cargando…</div>
      ) : items.length === 0 ? (
        <div className="text-gray-500">No hay pacientes asignados.</div>
      ) : (
        <>
          <div className="text-sm text-gray-500">Total: {total}</div>
          <div className={gridCols}>
            {items.map((p) => {
              const nombre = p.nombre || nombreCompletoPaciente(p);
              const edad = calcularEdad(p.fecha_nacimiento);
              return (
                <article
                  key={p.id}
                  className="rounded-2xl border shadow-sm bg-white/70 p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold">
                      {nombre?.[0]?.toUpperCase() || "P"}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800">{nombre || `Paciente #${p.id}`}</div>
                      <div className="text-xs text-slate-500">
                        {formatDate(p.fecha_nacimiento)}
                        {edad != null ? ` · ${edad} años` : ""}
                      </div>
                      {p.telefono && (
                        <div className="text-xs text-slate-500">{p.telefono}</div>
                      )}
                    </div>
                  </div>

                  {p.diagnostico_tca && (
                    <span className="inline-block w-fit text-xs px-2 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                      {p.diagnostico_tca}
                    </span>
                  )}

                  <div className="mt-1 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => verDetalles(p.id)}
                      className="px-3 py-2 rounded-xl border text-slate-700 hover:bg-slate-50"
                    >
                      Ver detalles
                    </button>
                    <button
                      onClick={() => verTca(p.id)}
                      className="px-3 py-2 rounded-xl border text-indigo-700 hover:bg-indigo-50"
                    >
                      Ver test
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* MODAL: Detalles */}
      <Modal
        open={openDetalles}
        onClose={() => setOpenDetalles(false)}
        title={detalle?.nombre ? `Detalles de ${detalle.nombre}` : "Detalles del paciente"}
        wide
      >
        {detalleLoading ? (
          <div className="text-gray-500">Cargando…</div>
        ) : detalle?.__error ? (
          <div className="text-rose-600">{detalle.__error}</div>
        ) : !detalle ? (
          <div className="text-gray-500">Sin datos.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {/* Información básica */}
            <section className="border rounded-xl p-4">
              <h4 className="font-semibold mb-2">Información básica</h4>
              <dl className="text-sm space-y-1">
                <div>
                  <dt className="text-slate-500">Nombre completo</dt>
                  <dd className="font-medium">{detalle.nombre || "-"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Fecha de nacimiento</dt>
                  <dd className="font-medium">{formatDate(detalle.fecha_nacimiento)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Documento</dt>
                  <dd className="font-medium">
                    {detalle.tipo_documento || "—"} {detalle.num_documento || ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Contacto</dt>
                  <dd className="font-medium">
                    {detalle.email || "—"} {detalle.telefono ? `· ${detalle.telefono}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Idiomas</dt>
                  <dd className="font-medium">{detalle.idiomas_preferidos || "—"}</dd>
                </div>
              </dl>
            </section>

            {/* Ubicación */}
            <section className="border rounded-xl p-4">
              <h4 className="font-semibold mb-2">Ubicación</h4>
              <dl className="text-sm space-y-1">
                <div>
                  <dt className="text-slate-500">Dirección</dt>
                  <dd className="font-medium">{detalle.direccion || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Distrito/Provincia/Región</dt>
                  <dd className="font-medium">
                    {[detalle.distrito, detalle.provincia, detalle.region].filter(Boolean).join(", ") || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">País</dt>
                  <dd className="font-medium">{detalle.pais || "—"}</dd>
                </div>
              </dl>
            </section>

            {/* Educación */}
            <section className="border rounded-xl p-4">
              <h4 className="font-semibold mb-2">Educación</h4>
              <dl className="text-sm space-y-1">
                <div>
                  <dt className="text-slate-500">Colegio</dt>
                  <dd className="font-medium">{detalle.colegio || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Año escolar</dt>
                  <dd className="font-medium">{detalle.anio_escolar || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Disponibilidad horaria</dt>
                  <dd className="font-medium">{detalle.franja_horaria_disponible || "—"}</dd>
                </div>
              </dl>
            </section>

            {/* Preferencias */}
            <section className="border rounded-xl p-4">
              <h4 className="font-semibold mb-2">Preferencias</h4>
              <dl className="text-sm space-y-1">
                <div>
                  <dt className="text-slate-500">Modalidad preferida</dt>
                  <dd className="font-medium">{detalle.modalidad_atencion || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Dispositivos / conectividad</dt>
                  <dd className="font-medium">{detalle.dispositivos_conectividad || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Preferencia de profesional</dt>
                  <dd className="font-medium">{detalle.preferencia_profesional || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Objetivos personales</dt>
                  <dd className="font-medium whitespace-pre-wrap">{detalle.objetivos_personales || "—"}</dd>
                </div>
              </dl>
            </section>

            {/* Salud & TCA */}
            <section className="md:col-span-2 border rounded-xl p-4">
              <h4 className="font-semibold mb-2">Salud & TCA</h4>
              <dl className="text-sm grid md:grid-cols-2 gap-3">
                <div>
                  <dt className="text-slate-500">Diagnóstico TCA</dt>
                  <dd className="font-medium">{detalle.diagnostico_tca || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Fecha diagnóstico</dt>
                  <dd className="font-medium">{formatDate(detalle.fecha_diagnostico)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Estado actual</dt>
                  <dd className="font-medium">{detalle.estado_actual || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Comorbilidades</dt>
                  <dd className="font-medium">{detalle.comorbilidades || "—"}</dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="text-slate-500">Observaciones de salud</dt>
                  <dd className="font-medium whitespace-pre-wrap">{detalle.observaciones_salud || "—"}</dd>
                </div>
              </dl>
            </section>
          </div>
        )}
      </Modal>

      {/* MODAL: Test TCA */}
      <Modal
        open={openTca}
        onClose={() => setOpenTca(false)}
        title="Último Test (TCA)"
      >
        {tcaLoading ? (
          <div className="text-gray-500">Cargando…</div>
        ) : tca?.__error ? (
          <div className="text-rose-600">{tca.__error}</div>
        ) : !tca || !tca.respuesta ? (
          <div className="text-gray-500">No registra test.</div>
        ) : (
          <div className="space-y-4">
            <div className="text-sm text-slate-500">
              Paciente ID: <b>{tca.paciente_id}</b>
              {tca.fecha ? <> · Fecha: <b>{formatDate(tca.fecha)}</b></> : null}
            </div>
            <div className="space-y-3">
              {Object.entries(tca.respuesta).map(([k, v]) => {
                const label = TCA_LABELS[k] || k;
                return (
                  <div key={k} className="border rounded-lg p-3">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="text-sm font-medium whitespace-pre-wrap break-words">
                      {String(v ?? "—")}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
