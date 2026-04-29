import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { register } from "../../services/authService";

export default function RegistroApoderado() {
  const navigate = useNavigate();

  const initialForm = {
    tipo_registro: "apoderado",
    name: "",
    nombre: "",
    ape_paterno: "",
    ape_materno: "",
    telefono: "",
    email: "",
    password: "",
    password_confirmation: "",
    rol_id: 1,
    pin: "",
    pin_confirmation: "",
    tipo_documento: "",
    num_documento: "",
    fecha_nacimiento: "",
    pais: "",
    parentesco: "",
    preferencia_contacto: "",
    idiomas_preferidos: "",
    acepta_terminos: true,
    acepta_politica_privacidad: true,
    autoriza_datos_salud: true,
    permisos_comunicacion: "Recordatorios",
    paciente_nombre: "",
    paciente_apellido_paterno: "",
    paciente_apellido_materno: "",
    paciente_fecha_nacimiento: "",
    paciente_tipo_documento: "",
    paciente_num_documento: "",
    paciente_pais: "",
    paciente_consentimiento_adolescente: true,
  };

  const [form, setForm] = useState(initialForm);
  const [mensaje, setMensaje] = useState("");
  const [loading, setLoading] = useState(false);

  //errores por campo (422 Laravel)
  const [formErrors, setFormErrors] = useState({});

  //toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [showPinConfirm, setShowPinConfirm] = useState(false);

  // 🔎 traductor de errores comunes de Laravel
  const translateError = (msg) => {
    const map = {
      "The name has already been taken.": "⚠️ El nombre de usuario ya está en uso.",
      "The email has already been taken.": "⚠️ El correo electrónico ya está registrado.",
      "The password confirmation does not match.": "⚠️ La confirmación de contraseña no coincide.",
      "The given data was invalid.": "⚠️ Datos inválidos, revisa el formulario.",
    };
    return map[msg] || msg;
  };

  // componente auxiliar para mostrar error de un campo
  const ErrorMsg = ({ field }) =>
    formErrors?.[field]?.length ? (
      <p className="text-red-600 text-sm mt-1">{translateError(formErrors[field][0])}</p>
    ) : null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    // idiomas -> concatenar en string separados por coma
    if (name === "idiomas_preferidos") {
      let idiomas = form.idiomas_preferidos
        ? form.idiomas_preferidos.split(",")
        : [];
      if (checked) {
        if (!idiomas.includes(value)) idiomas.push(value);
      } else {
        idiomas = idiomas.filter((i) => i !== value);
      }
      setForm((prev) => ({
        ...prev,
        idiomas_preferidos: idiomas.join(","),
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    }
  };

  const llenarDatosPrueba = () => {
    setForm({
      ...initialForm,
      name: "apoderado_test",
      nombre: "María",
      ape_paterno: "García",
      ape_materno: "López",
      telefono: "+51987654321",
      email: "apoderado@example.com",
      password: "Password123!",
      password_confirmation: "Password123!",
      pin: "1234",
      pin_confirmation: "1234",
      tipo_documento: "DNI",
      num_documento: "87654321",
      fecha_nacimiento: "1980-05-12",
      pais: "Perú",
      parentesco: "Madre",
      preferencia_contacto: "WhatsApp",
      idiomas_preferidos: "Español,Inglés",
      permisos_comunicacion: "Recordatorios,Material educativo",
      paciente_nombre: "Lucía",
      paciente_apellido_paterno: "García",
      paciente_apellido_materno: "López",
      paciente_fecha_nacimiento: "2010-09-20",
      paciente_tipo_documento: "DNI",
      paciente_num_documento: "12345678",
      paciente_pais: "Perú",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensaje("");
    setFormErrors({}); // limpiar errores previos

    // validación contraseña robusta
    const strongPwd =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
    if (!strongPwd.test(form.password)) {
      setMensaje(
        "❌ La contraseña debe tener mínimo 8 caracteres, incluir mayúscula, minúscula, número y símbolo."
      );
      return;
    }
    if (form.password !== form.password_confirmation) {
      setMensaje("❌ Las contraseñas no coinciden.");
      return;
    }

    // validación PIN
    const pin4 = /^\d{4}$/;
    if (!pin4.test(form.pin)) {
      setMensaje("❌ El PIN debe ser de 4 dígitos numéricos.");
      return;
    }
    if (form.pin !== form.pin_confirmation) {
      setMensaje("❌ El PIN y su confirmación no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const response = await register(form);
      if (response.token) {
        setMensaje("✅ Registro exitoso");
        navigate("/dashboard");
      } else {
        setMensaje("❌ No se recibió el token, verifique el backend");
      }
    } catch (error) {
      // manejo de errores bonito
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
          <span className="material-icons text-brand-peach">
            family_restroom
          </span>
          Registro Apoderado
        </h2>

        {/* Botón llenar datos de prueba */}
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
                Usuario *
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Usuario"
                  className={inputClass}
                  required
                />
                <ErrorMsg field="name" />
              </label>
              <label>
                Nombre *
                <input
                  name="nombre"
                  value={form.nombre}
                  onChange={handleChange}
                  placeholder="Nombre"
                  className={inputClass}
                  required
                />
                <ErrorMsg field="nombre" />
              </label>
              <label>
                Apellido paterno
                <input
                  name="ape_paterno"
                  value={form.ape_paterno}
                  onChange={handleChange}
                  className={inputClass}
                />
                <ErrorMsg field="ape_paterno" />
              </label>
              <label>
                Apellido materno
                <input
                  name="ape_materno"
                  value={form.ape_materno}
                  onChange={handleChange}
                  className={inputClass}
                />
                <ErrorMsg field="ape_materno" />
              </label>
              <label>
                Teléfono
                <input
                  type="tel"
                  name="telefono"
                  value={form.telefono}
                  onChange={handleChange}
                  className={inputClass}
                />
                <ErrorMsg field="telefono" />
              </label>
              <label>
                Correo *
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="email" />
              </label>

              {/* Contraseña */}
              <div className="relative">
                <label className="block mb-1 font-medium" htmlFor="password">
                  Contraseña *
                </label>
                <input
                  id="password"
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
                  className="absolute right-3 top-9 text-gray-500 hover:text-gray-700"
                  tabIndex={-1}
                >
                  <span className="material-icons">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
                <ErrorMsg field="password" />
              </div>

              {/* Confirmar contraseña */}
              <div className="relative">
                <label
                  className="block mb-1 font-medium"
                  htmlFor="password_confirmation"
                >
                  Confirmar contraseña *
                </label>
                <input
                  id="password_confirmation"
                  type={showPasswordConfirm ? "text" : "password"}
                  name="password_confirmation"
                  value={form.password_confirmation}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowPasswordConfirm(!showPasswordConfirm)
                  }
                  className="absolute right-3 top-9 text-gray-500 hover:text-gray-700"
                  tabIndex={-1}
                >
                  <span className="material-icons">
                    {showPasswordConfirm ? "visibility_off" : "visibility"}
                  </span>
                </button>
                <ErrorMsg field="password_confirmation" />
              </div>

              {/* Medidor de fortaleza */}
              {form.password && (
                <div className="col-span-2">
                  <p
                    className={`text-sm ${
                      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/.test(
                        form.password
                      )
                        ? "text-green-600"
                        : /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(
                            form.password
                          )
                        ? "text-yellow-600"
                        : "text-red-600"
                    }`}
                  >
                    {form.password.length < 8
                      ? "Fortaleza: Débil"
                      : /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/.test(
                          form.password
                        )
                      ? "Fortaleza: Fuerte"
                      : "Fortaleza: Media"}
                  </p>
                </div>
              )}
            </div>
          </fieldset>

          {/* DATOS APODERADO */}
          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="text-lg font-semibold text-brand-black flex items-center gap-2">
              <span className="material-icons text-brand-aqua">badge</span>
              Datos de Apoderado
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              {/* PIN */}
              <div className="relative">
                <label className="block mb-1 font-medium" htmlFor="pin">
                  PIN (4 dígitos) *
                </label>
                <input
                  id="pin"
                  type={showPin ? "text" : "password"}
                  name="pin"
                  value={form.pin}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  maxLength={4}
                  pattern="^\d{4}$"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3 top-9 text-gray-500 hover:text-gray-700"
                  tabIndex={-1}
                >
                  <span className="material-icons">
                    {showPin ? "visibility_off" : "visibility"}
                  </span>
                </button>
                <ErrorMsg field="pin" />
              </div>

              {/* Confirmar PIN */}
              <div className="relative">
                <label
                  className="block mb-1 font-medium"
                  htmlFor="pin_confirmation"
                >
                  Confirmar PIN *
                </label>
                <input
                  id="pin_confirmation"
                  type={showPinConfirm ? "text" : "password"}
                  name="pin_confirmation"
                  value={form.pin_confirmation}
                  onChange={handleChange}
                  className={inputClass}
                  required
                  maxLength={4}
                  pattern="^\d{4}$"
                />
                <button
                  type="button"
                  onClick={() => setShowPinConfirm(!showPinConfirm)}
                  className="absolute right-3 top-9 text-gray-500 hover:text-gray-700"
                  tabIndex={-1}
                >
                  <span className="material-icons">
                    {showPinConfirm ? "visibility_off" : "visibility"}
                  </span>
                </button>
                <ErrorMsg field="pin_confirmation" />
              </div>

              <label>
                Tipo documento *
                <select
                  name="tipo_documento"
                  value={form.tipo_documento}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Tipo documento *</option>
                  <option value="DNI">DNI</option>
                  <option value="CE">CE</option>
                  <option value="Pasaporte">Pasaporte</option>
                </select>
                <ErrorMsg field="tipo_documento" />
              </label>
              <label>
                Número documento *
                <input
                  name="num_documento"
                  value={form.num_documento}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="num_documento" />
              </label>
              <label>
                Fecha de nacimiento *
                <input
                  type="date"
                  name="fecha_nacimiento"
                  value={form.fecha_nacimiento}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="fecha_nacimiento" />
              </label>
              <label>
                País *
                <select
                  name="pais"
                  value={form.pais}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">País *</option>
                  <option value="Perú">Perú</option>
                  <option value="Otro">Otro</option>
                </select>
                <ErrorMsg field="pais" />
              </label>
              <label>
                Parentesco *
                <select
                  name="parentesco"
                  value={form.parentesco}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Parentesco *</option>
                  <option value="Madre">Madre</option>
                  <option value="Padre">Padre</option>
                  <option value="Tutor legal">Tutor legal</option>
                  <option value="Otro">Otro</option>
                </select>
                <ErrorMsg field="parentesco" />
              </label>
              <label>
                Preferencia de contacto *
                <select
                  name="preferencia_contacto"
                  value={form.preferencia_contacto}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Preferencia de contacto *</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Llamada">Llamada</option>
                  <option value="Email">Email</option>
                </select>
                <ErrorMsg field="preferencia_contacto" />
              </label>

              {/* Idiomas checkboxes pero sigue guardando como string */}
              <div className="col-span-2">
                <p className="font-medium mb-2">Idiomas preferidos *</p>
                {["Español", "Inglés", "Quechua", "Portugués", "Otros"].map(
                  (lang) => (
                    <label key={lang} className="mr-4 inline-flex items-center">
                      <input
                        type="checkbox"
                        name="idiomas_preferidos"
                        value={lang}
                        checked={form.idiomas_preferidos.split(",").includes(lang)}
                        onChange={handleChange}
                        className="mr-1"
                      />
                      {lang}
                    </label>
                  )
                )}
                <ErrorMsg field="idiomas_preferidos" />
              </div>
            </div>
          </fieldset>

          {/* CONSENTIMIENTOS */}
          <fieldset className="border border-gray-200 rounded-lg p-4 space-y-2">
            <legend className="text-lg font-semibold text-brand-black flex items-center gap-2">
              <span className="material-icons text-brand-aqua">
                check_circle
              </span>
              Consentimientos
            </legend>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="acepta_terminos"
                checked={form.acepta_terminos}
                onChange={handleChange}
                required
              />
              Acepto Términos y Condiciones *
            </label>
            <ErrorMsg field="acepta_terminos" />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="acepta_politica_privacidad"
                checked={form.acepta_politica_privacidad}
                onChange={handleChange}
                required
              />
              Acepto Política de Privacidad *
            </label>
            <ErrorMsg field="acepta_politica_privacidad" />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                name="autoriza_datos_salud"
                checked={form.autoriza_datos_salud}
                onChange={handleChange}
                required
              />
              Autorizo el manejo de Datos de Salud *
            </label>
            <ErrorMsg field="autoriza_datos_salud" />
          </fieldset>

          {/* DATOS PACIENTE */}
          <fieldset className="border border-gray-200 rounded-lg p-4">
            <legend className="text-lg font-semibold text-brand-black flex items-center gap-2">
              <span className="material-icons text-brand-aqua">
                child_care
              </span>
              Datos de Paciente
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <label>
                Nombre paciente *
                <input
                  name="paciente_nombre"
                  value={form.paciente_nombre}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="paciente_nombre" />
              </label>
              <label>
                Apellido paterno *
                <input
                  name="paciente_apellido_paterno"
                  value={form.paciente_apellido_paterno}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="paciente_apellido_paterno" />
              </label>
              <label>
                Apellido materno *
                <input
                  name="paciente_apellido_materno"
                  value={form.paciente_apellido_materno}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="paciente_apellido_materno" />
              </label>
              <label>
                Fecha de nacimiento *
                <input
                  type="date"
                  name="paciente_fecha_nacimiento"
                  value={form.paciente_fecha_nacimiento}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="paciente_fecha_nacimiento" />
              </label>
              <label>
                Tipo documento paciente *
                <select
                  name="paciente_tipo_documento"
                  value={form.paciente_tipo_documento}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Seleccione...</option>
                  <option value="DNI">DNI</option>
                  <option value="CE">CE</option>
                  <option value="Pasaporte">Pasaporte</option>
                </select>
                <ErrorMsg field="paciente_tipo_documento" />
              </label>
              <label>
                Número documento paciente *
                <input
                  name="paciente_num_documento"
                  value={form.paciente_num_documento}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
                <ErrorMsg field="paciente_num_documento" />
              </label>
              <label>
                País paciente *
                <select
                  name="paciente_pais"
                  value={form.paciente_pais}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Seleccione...</option>
                  <option value="Perú">Perú</option>
                  <option value="Otro">Otro</option>
                </select>
                <ErrorMsg field="paciente_pais" />
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="paciente_consentimiento_adolescente"
                  checked={form.paciente_consentimiento_adolescente}
                  onChange={handleChange}
                />
                Consentimiento adolescente *
              </label>
              <ErrorMsg field="paciente_consentimiento_adolescente" />
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-aqua text-brand-black font-bold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition transform hover:scale-105"
          >
            {loading ? "Registrando..." : "Registrar Apoderado"}
          </button>
        </form>

        {mensaje && (
          <p className="text-center mt-4 font-medium text-brand-black">
            {mensaje}
          </p>
        )}
      </div>
    </div>
  );
}
