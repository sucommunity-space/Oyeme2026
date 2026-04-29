import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { register } from "../../services/authService";

export default function RegistroMentor() {
  const navigate = useNavigate();

  const initialForm = {
    tipo_registro: "mentor",
    rol_id: "",
    name: "",
    nombre: "",
    ape_paterno: "",
    ape_materno: "",
    telefono: "",
    email: "",
    password: "",
    password_confirmation: "",
    disponibilidad_id: "",
    relacion_tca: "",
    anios_experiencia: "",
    tiempo_recuperacion: "",
    temas_apoyo: [],
    actividades_ofrecidas: [],
    antecedentes_policiales: false,
    formacion_salvaguarda: false,
    acuerdo_confidencialidad: false,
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
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const llenarDatosPrueba = () => {
    setForm({
      ...initialForm,
      rol_id: "6",
      name: "mentor_test",
      nombre: "Patricia",
      ape_paterno: "Ramírez",
      ape_materno: "Delgado",
      telefono: "+51913579246",
      email: "mentor@example.com",
      password: "Password123!",
      password_confirmation: "Password123!",
      relacion_tca: "Superación de TCA",
      anios_experiencia: "3",
      tiempo_recuperacion: "≥ 2 años",
      temas_apoyo: ["Acompañamiento emocional", "Manejo de ansiedad"],
      actividades_ofrecidas: ["Charlas grupales", "Acompañamiento 1:1"],
      antecedentes_policiales: true,
      formacion_salvaguarda: true,
      acuerdo_confidencialidad: true,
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
      const payload = {
        ...form,
        temas_apoyo: form.temas_apoyo.join(","),
        actividades_ofrecidas: form.actividades_ofrecidas.join(","),
      };

      const response = await register(payload);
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
          <span className="material-icons text-brand-peach">groups</span>
          Registro Mentor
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
                  <option value="6">Mentor Familiar</option>
                  <option value="7">Mentor de Pares</option>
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

          {/* DATOS MENTOR */}
          <fieldset className="border border-gray-200 rounded-lg p-4 space-y-4">
            <legend className="text-lg font-semibold text-brand-black flex items-center gap-2">
              <span className="material-icons text-brand-aqua">psychology</span>
              Datos de Mentor
            </legend>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label>
                Relación con TCA *
                <select name="relacion_tca" value={form.relacion_tca} onChange={handleChange} className={inputClass} required>
                  <option value="">Seleccione...</option>
                  <option value="Padre/madre de hija con TCA">Padre/madre de hija con TCA</option>
                  <option value="Familiar cercano">Familiar cercano</option>
                  <option value="Superación de TCA">Superación de TCA</option>
                  <option value="Voluntariado/acompañamiento">Voluntariado/acompañamiento</option>
                  <option value="Otra">Otra</option>
                </select>
                <ErrorMsg field="relacion_tca" />
              </label>

              <label>
                Años de experiencia
                <input type="number" name="anios_experiencia" value={form.anios_experiencia} onChange={handleChange} className={inputClass} />
                <ErrorMsg field="anios_experiencia" />
              </label>

              <label>
                Tiempo de recuperación
                <select name="tiempo_recuperacion" value={form.tiempo_recuperacion} onChange={handleChange} className={inputClass}>
                  <option value="">Seleccione...</option>
                  <option value="≥ 2 años">≥ 2 años</option>
                  <option value="1–2 años">1–2 años</option>
                  <option value="< 1 año">&lt; 1 año</option>
                </select>
                <ErrorMsg field="tiempo_recuperacion" />
              </label>
            </div>

            {/* TEMAS Y ACTIVIDADES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <p className="font-medium">Temas de Apoyo</p>
                {[
                  "Acompañamiento emocional",
                  "Límites y comunicación",
                  "Coordinación con profesionales",
                  "Red de apoyo",
                  "Acompañamiento entre pares",
                  "Hábitos saludables",
                  "Imagen corporal",
                  "Manejo de ansiedad",
                  "Reducción de disparadores",
                ].map((tema) => (
                  <label key={tema} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      value={tema}
                      checked={form.temas_apoyo.includes(tema)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setForm({ ...form, temas_apoyo: [...form.temas_apoyo, tema] });
                        } else {
                          setForm({ ...form, temas_apoyo: form.temas_apoyo.filter((t) => t !== tema) });
                        }
                      }}
                    />
                    {tema}
                  </label>
                ))}
                <ErrorMsg field="temas_apoyo" />
              </div>

              <div className="space-y-2">
                <p className="font-medium">Actividades Ofrecidas</p>
                {[
                  "Charlas grupales",
                  "Acompañamiento 1:1",
                  "Talleres",
                  "Seguimiento por chat",
                ].map((actividad) => (
                  <label key={actividad} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      value={actividad}
                      checked={form.actividades_ofrecidas.includes(actividad)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setForm({ ...form, actividades_ofrecidas: [...form.actividades_ofrecidas, actividad] });
                        } else {
                          setForm({ ...form, actividades_ofrecidas: form.actividades_ofrecidas.filter((a) => a !== actividad) });
                        }
                      }}
                    />
                    {actividad}
                  </label>
                ))}
                <ErrorMsg field="actividades_ofrecidas" />
              </div>
            </div>
          </fieldset>

          {/* CONSENTIMIENTOS */}
          <fieldset className="border border-gray-200 rounded-lg p-4 space-y-2">
            <legend className="text-lg font-semibold text-brand-black flex items-center gap-2">
              <span className="material-icons text-brand-aqua">check_circle</span>
              Consentimientos
            </legend>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="antecedentes_policiales" checked={form.antecedentes_policiales} onChange={handleChange} />
              Antecedentes policiales verificados
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="formacion_salvaguarda" checked={form.formacion_salvaguarda} onChange={handleChange} />
              Formación en salvaguarda
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="acuerdo_confidencialidad" checked={form.acuerdo_confidencialidad} onChange={handleChange} />
              Acuerdo de confidencialidad
            </label>
          </fieldset>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-aqua text-brand-black font-bold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition transform hover:scale-105"
          >
            {loading ? "Registrando..." : "Registrar Mentor"}
          </button>
        </form>

        {mensaje && <p className="text-center mt-4 font-medium text-brand-black">{mensaje}</p>}
      </div>
    </div>
  );
}
