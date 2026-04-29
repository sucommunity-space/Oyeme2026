import { useEffect, useState } from "react";
import {
  getBeneficiariosTratamiento,
  getTratamientos,
  saveTratamiento,
} from "../../services/atencion/tratamientoService";

// Componente Modal para confirmaciones
const Modal = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirmar", cancelText = "Cancelar" }) => {
  if (!isOpen) return null;

  return (
<div className="fixed inset-0 bg-[#9DDDD580] flex items-center justify-center z-50 p-4">


      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-4 sm:p-6 transform transition-all duration-300 scale-100 opacity-100 border-4 border-indigo-500 max-h-screen overflow-y-auto">
        <div className="flex justify-center mb-4">
          <div className="bg-indigo-100 p-3 rounded-full">
            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-center text-gray-800 mb-2">{title}</h3>
        <p className="text-gray-600 text-center mb-6 text-sm sm:text-base px-2">{message}</p>
        <div className="flex flex-col sm:flex-row justify-center space-y-3 sm:space-y-0 sm:space-x-4">
          {cancelText && (
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border-2 border-purple-500 text-purple-600 font-medium hover:bg-purple-50 transition-colors duration-200 order-2 sm:order-1"
            >
              {cancelText}
            </button>
          )}
          <button
            onClick={onConfirm}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors duration-200 shadow-md order-1 sm:order-2"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default function RegistroTratamiento() {
  const [beneficiarios, setBeneficiarios] = useState({
    apoderados: [],
    pacientes: [],
  });
  const [tratamientos, setTratamientos] = useState([]);
  const [form, setForm] = useState({
    paciente_id: "",
    apoderado_id: "",
    fecha_inicio: "",
    diagnostico: "",
    objetivos: "",
    frecuencia: "1 vez/semana",
    semanas: 8,
    prioridad: "media",
  });
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState({ isOpen: false, type: "", data: null });

  useEffect(() => {
    Promise.all([getBeneficiariosTratamiento(), getTratamientos()])
      .then(([b, t]) => {
        setBeneficiarios(b);
        setTratamientos(t);
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg("Error al cargar datos.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "paciente_id") {
      setForm((f) => ({ ...f, paciente_id: value, apoderado_id: "" }));
    } else if (name === "apoderado_id") {
      setForm((f) => ({ ...f, apoderado_id: value, paciente_id: "" }));
    } else {
      setForm((f) => ({ ...f, [name]: value }));
    }
  };

  const handleSave = () => {
    setModal({
      isOpen: true,
      type: "confirmSave",
      data: null,
      title: "Confirmar registro",
      message: "¿Está seguro que desea registrar este tratamiento?",
    });
  };

  const confirmSave = () => {
    setSaving(true);
    setModal({ isOpen: false, type: "", data: null });
    
    saveTratamiento(form)
      .then((nuevo) => {
        setTratamientos((prev) => [nuevo, ...prev]);
        setForm({
          paciente_id: "",
          apoderado_id: "",
          fecha_inicio: "",
          diagnostico: "",
          objetivos: "",
          frecuencia: "1 vez/semana",
          semanas: 8,
          prioridad: "media",
        });
        setModal({
          isOpen: true,
          type: "success",
          data: null,
          title: "¡Éxito!",
          message: "Tratamiento registrado correctamente",
        });
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg(err.response?.data?.message || "Error al guardar");
        setModal({
          isOpen: true,
          type: "error",
          data: null,
          title: "Error",
          message: err.response?.data?.message || "Error al guardar el tratamiento",
        });
      })
      .finally(() => setSaving(false));
  };

  const closeModal = () => {
    setModal({ isOpen: false, type: "", data: null });
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-indigo-50 px-4">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-t-4 border-b-4 border-indigo-600 mx-auto"></div>
        <p className="mt-4 text-gray-700 font-medium text-sm sm:text-base">Cargando datos...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-indigo-50 p-2 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto bg-white rounded-xl sm:rounded-2xl shadow-lg overflow-hidden">
        {/* Header con gradiente - Responsive */}
        <div
          className="p-4 sm:p-6 text-white relative overflow-hidden"
          style={{ background: "linear-gradient(to right, #9DDDD5, #4ABEA6)" }}
        >
          <div className="absolute -top-6 -right-6 sm:-top-10 sm:-right-10 w-20 h-20 sm:w-28 sm:h-28 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.1)" }}></div>
          <div className="absolute -bottom-6 -left-6 sm:-bottom-10 sm:-left-10 w-16 h-16 sm:w-24 sm:h-24 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.1)" }}></div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold relative z-10">Registrar Tratamiento</h2>
          <p className="mt-2 relative z-10 text-sm sm:text-base" style={{ color: "rgba(255,255,255,0.9)" }}>
            Complete el formulario para registrar un nuevo tratamiento
          </p>
        </div>

        <div className="p-3 sm:p-6 space-y-6 sm:space-y-8">
          {/* Error Message - Responsive */}
          {errorMsg && (
            <div className="bg-red-50 border-l-4 border-red-500 p-3 sm:p-4 rounded-lg flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 text-red-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-xs sm:text-sm text-red-700">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Formulario - Responsive */}
          <div className="bg-white p-3 sm:p-6 rounded-xl border border-indigo-100 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center mb-4 sm:mb-6">
              <div className="bg-indigo-100 p-2 rounded-lg mb-2 sm:mb-0 sm:mr-3 self-start">
                <svg
                  className="w-5 h-5 sm:w-6 sm:h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  style={{ color: "#4ABEA6" }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Información del tratamiento</h3>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {/* Apoderado */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Apoderado</label>
                <select
                  name="apoderado_id"
                  value={form.apoderado_id}
                  onChange={handleChange}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base"
                >
                  <option value="">-- Seleccionar --</option>
                  {beneficiarios.apoderados.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.usuario?.nombre} {a.usuario?.ape_paterno} {a.usuario?.ape_materno}
                    </option>
                  ))}
                </select>
              </div>

              {/* Paciente */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Paciente</label>
                <select
                  name="paciente_id"
                  value={form.paciente_id}
                  onChange={handleChange}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base"
                >
                  <option value="">-- Seleccionar --</option>
                  {beneficiarios.pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} {p.apellido_paterno} {p.apellido_materno}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fecha inicio */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Fecha inicio</label>
                <input
                  type="date"
                  name="fecha_inicio"
                  value={form.fecha_inicio}
                  onChange={handleChange}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base"
                />
              </div>

              {/* Diagnóstico */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Diagnóstico</label>
                <input
                  type="text"
                  name="diagnostico"
                  value={form.diagnostico}
                  onChange={handleChange}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base"
                />
              </div>

              {/* Frecuencia */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Frecuencia</label>
                <select
                  name="frecuencia"
                  value={form.frecuencia}
                  onChange={handleChange}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base"
                >
                  <option>1 vez/semana</option>
                  <option>2 veces/semana</option>
                  <option>Quincenal</option>
                  <option>Mensual</option>
                </select>
              </div>

              {/* Semanas */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Semanas</label>
                <input
                  type="number"
                  name="semanas"
                  value={form.semanas}
                  onChange={handleChange}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base"
                />
              </div>

              {/* Prioridad */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Prioridad</label>
                <select
                  name="prioridad"
                  value={form.prioridad}
                  onChange={handleChange}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base"
                >
                  <option value="alta">Alta</option>
                  <option value="media">Media</option>
                  <option value="baja">Baja</option>
                </select>
              </div>

              {/* Objetivos */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Objetivos</label>
                <textarea
                  name="objetivos"
                  value={form.objetivos}
                  onChange={handleChange}
                  rows={3}
                  className="w-full border border-gray-300 bg-white text-gray-700 rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 text-sm sm:text-base resize-none"
                  placeholder="Describa los objetivos del tratamiento"
                />
              </div>
            </div>

            {/* Botón Guardar - Responsive */}
            <div className="mt-6 sm:mt-8 flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  background: "linear-gradient(90deg, #9DDDD5 0%, #4ABEA6 100%)"
                }}
                className="w-full sm:w-auto text-white px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed font-semibold active:scale-95 text-sm sm:text-base"
              >
                {saving ? (
                  <>
                    <svg
                      className="animate-spin h-4 w-4 sm:h-5 sm:w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 
                          0 0 5.373 0 12h4zm2 5.291A7.962 
                          7.962 0 014 12H0c0 3.042 1.135 
                          5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <span className="hidden sm:inline">Guardando...</span>
                    <span className="sm:hidden">Guardando...</span>
                  </>
                ) : (
                  <>
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      ></path>
                    </svg>
                    <span className="hidden sm:inline">Guardar tratamiento</span>
                    <span className="sm:hidden">Guardar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Listado de tratamientos - Responsive */}
          <div className="bg-white p-3 sm:p-6 rounded-xl border border-indigo-100 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center mb-4 sm:mb-6">
              <div className="bg-purple-100 p-2 rounded-lg mb-2 sm:mb-0 sm:mr-3 self-start">
                <svg
                  className="w-5 h-5 sm:w-6 sm:h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  style={{ color: "#4ABEA6" }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-800">Mis tratamientos</h3>
            </div>
            
            {tratamientos.length === 0 ? (
              <div className="text-center py-8 sm:py-10 text-gray-500 bg-indigo-50 rounded-xl">
                <svg className="mx-auto h-10 w-10 sm:h-14 sm:w-14 text-indigo-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="mt-4 text-base sm:text-lg font-medium">No hay tratamientos registrados</p>
                <p className="text-xs sm:text-sm mt-1">Comience registrando un nuevo tratamiento</p>
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-5">
                {tratamientos.map((t) => (
                  <div key={t.id} className="border border-indigo-100 rounded-xl p-4 sm:p-5 bg-white shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start space-y-3 sm:space-y-0">
                      <div className="flex-1">
                        <span className={`inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium ${ 
                          t.prioridad === 'alta' ? 'bg-red-100 text-red-700' : 
                          t.prioridad === 'media' ? 'bg-yellow-100 text-yellow-700' : 
                          'bg-green-100 text-green-700'
                        }`}>
                          {t.prioridad}
                        </span>
                        <h4 className="text-base sm:text-lg font-semibold text-gray-800 mt-2 break-words">{t.diagnostico}</h4>
                        <p className="text-xs sm:text-sm text-gray-600 mt-1">Inicio: {new Date(t.fecha_inicio).toLocaleDateString()}</p>
                      </div>
                      <span className="bg-indigo-100 text-indigo-700 text-xs font-medium px-2 sm:px-2.5 py-1 rounded-full self-start">
                        {t.frecuencia}
                      </span>
                    </div>
                    
                    <div className="mt-3 text-xs sm:text-sm text-gray-700 space-y-1 sm:space-y-2">
                      <p>
                        <span className="font-medium text-gray-800">Paciente:</span> {t.paciente?.nombre || t.apoderado?.nombre || "-"}
                      </p>
                      {t.objetivos && (
                        <p className="break-words">
                          <span className="font-medium text-gray-800">Objetivos:</span> {t.objetivos}
                        </p>
                      )}
                    </div>
                    
                    <div className="mt-3 flex items-center">
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                        {t.semanas} semanas
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de confirmación */}
      <Modal
        isOpen={modal.isOpen}
        onClose={closeModal}
        onConfirm={
          modal.type === "confirmSave" ? confirmSave : closeModal
        }
        title={modal.type === "confirmSave" ? "Confirmar registro" : 
               modal.type === "success" ? "¡Éxito!" : "Error"}
        message={modal.message}
        confirmText={modal.type === "success" || modal.type === "error" ? "Aceptar" : "Confirmar"}
        cancelText={modal.type === "success" || modal.type === "error" ? null : "Cancelar"}
      />
    </div>
  );
}