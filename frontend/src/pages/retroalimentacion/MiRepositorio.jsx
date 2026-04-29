// frontend/src/pages/retroalimentacion/MiRepositorio.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { fetchHistorial, descargarArchivo } from "@/services/retroalimentacion/retroalimentacionService";
import usePerfilActivo from "@/hooks/usePerfilActivo";
import { useAuth } from "@/context/AuthContext";

/* ======= UI helpers (solo presentación) ======= */
const TCA_SECTIONS = [
    {
        title: "Relación con la comida",
        fields: [
            ["p1_como_te_sientes", "¿Cómo te sientes con la comida?"],
            ["p2_evitas_comidas", "¿Evitas alimentos?"],
            ["p2_cuales_evitas", "¿Cuáles evitas?"],
            ["p3_sueles_comer", "¿Sueles comer sola/o o acompañada/o?"],
            ["p4_culpa_despues_comer", "¿Sientes culpa después de comer?"],
        ],
    },
    {
        title: "Imagen corporal y autoestima",
        fields: [
            ["p5_espejo", "¿Cómo te ves en el espejo?"],
            ["p6_comparacion_chicas", "¿Te comparas con otras personas?"],
            ["p7_cambiar_algo", "¿Cambiarías algo de tu cuerpo?"],
            ["p7_que_cambiarias", "¿Qué cambiarías?"],
            ["p8_parte_favorita", "¿Parte favorita de tu cuerpo?"],
        ],
    },
    {
        title: "Hábitos y rutinas",
        fields: [
            ["p9_veces_comes", "¿Cuántas veces comes al día?"],
            ["p10_ejercicio_compensar", "¿Ejercicio para “compensar”?"],
            ["p11_horarios_comida", "¿Tienes horarios de comida?"],
            ["p12_saltar_comidas", "¿Sueles saltarte comidas?"],
        ],
    },
    {
        title: "Emociones y estado de ánimo",
        fields: [
            ["p13_estado_animo", "¿Cómo ha estado tu ánimo?"],
            ["p14_estado_animo_comida", "Ánimo y comida: ¿se influyen?"],
            ["p15_presion_familiar", "¿Sientes presión familiar?"],
            ["p16_tranquilidad_felicidad", "¿Qué te da tranquilidad/felicidad?"],
        ],
    },
    {
        title: "Apoyo y entorno",
        fields: [
            ["p17_con_quien_hablas", "¿Con quién hablas de esto?"],
            ["p18_familia_entendimiento", "¿Familia entiende la situación?"],
            ["p19_amigos_entendimiento", "¿Amigos entienden la situación?"],
            ["p20_quiere_apoyo", "¿Te gustaría recibir apoyo?"],
        ],
    },
];

function kv(value) {
    if (value === null || value === undefined || value === "") return "—";
    return String(value);
}

function TcaPanel({ data }) {
    const updated = data?.updated_at || data?.created_at;
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between text-sm text-gray-600">
                <span className="inline-flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Último registro
                    </span>
                </span>
                {updated && (
                    <span className="text-gray-500">
                        Actualizado: {new Date(updated).toLocaleString()}
                    </span>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {TCA_SECTIONS.map((sec) => (
                    <article key={sec.title} className="rounded-2xl border shadow-sm bg-white/70 p-4">
                        <h3 className="font-semibold text-gray-800 mb-3">{sec.title}</h3>
                        <dl className="space-y-3">
                            {sec.fields.map(([key, label]) => (
                                <div key={key} className="grid grid-cols-3 gap-2">
                                    <dt className="col-span-1 text-xs font-medium text-gray-500">{label}</dt>
                                    <dd className="col-span-2 text-sm text-gray-800 whitespace-pre-wrap break-words">
                                        {kv(data?.[key])}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </article>
                ))}
            </div>
        </div>
    );
}

/* ======= Página ======= */

const CHIP_MAP = [
    { key: "tratamiento", label: "Tratamiento" },
    { key: "tca", label: "Test" }, // solo visible si perfil=paciente
    { key: "atencion", label: "Atención" },
    { key: "recomendacion", label: "Recomendación" },
];

export default function MiRepositorio() {
    const { user } = useAuth();
    const { esApoderado, esPaciente, pacienteId: pacienteIdActivo, perfilLabel } = usePerfilActivo();

    // Perfil declarado (igual que en Citas)
    const perfil = esPaciente ? "paciente" : "apoderado";
    const perfilId =
        esPaciente
            ? (pacienteIdActivo || null)
            : (user?.apoderado_id ?? user?.apoderado?.id ?? null);

    // --- Filtros UI ---
    const [chip, setChip] = useState(null); // null = Todas
    const [q, setQ] = useState("");
    const [desde, setDesde] = useState("");
    const [hasta, setHasta] = useState("");

    // --- Estado datos ---
    const [loading, setLoading] = useState(false);
    const [payload, setPayload] = useState({
        perfil: "",
        perfil_id: null,
        filtros: { seccion: null, q: null, desde: null, hasta: null },
        totales: { atencion: 0, recomendacion: 0, tratamiento: 0, tca_respuestas: 0 },
        data: { atencion: [], recomendacion: [], tratamiento: [], tca_respuestas: null },
    });
    const [err, setErr] = useState("");

    const chips = useMemo(
        () => CHIP_MAP.filter((c) => (c.key === "tca" ? perfil === "paciente" : true)),
        [perfil]
    );

    const load = useCallback(async () => {
        if (perfil === "paciente" && !perfilId) return;

        setLoading(true);
        setErr("");

        try {
            const callPerfil = perfilId ? perfil : "auto";
            const callId = perfilId ? perfilId : 0;

            const headers = {};
            if (callPerfil === "auto" && perfil === "apoderado") {
                headers["Perfil-Activo"] = "apoderado";
            }

            const res = await fetchHistorial(
                callPerfil,
                callId,
                { seccion: chip || undefined, q: q || undefined, desde: desde || undefined, hasta: hasta || undefined },
                { headers }
            );

            setPayload({
                perfil: res.perfil,
                perfil_id: res.perfil_id,
                filtros: res.filtros,
                totales: res.totales,
                data: res.data,
            });
        } catch (e) {
            console.error(e);
            setErr(e?.response?.data?.message || "No se pudo cargar el repositorio.");
        } finally {
            setLoading(false);
        }
    }, [perfil, perfilId, chip, q, desde, hasta]);

    useEffect(() => { load(); }, [load]);

    const handleSearch = (e) => { e.preventDefault(); load(); };
    const onChip = (key) => setChip((prev) => (prev === key ? null : key));

    const showPerfilBanner = perfil === "paciente" && !perfilId;

    return (
        <div className="p-6 space-y-6">
            <header className="space-y-1">
                <h1 className="text-2xl font-semibold">Repositorio</h1>
                <p className="text-gray-600">
                    Actuando como: <b>{perfilLabel || (perfil === "paciente" ? "Paciente" : "Apoderado")}</b>.
                    Usa los filtros para encontrar rápidamente lo que necesitas.
                </p>
            </header>

            {showPerfilBanner && (
                <div className="p-4 border rounded-xl bg-amber-50 text-amber-800">
                    No se detectó un <b>perfil activo</b>. Selecciónalo desde <b>Citas</b>.
                </div>
            )}

            {/* Barra de búsqueda + fechas (100% responsive) */}
            <form
                onSubmit={handleSearch}
                className="flex flex-col md:flex-row md:items-center gap-3"
            >
                {/* Input + botón */}
                <div className="flex flex-wrap items-center gap-2 rounded-full border px-3 py-2 bg-white w-full md:flex-1">
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Buscar (diagnóstico, objetivos, observaciones, categoría, etc.)"
                        className="min-w-0 flex-1 outline-none bg-transparent text-sm md:text-base"
                        aria-label="Buscar en repositorio"
                    />
                    <button
                        type="submit"
                        className="shrink-0 rounded-full px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 text-sm md:text-base"
                    >
                        Buscar
                    </button>
                </div>

                {/* Fechas + limpiar */}
                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                    <input
                        type="date"
                        value={desde}
                        onChange={(e) => setDesde(e.target.value)}
                        className="border rounded-lg px-3 py-2 text-sm w-full sm:w-40"
                        aria-label="Fecha desde"
                    />
                    <span className="text-gray-500 hidden sm:inline">—</span>
                    <input
                        type="date"
                        value={hasta}
                        onChange={(e) => setHasta(e.target.value)}
                        className="border rounded-lg px-3 py-2 text-sm w-full sm:w-40"
                        aria-label="Fecha hasta"
                    />
                    <button
                        type="button"
                        onClick={() => { setDesde(""); setHasta(""); setTimeout(load, 0); }}
                        className="rounded-lg px-3 py-2 border hover:bg-gray-50 active:bg-gray-100 transition-colors text-sm w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
                    >
                        Limpiar
                    </button>
                </div>
            </form>

            {/* Chips */}
            <div className="flex flex-wrap gap-2">
                <button
                    onClick={() => onChip(null)}
                    className={`px-4 py-2 rounded-full border ${chip === null ? "bg-indigo-600 text-white" : "bg-white hover:bg-gray-50"} transition-colors`}
                >
                    Todas
                </button>

                {chips.map((c) => (
                    <button
                        key={c.key}
                        onClick={() => onChip(c.key)}
                        className={`px-4 py-2 rounded-full border ${chip === c.key ? "bg-indigo-600 text-white" : "bg-white hover:bg-gray-50"} transition-colors`}
                    >
                        {c.label}
                    </button>
                ))}
            </div>

            {/* Mensajes */}
            {err && (
                <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700">
                    {err}
                </div>
            )}

            {/* Contenido */}
            {loading ? (
                <div className="text-gray-500">Cargando…</div>
            ) : (
                <div className="space-y-8">
                    {/* TCA (solo paciente) */}
                    {perfil === "paciente" && (!chip || chip === "tca") && (
                        <section>
                            <h2 className="text-xl font-semibold mb-3">Test (TCA)</h2>
                            {payload?.data?.tca_respuestas ? (
                                <TcaPanel data={payload.data.tca_respuestas} />
                            ) : (
                                <div className="text-gray-500">No hay test registrado.</div>
                            )}
                        </section>
                    )}

                    {/* Tratamientos */}
                    {(!chip || chip === "tratamiento") && (
                        <section>
                            <h2 className="text-xl font-semibold mb-3">
                                Tratamientos ({payload?.totales?.tratamiento || 0})
                            </h2>
                            {payload?.data?.tratamiento?.length ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {payload.data.tratamiento.map((t) => (
                                        <article key={t.id} className="border rounded-2xl p-4 space-y-1 bg-white/70">
                                            <div className="font-medium">Inicio: {t.fecha_inicio}</div>
                                            <div className="text-sm text-gray-600">Diagnóstico: {t.diagnostico || "-"}</div>
                                            <div className="text-sm text-gray-600">Objetivos: {t.objetivos || "-"}</div>
                                            <div className="text-sm text-gray-600">Intervenciones: {t.intervenciones || "-"}</div>
                                            <div className="text-sm text-gray-600">Frecuencia: {t.frecuencia || "-"}</div>
                                            <div className="text-sm text-gray-600">Semanas: {t.semanas ?? "-"}</div>
                                            <div className="text-sm text-gray-600">Prioridad: {t.prioridad || "-"}</div>
                                            {/* Registrado por */}
                                            <div className="pt-2 text-xs text-gray-500">
                                                Registrado por: <span className="font-medium text-gray-700">
                                                    {t.registrado_por?.nombre || "—"}
                                                </span>
                                                {" — "}
                                                {t.registrado_por?.rol || "—"}
                                            </div>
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
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {payload.data.atencion.map((a) => (
                                        <article key={a.id} className="border rounded-2xl p-4 space-y-2 bg-white/70">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="font-medium">{a.tipo_atencion || "Atención"}</div>
                                                <div className="text-xs md:text-sm text-gray-500">{a.fecha_atencion}</div>
                                            </div>
                                            <div className="text-sm text-gray-600">
                                                Estado: <span className="font-medium">{a.estado || "-"}</span>
                                            </div>
                                            {a.observaciones && (
                                                <div className="text-sm text-gray-600 whitespace-pre-wrap break-words">
                                                    Obs.: {a.observaciones}
                                                </div>
                                            )}
                                            {/* Registrado por */}
                                            <div className="pt-1 text-xs text-gray-500">
                                                Registrado por: <span className="font-medium text-gray-700">
                                                    {a.registrado_por?.nombre || "—"}
                                                </span>
                                                {" — "}
                                                {a.registrado_por?.rol || "—"}
                                            </div>

                                            {/* Archivos */}
                                            {a.archivos?.length ? (
                                                <div className="pt-2">
                                                    <div className="text-sm font-medium mb-1">Archivos</div>
                                                    <ul className="flex flex-col gap-2">
                                                        {a.archivos.map((f) => (
                                                            <li key={f.id} className="flex items-center justify-between gap-3 text-sm">
                                                                <span className="truncate flex-1">{f.nombre_original || f.path}</span>
                                                                <div className="flex items-center gap-2 shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => descargarArchivo("atencion", f.id, true, f.nombre_original)}
                                                                        className="px-2 py-1 rounded-md border hover:bg-indigo-50 hover:border-indigo-300 text-indigo-700 active:bg-indigo-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                                                                    >
                                                                        Ver
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => descargarArchivo("atencion", f.id, false, f.nombre_original)}
                                                                        className="px-2 py-1 rounded-md border hover:bg-emerald-50 hover:border-emerald-300 text-emerald-700 active:bg-emerald-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                                                                    >
                                                                        Descargar
                                                                    </button>
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            ) : (
                                                <div className="text-sm text-gray-500">Sin archivos.</div>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-sm text-gray-500">No hay atenciones.</div>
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
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {payload.data.recomendacion.map((r) => (
                                        <article key={r.id} className="border rounded-2xl p-4 space-y-2 bg-white/70">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="font-medium">{r.categoria || "Recomendación"}</div>
                                                <div className="text-xs rounded-full px-2 py-1 bg-yellow-100 text-yellow-700 shrink-0">
                                                    {r.prioridad || "—"}
                                                </div>
                                            </div>
                                            <div className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                                                {r.recomendacion || "-"}
                                            </div>
                                            {/* Registrado por */}
                                            <div className="pt-1 text-xs text-gray-500">
                                                Registrado por: <span className="font-medium text-gray-700">
                                                    {r.registrado_por?.nombre || "—"}
                                                </span>
                                                {" — "}
                                                {r.registrado_por?.rol || "—"}
                                            </div>
                                            {/* Archivos */}
                                            {r.archivos?.length ? (
                                                <div className="pt-2">
                                                    <div className="text-sm font-medium mb-1">Archivos</div>
                                                    <ul className="flex flex-col gap-2">
                                                        {r.archivos.map((f) => (
                                                            <li key={f.id} className="flex items-center justify-between gap-3 text-sm">
                                                                <span className="truncate flex-1">{f.nombre_original || f.path}</span>
                                                                <div className="flex items-center gap-2 shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => descargarArchivo("recomendacion", f.id, true, f.nombre_original)}
                                                                        className="px-2 py-1 rounded-md border hover:bg-indigo-50 hover:border-indigo-300 text-indigo-700 active:bg-indigo-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                                                                    >
                                                                        Ver
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => descargarArchivo("recomendacion", f.id, false, f.nombre_original)}
                                                                        className="px-2 py-1 rounded-md border hover:bg-emerald-50 hover:border-emerald-300 text-emerald-700 active:bg-emerald-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                                                                    >
                                                                        Descargar
                                                                    </button>
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>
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
