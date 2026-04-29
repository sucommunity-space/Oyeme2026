import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [mensaje, setMensaje] = useState("");
  const [errores, setErrores] = useState({});
  const [loading, setLoading] = useState(false);

  //toggle ver contraseña
  const [showPassword, setShowPassword] = useState(false);

  // === Fondo dinámico ===
  const [bgIndex, setBgIndex] = useState(0);
  const backgrounds = [
    "https://images.unsplash.com/photo-1508780709619-79562169bc64?auto=format&fit=crop&q=80&w=1600",
    "https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&q=80&w=1600",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=1600",
    "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=1600",
  ];
  useEffect(() => {
    const interval = setInterval(
      () => setBgIndex((p) => (p + 1) % backgrounds.length),
      10000
    );
    return () => clearInterval(interval);
  }, []);

  // === Traductor de errores ===
  const translateError = (msg) => {
    const map = {
      "The given data was invalid.": "❌ Datos inválidos, revisa el formulario.",
      "These credentials do not match our records.": "❌ Credenciales incorrectas.",
    };
    return map[msg] || msg;
  };

  const ErrorMsg = ({ field }) =>
    errores?.[field]?.length ? (
      <p className="text-red-600 text-sm mt-1">
        {translateError(
          Array.isArray(errores[field]) ? errores[field][0] : errores[field]
        )}
      </p>
    ) : null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrores({});
    setMensaje("");
    setLoading(true);

    try {
      const response = await login(form);

      if (response.token) {
        setMensaje("✅ Inicio de sesión exitoso");
        if (
          response.user &&
          response.user.rol &&
          response.user.rol.nombre === "Apoderado"
        ) {
          navigate("/seleccion-perfil");
        } else {
          navigate("/dashboard");
        }
      } else {
        setMensaje("❌ Credenciales incorrectas o token no recibido");
      }
    } catch (error) {
      if (error.response) {
        if (error.response.status === 422) {
          setErrores(error.response.data.errors || {});
          setMensaje("❌ Errores de validación");
        } else if (error.response.status === 401) {
          setMensaje("❌ Credenciales incorrectas");
        } else {
          setMensaje(
            "❌ " + (error.response.data.message || "Error desconocido")
          );
        }
      } else {
        setMensaje("❌ Error: " + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center">
      {/* Fondo dinámico con overlay */}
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
        <div className="absolute inset-0 bg-black/45" />
      </div>

      {/* Card de login */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl p-8">
        {/* Icono/Avatar */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 bg-brand-aqua rounded-full flex items-center justify-center shadow-md">
            <span className="material-icons text-white text-4xl">person</span>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-brand-black text-center">
          Iniciar sesión
        </h2>
        <p className="text-brand-black/70 text-center mb-6">
          Accede a tu cuenta para continuar
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-left font-medium text-brand-black">
              Email
            </label>
            <input
              type="email"
              name="email"
              placeholder="Correo electrónico"
              value={form.email}
              onChange={handleChange}
              required
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-aqua"
            />
            <ErrorMsg field="email" />
          </div>

          {/* Password con ojito */}
          <div className="relative">
            <label className="block text-left font-medium text-brand-black">
              Contraseña
            </label>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Contraseña"
              value={form.password}
              onChange={handleChange}
              required
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-aqua"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-9 text-gray-500 hover:text-gray-700"
              tabIndex={-1}
            >
              <span className="material-icons">
                {showPassword ? "visibility_off" : "visibility"}
              </span>
            </button>
            <ErrorMsg field="password" />
          </div>

          {/* Remember me */}
          <label className="flex items-center gap-2 text-sm text-brand-black/80">
            <input
              type="checkbox"
              name="remember"
              checked={form.remember}
              onChange={handleChange}
              className="accent-brand-aqua"
            />
            Recuérdame
          </label>

          {/* Botón */}
          <button
            type="submit"
            className="w-full px-4 py-2 bg-brand-aqua text-brand-black font-semibold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "Ingresando..." : "Iniciar Sesión"}
          </button>
        </form>

        {/* Mensaje */}
        {mensaje && (
          <div
            className={`mt-4 p-3 rounded-lg text-sm font-medium ${
              mensaje.includes("✅")
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {mensaje}
          </div>
        )}

        {/* Enlaces auxiliares */}
        <div className="mt-6 text-center space-y-2 text-sm">
          <p>
            ¿Eres nuevo?{" "}
            <a
              href="/registro"
              className="text-brand-peach font-semibold hover:underline"
            >
              Regístrate aquí
            </a>
          </p>
          <p>
            <a href="/forgot-password" className="text-brand-aqua hover:underline">
              ¿Olvidaste tu contraseña?
            </a>
          </p>
        </div>
      </div>

      {/* Volver a inicio */}
      <a
        href="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-white hover:text-brand-aqua transition"
      >
        <span className="material-icons">arrow_back</span>
        Volver a inicio
      </a>

      {/* Logo */}
      <div className="absolute bottom-6 right-6 text-white opacity-80">
        <img src="/img/logo blanco.png" alt="Óyeme" className="h-10" />
        <p className="text-xs">Bienestar y crecimiento</p>
      </div>
    </div>
  );
}
