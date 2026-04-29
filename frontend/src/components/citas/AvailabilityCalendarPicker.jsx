import { useEffect, useState } from "react";
import GoogleConnectButton from "@/components/citas/GoogleConnectButton";
import {
  fetchGoogleCalendars,
  saveAvailabilityCalendar,
} from "@/services/citas/googleCalendars";

export default function AvailabilityCalendarPicker() {
  const [loading, setLoading] = useState(true);
  const [needsConnect, setNeedsConnect] = useState(false);
  const [error, setError] = useState("");
  const [calendars, setCalendars] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    setNeedsConnect(false);
    setSavedOk(false);

    fetchGoogleCalendars()
      .then((data) => {
        if (!mounted) return;

        if (!data?.connected) {
          setNeedsConnect(true);
          setCalendars([]);
          setSelectedId("");
          return;
        }

        const items = data.items || [];
        setCalendars(items);

        // Por defecto selecciona el primario si existe; si no, el primero.
        const primary = items.find((i) => i.primary) || items[0];
        setSelectedId(primary ? primary.id : "");
      })
      .catch((e) => {
        if (!mounted) return;
        // Si el backend devolvió 409 (sin conexión Google), mostramos el botón para conectar.
        if (e?.response?.status === 409) {
          setNeedsConnect(true);
          setCalendars([]);
          setSelectedId("");
          return;
        }
        setError(e?.response?.data?.message || e.message || "Error al cargar calendarios.");
      })
      .finally(() => mounted && setLoading(false));

    return () => {
      mounted = false;
    };
  }, []);

  const onSave = async () => {
    if (!selectedId) return;
    setSaving(true);
    setError("");
    setSavedOk(false);
    try {
      const chosen = calendars.find((c) => c.id === selectedId);
      await saveAvailabilityCalendar({
        id: selectedId,
        summary: chosen?.summary || null,
      });
      setSavedOk(true);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: 12 }}>Cargando calendarios…</div>;
  }

  if (needsConnect) {
    return (
      <div style={{ padding: 12, border: "1px solid #eee", borderRadius: 8 }}>
        <h3 style={{ margin: 0 }}>Conecta tu Google Calendar</h3>
        <p style={{ marginTop: 8, color: "#555" }}>
          Para elegir tu calendario de disponibilidad, primero conecta tu cuenta de Google.
        </p>
        <GoogleConnectButton />
      </div>
    );
  }

  return (
    <div style={{ padding: 12, border: "1px solid #eee", borderRadius: 8 }}>
      <h3 style={{ margin: 0 }}>Calendario de disponibilidad</h3>
      <p style={{ marginTop: 8, color: "#555" }}>
        Selecciona el calendario de Google donde crearás <b>ventanas de disponibilidad</b>.
        Tus citas reales se agendarán en tu calendario principal y se restarán automáticamente
        de la disponibilidad.
      </p>

      {error && (
        <div style={{ marginTop: 8, color: "#b00020" }}>
          {error}
        </div>
      )}
      {savedOk && (
        <div style={{ marginTop: 8, color: "#0a7a27" }}>
          ¡Guardado! Usaremos este calendario para leer tus ventanas de disponibilidad.
        </div>
      )}

      {calendars.length === 0 ? (
        <div style={{ marginTop: 8, color: "#555" }}>
          No se encontraron calendarios en tu cuenta.
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          {calendars.map((cal) => (
            <label
              key={cal.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 0",
                borderBottom: "1px dashed #eee",
                cursor: "pointer",
              }}
            >
              <input
                type="radio"
                name="availabilityCalendar"
                value={cal.id}
                checked={selectedId === cal.id}
                onChange={() => setSelectedId(cal.id)}
              />
              <div>
                <div style={{ fontWeight: 600 }}>
                  {cal.summary || cal.id}
                  {cal.primary ? (
                    <span style={{
                      marginLeft: 8,
                      fontSize: 12,
                      padding: "2px 6px",
                      border: "1px solid #999",
                      borderRadius: 12
                    }}>
                      Primario
                    </span>
                  ) : null}
                </div>
                <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>
                  {cal.timeZone} · acceso: {cal.accessRole}
                </div>
              </div>
            </label>
          ))}
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <button
          onClick={onSave}
          disabled={!selectedId || saving}
          style={{
            padding: "8px 14px",
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: !selectedId || saving ? "not-allowed" : "pointer",
          }}
        >
          {saving ? "Guardando…" : "Guardar como disponibilidad"}
        </button>
      </div>
    </div>
  );
}
