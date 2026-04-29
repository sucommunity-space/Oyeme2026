// frontend/src/pages/configuracion/ConfiguracionGC.jsx
import { useLocation } from "react-router-dom";
import AvailabilityCalendarPicker from "@/components/citas/AvailabilityCalendarPicker";

export default function ConfiguracionGC() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const gcOk = params.get("gc") === "ok"; // viene de /google/success?gc=ok

  return (
    <div style={{ padding: 20 }}>
      <h1 style={{ marginBottom: 12 }}>Google Calendar — Disponibilidad</h1>

      {gcOk && (
        <div
          style={{
            padding: "10px 12px",
            background: "#ECFDF5",
            border: "1px solid #10B981",
            borderRadius: 6,
            color: "#065F46",
            marginBottom: 12,
          }}
        >
          ✅ Tu cuenta de Google se conectó correctamente.
        </div>
      )}

      <p style={{ color: "#555", marginBottom: 16 }}>
        Selecciona el calendario donde crearás <b>ventanas de disponibilidad</b>.
        Tu disponibilidad para agendar se calculará a partir de esas ventanas, restando
        automáticamente tus eventos ocupados del calendario principal y aplicando la regla de ≥ 24h.
      </p>

      <AvailabilityCalendarPicker />
    </div>
  );
}
