import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import dayjs from "dayjs";
import "dayjs/locale/es";

// Locale ES
dayjs.locale("es");

// Estilos suaves
const box = {
  borderRadius: 16,
  background: "white",
  boxShadow: "0 8px 30px rgba(31,38,135,.12)",
  padding: 20,
};

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Lima";

const MOTIVATION = [
  { icon: "🌤️", title: "Brisa suave", hint: "Respira hondo, paso a paso." },
  { icon: "🌧️", title: "Lluvia amable", hint: "Las nubes también pasan, tú sigues." },
  { icon: "☀️", title: "Cielo claro", hint: "Hoy es buen día para cuidarte." },
  { icon: "⛅", title: "Tarde calmada", hint: "Pequeños avances cuentan mucho." },
  { icon: "🌙", title: "Noche tranquila", hint: "Descansar también es progreso." },
];

export default function DashboardHeader({ user, perfilId }) {
  const [now, setNow] = useState(dayjs());
  const [motIdx, setMotIdx] = useState(0);
  const motTimer = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setNow(dayjs()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    motTimer.current = setInterval(() => {
      setMotIdx((i) => (i + 1) % MOTIVATION.length);
    }, 120000);
    return () => clearInterval(motTimer.current);
  }, []);

  const saludo = useMemo(() => {
    const h = now.hour();
    if (h < 12) return "Buenos días";
    if (h < 19) return "Buenas tardes";
    return "Buenas noches";
  }, [now]);

  const nombre = useMemo(() => {
    if (!user) return "";
    const isApo = String(perfilId).toLowerCase().includes("apoderado");
    if (isApo && user?.apoderado?.nombre) return user.apoderado.nombre;
    return user.nombre ?? user.name ?? "";
  }, [user, perfilId]);

  const mot = MOTIVATION[motIdx];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "2fr 1fr",
        gap: 16,
      }}
    >
      {/* Tarjeta grande: saludo + hora + IMAGEN */}
      <div style={{ ...box, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ color: "#6B7280", fontSize: 16, fontWeight: 500 }}>
            {saludo}
            {nombre ? `, ${nombre}` : ""}
            {perfilId ? ` — ${perfilId}` : ""}
          </div>
          <div style={{ fontSize: 44, lineHeight: 1.1, fontWeight: 800, marginTop: 6 }}>
            {now.format("h:mm a")}
          </div>
          <div style={{ color: "#9CA3AF", fontSize: 12, marginTop: 6 }}>Zona horaria: {tz}</div>
          <div style={{ color: "#6B7280", fontSize: 14, marginTop: 8 }}>
            Ten un día lleno de energía 🌱 — pequeños pasos cuentan.
          </div>
        </div>

        {/* Imagen fija con efecto hover */}
        <motion.div
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.98 }}
          style={{ width: 180, height: 180, display: "grid", placeItems: "center" }}
        >
          <img
            src="https://i.pinimg.com/736x/67/8f/4b/678f4bbbe1ac1b655c9d4a3feea262c7.jpg"
            alt="Persona en yoga"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              borderRadius: 12,
            }}
          />
        </motion.div>
      </div>

      {/* Tarjeta pequeña: clima motivacional */}
      <div style={{ ...box }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 28 }}>{mot.icon}</div>
          <div>
            <div style={{ fontWeight: 700, color: "#6F66F7" }}>{mot.title}</div>
            <div style={{ color: "#6B7280", fontSize: 12 }}>{now.format("dddd, D MMM")}</div>
          </div>
          <div style={{ marginLeft: "auto", fontSize: 22, color: "#6B7280" }}>26°</div>
        </div>
        <div style={{ marginTop: 10, color: "#374151", fontSize: 14 }}>{mot.hint}</div>

      </div>
    </div>
  );
}
