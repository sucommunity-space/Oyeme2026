import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { register } from "../../services/authService";

export default function RegistroFacilitadora() {
  const navigate = useNavigate();

  const initialForm = {
    tipo_registro: "facilitadora",
    rol_id: "",
    // Usuario
    name: "",
    nombre: "",
    ape_paterno: "",
    ape_materno: "",
    telefono: "",
    email: "",
    password: "",
    password_confirmation: "",
    // Facilitadora obligatorios
    disponibilidad_id: "",
    tipo_documento: "",
    num_documento: "",
    fecha_nacimiento: "",
    pais: "",
    especialidad: "",
    anios_experiencia: "",
    experiencia_tca_anios: "",
    idiomas_atencion: "",
    modalidad_atencion: "",
    metodos_pago: ""
  };

  const [form, setForm] = useState(initialForm);
  const [mensaje, setMensaje] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(false);

  //toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  // traductor de errores
  const translateError = (msg) => {
    const map = {
      "The name has already been taken.": "⚠️ El usuario ya está en uso.",
      "The email has already been taken.": "⚠️ El correo ya está registrado.",
      "The password confirmation does not match.": "⚠️ La confirmación de contraseña no coincide.",
      "The given data was invalid.": "⚠️ Datos inválidos, revisa el formulario."
    };
    return map[msg] || msg;
  };

  const ErrorMsg = ({ field }) =>
    formErrors?.[field]?.length ? (
      <p className="text-red-600 text-sm mt-1">{translateError(formErrors[field][0])}</p>
    ) : null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    // idiomas_atencion como checklist
    if (name === "idiomas_atencion") {
      let idiomas = form.idiomas_atencion
        ? form.idiomas_atencion.split(",")
        : [];
      if (checked) {
        if (!idiomas.includes(value)) idiomas.push(value);
      } else {
        idiomas = idiomas.filter((i) => i !== value);
      }
      setForm((prev) => ({
        ...prev,
        idiomas_atencion: idiomas.join(","),
      }));
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const llenarDatosPrueba = () => {
    setForm({
      ...form,
      rol_id: "3",
      name: "facilitadora_test",
      nombre: "Carolina",
      ape_paterno: "Fernández",
      ape_materno: "Rojas",
      telefono: "+51923456789",
      email: "facilitadora@example.com",
      password: "Password123!",
      password_confirmation: "Password123!",
      tipo_documento: "CE",
      num_documento: "X123456",
      fecha_nacimiento: "1987-11-10",
      pais: "Perú",
      especialidad: "Psicología",
      anios_experiencia: "8",
      experiencia_tca_anios: "5",
      idiomas_atencion: "Español,Inglés",
      modalidad_atencion: "Online",
      metodos_pago: "Yape/Plin,Transferencia"
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensaje("");
    setFormErrors({});

    // validación contraseña robusta
    const strongPwd =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    if (!strongPwd.test(form.password)) {
      setMensaje("❌ La contraseña debe tener mínimo 8 caracteres, incluir mayúscula, minúscula, número y símbolo.");
      return;
    }
    if (form.password !== form.password_confirmation) {
      setMensaje("❌ Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const response = await register(form);
      if (response.token) {
        setMensaje("✅ Registro exitoso");
        navigate("/dashboard");
      } else {
        setMensaje("❌ No se recibió el token");
      }
    } catch (error) {
      if (error.response?.status === 422 && error.response?.data?.errors) {
        setFormErrors(error.response.data.errors);
      } else if (error.response?.data?.message) {
        setMensaje("❌ " + translateError(error.response.data.message));
      } else {
        setMensaje("❌ Error inesperado, intenta de nuevo");
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "input w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-brand-aqua";

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-aqua/10 to-brand-peach/10 flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-xl p-8">
        <h2 className="text-3xl font-bold text-center text-brand-black mb-6 flex items-center justify-center gap-2">
          <span className="material-icons text-brand-peach">health_and_safety</span>
          Registro Facilitadora
        </h2>

        <button
          type="button"
          onClick={llenarDatosPrueba}
          className="mb-6 w-full py-2 px-4 bg-brand-aqua text-brand-black font-semibold rounded-lg shadow hover:bg-brand-peach hover:text-white transition flex items-center justify-center gap-2"
        >
          <span className="material-icons">bolt</span>
          Llenar datos de prueba
        </button>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* DATOS USUARIO */}
          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="text-lg font-semibold text-brand-black flex items-center gap-2">
              <span className="material-icons text-brand-aqua">person</span>
              Datos de Usuario
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <label>
                Rol *
                <select name="rol_id" value={form.rol_id} onChange={handleChange} className={inputClass} required>
                  <option value="">-- Selecciona Rol --</option>
                  <option value="3">Terapeuta</option>
                  <option value="4">Médico</option>
                  <option value="5">Nutricionista</option>
                </select>
                <ErrorMsg field="rol_id" />
              </label>

              <label>
                Usuario *
                <input name="name" value={form.name} onChange={handleChange} className={inputClass} required />
                <ErrorMsg field="name" />
              </label>

              <label>
                Nombre *
                <input name="nombre" value={form.nombre} onChange={handleChange} className={inputClass} required />
                <ErrorMsg field="nombre" />
              </label>

              <label>
                Apellido paterno
                <input name="ape_paterno" value={form.ape_paterno} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="ape_paterno" />
              </label>

              <label>
                Apellido materno
                <input name="ape_materno" value={form.ape_materno} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="ape_materno" />
              </label>

              <label>
                Teléfono
                <input name="telefono" value={form.telefono} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="telefono" />
              </label>

              <label>
                Correo *
                <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass} required />
                <ErrorMsg field="email" />
              </label>

              {/* Contraseña con ojito */}
              <div className="relative">
                <label>Contraseña *</label>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-8 text-gray-500 hover:text-gray-700"
                  tabIndex={-1}
                >
                  <span className="material-icons">{showPassword ? "visibility_off" : "visibility"}</span>
                </button>
                <ErrorMsg field="password" />
              </div>

              <div className="relative">
                <label>Confirmar contraseña *</label>
                <input
                  type={showPasswordConfirm ? "text" : "password"}
                  name="password_confirmation"
                  value={form.password_confirmation}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                  className="absolute right-3 top-8 text-gray-500 hover:text-gray-700"
                  tabIndex={-1}
                >
                  <span className="material-icons">{showPasswordConfirm ? "visibility_off" : "visibility"}</span>
                </button>
                <ErrorMsg field="password_confirmation" />
              </div>

              {/* Medidor */}
              {form.password && (
                <div className="col-span-2">
                  <p
                    className={`text-sm ${
                      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/.test(form.password)
                        ? "text-green-600"
                        : /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(form.password)
                        ? "text-yellow-600"
                        : "text-red-600"
                    }`}
                  >
                    {form.password.length < 8
                      ? "Fortaleza: Débil"
                      : /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/.test(form.password)
                      ? "Fortaleza: Fuerte"
                      : "Fortaleza: Media"}
                  </p>
                </div>
              )}
            </div>
          </fieldset>

          {/* DATOS FACILITADORA */}
          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="text-lg font-semibold text-brand-black flex items-center gap-2">
              <span className="material-icons text-brand-aqua">work</span>
              Datos de Facilitadora
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <label>
                Tipo documento
                <select name="tipo_documento" value={form.tipo_documento} onChange={handleChange} className={inputClass}>
                  <option value="">-- Tipo documento --</option>
                  <option value="DNI">DNI</option>
                  <option value="CE">CE</option>
                  <option value="Pasaporte">Pasaporte</option>
                </select>
                <ErrorMsg field="tipo_documento" />
              </label>

              <label>
                Número documento
                <input name="num_documento" value={form.num_documento} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="num_documento" />
              </label>

              <label>
                Fecha de nacimiento
                <input type="date" name="fecha_nacimiento" value={form.fecha_nacimiento} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="fecha_nacimiento" />
              </label>

              <label>
                País
                <select name="pais" value={form.pais} onChange={handleChange} className={inputClass}>
                  <option value="">País</option>
                  <option value="Perú">Perú</option>
                  <option value="Otro">Otro</option>
                </select>
                <ErrorMsg field="pais" />
              </label>

              <label>
                Especialidad
                <select name="especialidad" value={form.especialidad} onChange={handleChange} className={inputClass}>
                  <option value="">Especialidad</option>
                  <option value="Psicología">Psicología</option>
                  <option value="Psiquiatría">Psiquiatría</option>
                  <option value="Nutrición clínica">Nutrición clínica</option>
                  <option value="Nutrición deportiva">Nutrición deportiva</option>
                  <option value="Medicina General">Medicina General</option>
                  <option value="Otro">Otro</option>
                </select>
                <ErrorMsg field="especialidad" />
              </label>

              <label>
                Años experiencia
                <input type="number" name="anios_experiencia" value={form.anios_experiencia} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="anios_experiencia" />
              </label>

              <label>
                Experiencia TCA (años)
                <input type="number" name="experiencia_tca_anios" value={form.experiencia_tca_anios} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="experiencia_tca_anios" />
              </label>

              {/* Idiomas checklist */}
              <div className="col-span-2">
                <p className="font-medium mb-2">Idiomas de atención</p>
                {["Español", "Inglés", "Quechua", "Portugués", "Otro"].map((lang) => (
                  <label key={lang} className="mr-4 inline-flex items-center">
                    <input
                      type="checkbox"
                      name="idiomas_atencion"
                      value={lang}
                      checked={form.idiomas_atencion.split(",").includes(lang)}
                      onChange={handleChange}
                      className="mr-1"
                    />
                    {lang}
                  </label>
                ))}
                <ErrorMsg field="idiomas_atencion" />
              </div>

              <label>
                Modalidad de atención
                <select name="modalidad_atencion" value={form.modalidad_atencion} onChange={handleChange} className={inputClass}>
                  <option value="">Modalidad</option>
                  <option value="Online">Online</option>
                  <option value="Presencial">Presencial</option>
                  <option value="Mixta">Mixta</option>
                </select>
                <ErrorMsg field="modalidad_atencion" />
              </label>

              <label>
                Métodos de pago
                <select name="metodos_pago" value={form.metodos_pago} onChange={handleChange} className={inputClass}>
                  <option value="">Métodos de pago</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Yape/Plin">Yape/Plin</option>
                  <option value="Efectivo">Efectivo</option>
                </select>
                <ErrorMsg field="metodos_pago" />
              </label>
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-aqua text-brand-black font-bold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition transform hover:scale-105"
          >
            {loading ? "Registrando..." : "Registrar Facilitadora"}
          </button>
        </form>

        {mensaje && <p className="text-center mt-4 font-medium text-brand-black">{mensaje}</p>}
      </div>
    </div>
  );
}
