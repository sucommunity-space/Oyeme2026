import { useEffect, useState } from "react";
import apiClient from "../../apiClient";
import { useNavigate } from "react-router-dom";
import LogoutButton from "../../components/LogoutButton";

export default function SeleccionPerfil() {
  const [perfiles, setPerfiles] = useState({ apoderado: null, pacientes: [] });
  const [mostrarPin, setMostrarPin] = useState(false);
  const [pin, setPin] = useState("");
  const [bgIndex, setBgIndex] = useState(0);
  const navigate = useNavigate();

  // === Fondos dinámicos ===
  const backgrounds = [
    "https://images.unsplash.com/photo-1508780709619-79562169bc64?auto=format&fit=crop&q=80&w=1600",
    "https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&q=80&w=1600",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=1600",
  ];
  useEffect(() => {
    const interval = setInterval(
      () => setBgIndex((p) => (p + 1) % backgrounds.length),
      10000
    );
    return () => clearInterval(interval);
  }, []);

  // === Cargar perfiles ===
  useEffect(() => {
    apiClient
      .get("/api/perfiles")
      .then((res) => setPerfiles(res.data))
      .catch(() => navigate("/dashboard"));
  }, [navigate]);

  const seleccionarPerfil = (perfil) => {
    if (perfil.tipo === "apoderado" && perfil.pin_required) {
      setMostrarPin(true);
    } else {
      guardarPerfil(perfil);
    }
  };

  const guardarPerfil = (perfil) => {
    if (perfil.tipo === "apoderado") {
      localStorage.setItem("perfil", "apoderado");
    } else {
      localStorage.setItem("perfil", String(perfil.id));
    }
    localStorage.setItem("perfil_tipo", perfil.tipo);
    localStorage.setItem("perfil_nombre", perfil.nombre);
    navigate("/dashboard");
  };

  const validarPin = async () => {
    try {
      const { data } = await apiClient.post("/api/perfiles/validar-pin", {
        pin,
      });
      if (data.ok) guardarPerfil(perfiles.apoderado);
    } catch {
      alert("PIN incorrecto");
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-20">
      {/* Botón salir */}
      <div className="absolute top-6 right-6 z-20">
        <LogoutButton>
          <div className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white font-semibold rounded-lg shadow-md hover:bg-red-600 transition">
            <span className="material-icons">logout</span>
            Salir
          </div>
        </LogoutButton>
      </div>

      {/* Fondo dinámico */}
      <div className="absolute inset-0 overflow-hidden">
        {backgrounds.map((bg, i) => (
          <div
            key={i}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-[3000ms] ease-in-out ${
              i === bgIndex ? "opacity-100" : "opacity-0"
            }`}
            style={{ backgroundImage: `url(${bg})` }}
          />
        ))}
        <div className="absolute inset-0 bg-black/50" />
      </div>

      {/* === Título === */}
      <div className="relative z-10 text-center mb-14 text-white">
        <h2 className="text-3xl md:text-4xl font-extrabold">
          Selecciona un perfil
        </h2>
        <p className="text-white/80 mt-2">
          Ingresa como apoderado o paciente adolescente
        </p>
      </div>

      {/* === Perfiles (centrados, con más separación) === */}
      <div className="relative z-10 flex gap-16 justify-center flex-wrap">
        {perfiles.apoderado && (
          <div
            onClick={() => seleccionarPerfil(perfiles.apoderado)}
            className="bg-white rounded-2xl shadow-xl p-10 flex flex-col items-center text-center cursor-pointer transform transition hover:scale-105 hover:shadow-2xl w-72"
          >
            <div className="w-28 h-28 flex items-center justify-center bg-brand-aqua rounded-full shadow-lg mb-8">
              <span className="material-icons text-7xl text-white">
                supervisor_account
              </span>
            </div>
            <h3 className="text-2xl font-bold text-brand-black">
              {perfiles.apoderado.nombre}
            </h3>
            <p className="text-brand-aqua font-medium mt-2">Apoderado</p>
          </div>
        )}

        {perfiles.pacientes.map((p) => (
          <div
            key={p.id}
            onClick={() => seleccionarPerfil(p)}
            className="bg-white rounded-2xl shadow-xl p-10 flex flex-col items-center text-center cursor-pointer transform transition hover:scale-105 hover:shadow-2xl w-72"
          >
            <div className="w-28 h-28 flex items-center justify-center bg-brand-peach rounded-full shadow-lg mb-8">
              <span className="material-icons text-7xl text-white">face_6</span>
            </div>
            <h3 className="text-2xl font-bold text-brand-black">{p.nombre}</h3>
            <p className="text-brand-peach font-medium mt-2">Paciente</p>
          </div>
        ))}
      </div>

      {/* === PIN === */}
      {mostrarPin && (
        <div className="relative z-20 mt-12 bg-white p-8 rounded-xl shadow-lg text-center w-full max-w-sm">
          <h4 className="text-lg font-semibold text-brand-black mb-4">
            Ingresar PIN
          </h4>
          <div className="flex items-center gap-2">
            <input
              type="password"
              placeholder="PIN (4–6 dígitos)"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-aqua"
            />
            <button
              onClick={validarPin}
              className="px-4 py-2 bg-brand-aqua text-brand-black font-semibold rounded-lg hover:bg-brand-peach hover:text-white transition"
            >
              Acceder
            </button>
          </div>
        </div>
      )}
    </div>
  );
}