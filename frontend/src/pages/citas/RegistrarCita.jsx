import { useEffect, useMemo, useState } from "react";
import apiClient from "@/apiClient";
import { useAuth } from "@/context/AuthContext";
import EmailContactoField from "@/components/citas/EmailContactoField";
import {
  buildCitaPayloadFromSlot,
  crearCita,
} from "@/services/citas/citasService";
import usePerfilActivo from "@/hooks/usePerfilActivo";

export default function RegistrarCita() {
  const { user } = useAuth();

  // ---- Perfil activo (apoderado | paciente) ----
  const {
    esApoderado,
    esPaciente,
    pacienteId: pacienteIdActivo,
    perfilLabel,
  } = usePerfilActivo();

  // --- estado base ---
  const [staff, setStaff] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState("");

  const [profesionalId, setProfesionalId] = useState("");
  const [tz, setTz] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Lima"
  );
  const [slotMinutos, setSlotMinutos] = useState(30);
  const [motivo, setMotivo] = useState("");

  const [correoContacto, setCorreoContacto] = useState(""); // vacío => backend usa email de la cuenta
  const [invitadosExtra, setInvitadosExtra] = useState(""); // coma-separados

  // --- disponibilidad ---
  const [disp, setDisp] = useState({
    slots: [],
    busy: [],
    calendarId: "primary",
  });
  const [loadingDisp, setLoadingDisp] = useState(false);
  const [dispError, setDispError] = useState("");

  const todayPlus24h = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1); // Regla de >= 24h
    return d.toISOString().slice(0, 10);
  }, []);

  const [fechaSel, setFechaSel] = useState(todayPlus24h);
  const [slotSel, setSlotSel] = useState(null);

  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [errorAgendar, setErrorAgendar] = useState("");

  // ------- helpers -------
  function formatHM(isoStr) {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return isoStr;
    }
  }

  function ymdFromIso(isoStr) {
    try {
      const d = new Date(isoStr);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    } catch {
      return "";
    }
  }

  const slotsDelDia = useMemo(() => {
    if (!disp?.slots?.length || !fechaSel) return [];
    return disp.slots.filter((s) => ymdFromIso(s.start) === fechaSel);
  }, [disp, fechaSel]);

  // ------- carga staff (FILTRADO POR PERFIL ACTIVO) -------
  useEffect(() => {
    let mounted = true;
    setLoadingStaff(true);
    setStaffError("");

    apiClient
      .get("/api/staff/permitidos")
      .then(({ data }) => {
        if (!mounted) return;

        // El endpoint devuelve un array con: id, rol, label_con_rol (y nombre_apellidos/label)
        const toLabel = (p) =>
          p.label_con_rol ||
          p.label ||
          p.nombre_apellidos ||
          p.name ||
          p.email ||
          `Staff #${p.id ?? p.usuario_id ?? p.user_id ?? "?"}`;

        const list = (Array.isArray(data) ? data : [])
          .map((p) => ({
            id: p.id ?? p.usuario_id ?? p.user_id,
            label: toLabel(p),   // <- “Nombre Apellidos — Rol”
            rol: p.rol ?? null,  // opcional (por si lo quieres usar luego)
          }))
          .filter((x) => x.id);
        setStaff(list);
      })
      .catch((err) => {
        if (!mounted) return;
        console.error(err);
        setStaffError(
          "No se pudo cargar tu staff permitido. Puedes ingresar el ID del profesional manualmente."
        );
      })
      .finally(() => {
        if (mounted) setLoadingStaff(false);
      });

    return () => {
      mounted = false;
    };
  }, [esApoderado, esPaciente, pacienteIdActivo]);

  // ------- carga disponibilidad al cambiar profesional / slot / tz -------
  useEffect(() => {
    if (!profesionalId) {
      setDisp({ slots: [], busy: [], calendarId: "primary" });
      setSlotSel(null);
      return;
    }

    setLoadingDisp(true);
    setDispError("");
    setSlotSel(null);

    apiClient
      .get(
        `/api/citas/disponibilidad/${profesionalId}?slot=${slotMinutos}&dias=14&tz=${encodeURIComponent(
          tz
        )}`
      )
      .then(({ data }) => {
        const safe = data || { slots: [], busy: [], calendarId: "primary" };
        setDisp(safe);

        // Si la fecha actual no tiene slots, mueve a la primera fecha disponible
        const fechas = Array.from(
          new Set((safe.slots || []).map((s) => ymdFromIso(s.start)))
        ).sort((a, b) => new Date(a) - new Date(b));

        if (fechas.length && !fechas.includes(fechaSel)) {
          setFechaSel(fechas[0]);
        }
      })
      .catch((err) => {
        console.error(err);
        setDisp({ slots: [], busy: [], calendarId: "primary" });
        setDispError(
          err?.response?.data?.reason === "sin_conexion_google"
            ? "El profesional no tiene Google Calendar conectado."
            : "No se pudo cargar la disponibilidad."
        );
      })
      .finally(() => setLoadingDisp(false));
  }, [profesionalId, slotMinutos, tz]); // eslint-disable-line react-hooks/exhaustive-deps

  // ------- agendar -------
  async function handleAgendar() {
    setErrorAgendar("");
    setResultado(null);

    // Validación: si actúa como paciente, se exige pacienteIdActivo; si apoderado, no
    if (esPaciente && !pacienteIdActivo) {
      setErrorAgendar("No se detectó el paciente activo.");
      return;
    }
    if (!profesionalId || !slotSel) {
      setErrorAgendar("Completa profesional y un horario disponible.");
      return;
    }

    try {
      setGuardando(true);

      const extras = (invitadosExtra || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

      // Payload base (fechas/horas/meet) desde el slot seleccionado
      const payloadBase = buildCitaPayloadFromSlot({
        slot: slotSel,
        // El servicio acepta estos nombres:
        pacienteId: esPaciente ? Number(pacienteIdActivo) : undefined,
        profesionalId: Number(profesionalId),
        tz,
        slotMinutos,
        motivo,
        correoContacto, // si está vacío, backend usa correo del usuario
        invitadosExtra: extras,
      });

      // Añade identidad del actor según Perfil-Activo
      const payload = esPaciente
        ? {
          ...payloadBase,
          actor_tipo: "paciente",
          paciente_id: Number(pacienteIdActivo),
        }
        : {
          ...payloadBase,
          actor_tipo: "apoderado",
        };

      const data = await crearCita(payload);
      setResultado(data);
      // Opcional: limpiar campos
      // setSlotSel(null); setMotivo(""); setCorreoContacto(""); setInvitadosExtra("");
    } catch (err) {
      console.error(err);
      const msg =
        err?.response?.data?.message ||
        "No se pudo agendar la cita. Intenta otra vez.";
      setErrorAgendar(msg);
    } finally {
      setGuardando(false);
    }
  }

  // ------- UI -------
  return (
    <div style={{ padding: 20, maxWidth: 980 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>Registrar Cita</h1>
      <p style={{ marginTop: 6, color: "#444" }}>
        Actuando como: <b>{perfilLabel}</b>. Las citas requieren mínimo 24 horas
        de anticipación. Se creará un Google Meet automáticamente.
      </p>

      {/* Profesional */}
      <section style={{ marginTop: 16 }}>
        <label className="block text-sm font-medium mb-1">
          Profesional (Terapeuta / Médico / Nutricionista / Mentor)
        </label>

        {!loadingStaff && staff?.length > 0 ? (
          <select
            value={profesionalId}
            onChange={(e) => setProfesionalId(e.target.value)}
            className="w-full border rounded px-3 py-2"
          >
            <option value="">— Selecciona —</option>
            {staff.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        ) : (
          <>
            {loadingStaff ? (
              <div className="text-sm text-gray-600">Cargando staff…</div>
            ) : (
              <>
                <div className="text-sm text-red-600 mb-2">{staffError}</div>
                <input
                  type="number"
                  min="1"
                  value={profesionalId}
                  onChange={(e) => setProfesionalId(e.target.value)}
                  className="w-full border rounded px-3 py-2"
                  placeholder="ID del profesional (fallback)"
                />
              </>
            )}
          </>
        )}
      </section>

      {/* Fecha */}
      <section style={{ marginTop: 16 }}>
        <label className="block text-sm font-medium mb-1">Fecha</label>
        <input
          type="date"
          value={fechaSel}
          min={todayPlus24h}
          onChange={(e) => setFechaSel(e.target.value)}
          className="w-full border rounded px-3 py-2"
        />
        <small className="text-gray-500">
          Mostramos horarios de los próximos 14 días (en {tz}).
        </small>
      </section>

      {/* Disponibilidad */}
      <section style={{ marginTop: 16 }}>
        <div className="flex items-center justify-between">
          <h3 style={{ fontWeight: 600 }}>Horarios disponibles</h3>
          <div className="flex items-center gap-2">
            <label className="text-sm">Duración</label>
            <select
              value={slotMinutos}
              onChange={(e) => setSlotMinutos(Number(e.target.value))}
              className="border rounded px-2 py-1"
            >
              {[15, 20, 30, 45, 60].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>

            <label className="text-sm">TZ</label>
            <input
              value={tz}
              onChange={(e) => setTz(e.target.value)}
              className="border rounded px-2 py-1"
              style={{ width: 200 }}
              placeholder="America/Lima"
            />
          </div>
        </div>

        {loadingDisp && (
          <div className="text-sm text-gray-600 mt-2">
            Cargando disponibilidad…
          </div>
        )}
        {dispError && (
          <div className="text-sm text-red-600 mt-2">{dispError}</div>
        )}

        {!loadingDisp && !dispError && (
          <>
            {slotsDelDia.length === 0 ? (
              <div className="text-sm text-gray-600 mt-2">
                No hay horarios disponibles para esta fecha.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                  gap: 8,
                  marginTop: 10,
                }}
              >
                {slotsDelDia.map((s) => {
                  const label = `${formatHM(s.start)} - ${formatHM(s.end)}`;
                  const isSel =
                    slotSel &&
                    slotSel.start === s.start &&
                    slotSel.end === s.end;
                  return (
                    <button
                      key={`${s.start}-${s.end}`}
                      onClick={() => setSlotSel(s)}
                      className={`border rounded px-2 py-2 text-sm ${isSel
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white hover:bg-gray-50"
                        }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
            {slotSel && (
              <div className="mt-3 text-sm">
                Seleccionado:{" "}
                <b>
                  {formatHM(slotSel.start)} - {formatHM(slotSel.end)}
                </b>
              </div>
            )}
          </>
        )}
      </section>

      {/* Motivo */}
      <section style={{ marginTop: 16 }}>
        <label className="block text-sm font-medium mb-1">
          Motivo (opcional)
        </label>
        <textarea
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          className="w-full border rounded px-3 py-2"
          rows={3}
          placeholder="Breve motivo de la consulta…"
        />
      </section>

      {/* Correo de contacto (cambiar opcional) */}
      <section style={{ marginTop: 16 }}>
        <EmailContactoField
          defaultEmail={user?.email || ""}
          value={correoContacto}
          onChange={setCorreoContacto}
        />
      </section>

      {/* Invitados extra */}
      <section style={{ marginTop: 16 }}>
        <label className="block text-sm font-medium mb-1">
          Invitados extra (opcional)
        </label>
        <input
          type="text"
          value={invitadosExtra}
          onChange={(e) => setInvitadosExtra(e.target.value)}
          className="w-full border rounded px-3 py-2"
          placeholder="correo1@dominio.com, correo2@dominio.com"
        />
        <small className="text-gray-500">
          Los invitados recibirán invitación; se crearán como asistentes del
          evento.
        </small>
      </section>

      {/* Agendar */}
      <section
        style={{ marginTop: 20, display: "flex", gap: 10, alignItems: "center" }}
      >
        <button
          onClick={handleAgendar}
          disabled={guardando}
          className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-60"
        >
          {guardando ? "Agendando…" : "Agendar cita"}
        </button>

        {errorAgendar && (
          <span className="text-sm text-red-600">{errorAgendar}</span>
        )}
      </section>

      {/* Resultado */}
      {resultado && (
        <section
          style={{
            marginTop: 16,
            padding: "12px 14px",
            border: "1px solid #A8DAB5",
            background: "#E6F4EA",
            borderRadius: 8,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 6 }}>¡Cita creada! ✅</div>
          <div className="text-sm">
            <div>
              ID Cita: <b>{resultado.cita_id}</b>
            </div>
            {resultado.meet_link && (
              <div className="mt-1">
                Enlace Meet:{" "}
                <a
                  href={resultado.meet_link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-700 underline"
                >
                  Unirme a la reunión
                </a>
              </div>
            )}
            <div className="mt-1">
              Inicio: <b>{new Date(resultado.start).toLocaleString()}</b>
            </div>
            <div className="mt-1">
              Asistentes:{" "}
              {Array.isArray(resultado.attendees)
                ? resultado.attendees.join(", ")
                : "—"}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
