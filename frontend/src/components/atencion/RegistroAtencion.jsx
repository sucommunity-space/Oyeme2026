import { useEffect, useState } from "react";
import {
  getBeneficiariosAtencion,
  getAtenciones,
  saveAtencion,
  uploadArchivosAtencion,
  getArchivosAtencion,
} from "../../services/atencion/atencionService";

// Componente Modal para confirmaciones
const Modal = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirmar", cancelText = "Cancelar" }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-cocoa/80 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-4 sm:p-6 transform transition-all duration-300 scale-100 opacity-100 border-4 border-teal max-h-screen overflow-y-auto">
        <div className="flex justify-center mb-4">
          <div className="bg-aqua/20 p-3 rounded-full">
            <svg className="w-6 h-6 sm:w-8 sm:h-8 text-teal" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-center text-cocoa mb-2">{title}</h3>
        <p className="text-cocoa/80 text-center mb-6 text-sm sm:text-base px-2">{message}</p>
        <div className="flex flex-col sm:flex-row justify-center space-y-3 sm:space-y-0 sm:space-x-4">
          {cancelText && (
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border-2 border-peach text-peach font-medium hover:bg-peach/10 transition-colors duration-200 order-2 sm:order-1"
            >
              {cancelText}
            </button>
          )}
          <button
            onClick={onConfirm}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-teal text-white font-medium hover:bg-teal/90 transition-colors duration-200 shadow-md order-1 sm:order-2"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default function RegistroAtencion() {
  const [beneficiarios, setBeneficiarios] = useState({
    apoderados: [],
    pacientes: [],
  });
  const [atenciones, setAtenciones] = useState([]);
  const [form, setForm] = useState({
    paciente_id: "",
    apoderado_id: "",
    fecha_atencion: "",
    tipo_atencion: "consulta",
    duracion_minutos: 45,
    estado: "pendiente",
    observaciones: "",
  });
  const [archivos, setArchivos] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState({ isOpen: false, type: "", data: null });

  useEffect(() => {
    Promise.all([getBeneficiariosAtencion(), getAtenciones()])
      .then(([b, a]) => {
        setBeneficiarios(b);
        setAtenciones(a);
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
      message: "¿Está seguro que desea registrar esta atención?",
    });
  };

  const confirmSave = () => {
    setSaving(true);
    setModal({ isOpen: false, type: "", data: null });
    
    saveAtencion(form)
      .then((nueva) => {
        setAtenciones((prev) => [nueva, ...prev]);
        setForm({
          paciente_id: "",
          apoderado_id: "",
          fecha_atencion: "",
          tipo_atencion: "consulta",
          duracion_minutos: 45,
          estado: "pendiente",
          observaciones: "",
        });
        setModal({
          isOpen: true,
          type: "success",
          data: null,
          title: "¡Éxito!",
          message: "Atención registrada correctamente",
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
          message: err.response?.data?.message || "Error al guardar la atención",
        });
      })
      .finally(() => setSaving(false));
  };

  const handleFileChange = (atencionId, files) => {
    if (files.length === 0) return;
    
    setModal({
      isOpen: true,
      type: "confirmUpload",
      data: { atencionId, files },
      title: "Confirmar subida",
      message: `¿Está seguro que desea subir ${files.length} archivo(s) para esta atención?`,
    });
  };

  const confirmUpload = () => {
    const { atencionId, files } = modal.data;
    
    uploadArchivosAtencion(atencionId, Array.from(files))
      .then(() => {
        setModal({
          isOpen: true,
          type: "success",
          data: null,
          title: "¡Éxito!",
          message: "Archivos subidos correctamente",
        });
        return getArchivosAtencion(atencionId);
      })
      .then((lista) => {
        setArchivos((prev) => ({ ...prev, [atencionId]: lista }));
      })
      .catch((err) => {
        console.error(err);
        setModal({
          isOpen: true,
          type: "error",
          data: null,
          title: "Error",
          message: "Error al subir archivos",
        });
      });
  };

  const closeModal = () => {
    setModal({ isOpen: false, type: "", data: null });
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-aqua/20 px-4">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-t-4 border-b-4 border-teal mx-auto"></div>
        <p className="mt-4 text-cocoa font-medium text-sm sm:text-base">Cargando datos...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-aqua/10 p-2 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto bg-white rounded-xl sm:rounded-2xl shadow-lg overflow-hidden">
        {/* Header con gradiente - Responsive */}
        <div className="bg-gradient-to-r from-teal to-aqua p-4 sm:p-6 text-white relative overflow-hidden">
          <div className="absolute -top-6 -right-6 sm:-top-10 sm:-right-10 w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-white/10"></div>
          <div className="absolute -bottom-6 -left-6 sm:-bottom-10 sm:-left-10 w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-white/10"></div>
          
          <h2 className="text-2xl sm:text-3xl lg:text-4xl bg-white relative z-10 text-black/90 mt-2 font-bold">Registrar Atención</h2>
          <p className="text-black/90 mt-2 relative z-10 text-sm sm:text-base">Complete el formulario para registrar una nueva atención</p>
        </div>

        <div className="p-3 sm:p-6 space-y-6 sm:space-y-8">
          {/* Error Message - Responsive */}
          {errorMsg && (
            <div className="bg-peach/20 border-l-4 border-orange p-3 sm:p-4 rounded-lg flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 sm:h-6 sm:w-6 text-orange" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-xs sm:text-sm text-cocoa">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Formulario - Responsive */}
          <div className="bg-white p-3 sm:p-6 rounded-xl border border-aqua/30 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center mb-4 sm:mb-6">
              <div className="bg-teal/10 p-2 rounded-lg mb-2 sm:mb-0 sm:mr-3 self-start">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-teal" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-cocoa">Información de la atención</h3>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {/* Apoderado */}
              <div>
                <label className="block text-sm font-medium text-cocoa mb-2">Apoderado</label>
                <select
                  name="apoderado_id"
                  value={form.apoderado_id}
                  onChange={handleChange}
                  className="w-full border border-aqua/50 bg-white text-cocoa rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-teal focus:border-teal transition-colors duration-200 text-sm sm:text-base"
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
                <label className="block text-sm font-medium text-cocoa mb-2">Paciente</label>
                <select
                  name="paciente_id"
                  value={form.paciente_id}
                  onChange={handleChange}
                  className="w-full border border-aqua/50 bg-white text-cocoa rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-teal focus:border-teal transition-colors duration-200 text-sm sm:text-base"
                >
                  <option value="">-- Seleccionar --</option>
                  {beneficiarios.pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} {p.apellido_paterno} {p.apellido_materno}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fecha y hora */}
              <div>
                <label className="block text-sm font-medium text-cocoa mb-2">Fecha y hora</label>
                <input
                  type="datetime-local"
                  name="fecha_atencion"
                  value={form.fecha_atencion}
                  onChange={handleChange}
                  className="w-full border border-aqua/50 bg-white text-cocoa rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-teal focus:border-teal transition-colors duration-200 text-sm sm:text-base"
                />
              </div>

              {/* Tipo de atención */}
              <div>
                <label className="block text-sm font-medium text-cocoa mb-2">Tipo de atención</label>
                <select
                  name="tipo_atencion"
                  value={form.tipo_atencion}
                  onChange={handleChange}
                  className="w-full border border-aqua/50 bg-white text-cocoa rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-teal focus:border-teal transition-colors duration-200 text-sm sm:text-base"
                >
                  <option value="consulta">Consulta</option>
                  <option value="seguimiento">Seguimiento</option>
                  <option value="emergencia">Emergencia</option>
                </select>
              </div>

              {/* Duración */}
              <div>
                <label className="block text-sm font-medium text-cocoa mb-2">Duración (min)</label>
                <input
                  type="number"
                  name="duracion_minutos"
                  value={form.duracion_minutos}
                  onChange={handleChange}
                  className="w-full border border-aqua/50 bg-white text-cocoa rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-teal focus:border-teal transition-colors duration-200 text-sm sm:text-base"
                />
              </div>

              {/* Estado */}
              <div>
                <label className="block text-sm font-medium text-cocoa mb-2">Estado</label>
                <select
                  name="estado"
                  value={form.estado}
                  onChange={handleChange}
                  className="w-full border border-aqua/50 bg-white text-cocoa rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-teal focus:border-teal transition-colors duration-200 text-sm sm:text-base"
                >
                  <option value="pendiente">Pendiente</option>
                  <option value="en_progreso">En progreso</option>
                  <option value="completada">Completada</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>

              {/* Observaciones */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-cocoa mb-2">Observaciones</label>
                <textarea
                  name="observaciones"
                  value={form.observaciones}
                  onChange={handleChange}
                  rows={3}
                  className="w-full border border-aqua/50 bg-white text-cocoa rounded-xl p-3 sm:p-3.5 focus:ring-2 focus:ring-teal focus:border-teal transition-colors duration-200 text-sm sm:text-base resize-none"
                  placeholder="Ingrese observaciones relevantes sobre la atención"
                />
              </div>
            </div>

            {/* Botón Guardar - Responsive */}
            <div className="mt-6 sm:mt-8 flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  background: "linear-gradient(90deg, #4ABEA6 0%, #FEA486 100%)"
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
                    <span className="hidden sm:inline">Guardar atención</span>
                    <span className="sm:hidden">Guardar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Listado de atenciones - Responsive */}
          <div className="bg-white p-3 sm:p-6 rounded-xl border border-aqua/30 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center mb-4 sm:mb-6">
              <div className="bg-aqua/10 p-2 rounded-lg mb-2 sm:mb-0 sm:mr-3 self-start">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-aqua" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-semibold text-cocoa">Mis atenciones</h3>
            </div>
            
            {atenciones.length === 0 ? (
              <div className="text-center py-8 sm:py-10 text-cocoa/70 bg-aqua/5 rounded-xl">
                <svg className="mx-auto h-10 w-10 sm:h-14 sm:w-14 text-aqua/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="mt-4 text-base sm:text-lg font-medium">No hay atenciones registradas</p>
                <p className="text-xs sm:text-sm mt-1">Comience registrando una nueva atención</p>
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-5">
                {atenciones.map((a) => (
                  <div key={a.id} className="border border-aqua/30 rounded-xl p-4 sm:p-5 bg-white shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start space-y-3 sm:space-y-0">
                      <div className="flex-1">
                        <span className={`inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium ${ 
                          a.estado === 'completada' ? 'bg-teal/20 text-teal' : 
                          a.estado === 'en_progreso' ? 'bg-aqua/20 text-aqua-dark' : 
                          a.estado === 'cancelada' ? 'bg-orange/20 text-orange' : 
                          'bg-peach/20 text-peach-dark'
                        }`}>
                          {a.estado.replace('_', ' ')}
                        </span>
                        <h4 className="text-base sm:text-lg font-semibold text-cocoa mt-2 capitalize">{a.tipo_atencion}</h4>
                        <p className="text-xs sm:text-sm text-cocoa/70 mt-1">{new Date(a.fecha_atencion).toLocaleString()}</p>
                      </div>
                      <span className="bg-aqua/10 text-teal text-xs font-medium px-2 sm:px-2.5 py-1 rounded-full self-start">
                        {a.duracion_minutos} min
                      </span>
                    </div>
                    
                    <div className="mt-3 text-xs sm:text-sm text-cocoa/80 space-y-1 sm:space-y-2">
                      <p>
                        <span className="font-medium text-cocoa">Paciente:</span> {a.paciente?.nombre || a.apoderado?.nombre || "-"}
                      </p>
                      {a.observaciones && (
                        <p className="break-words">
                          <span className="font-medium text-cocoa">Observaciones:</span> {a.observaciones}
                        </p>
                      )}
                    </div>

                    {/* Subir archivos - Responsive */}
                    <div className="mt-4 pt-4 border-t border-aqua/20">
                      <label className="block text-xs sm:text-sm font-medium text-cocoa mb-2">
                        Subir archivos
                      </label>
                      <div className="flex items-center">
                        <label className="flex items-center px-3 sm:px-4 py-2 bg-white text-teal rounded-lg border border-teal/30 cursor-pointer hover:bg-teal/5 transition-colors duration-200 text-xs sm:text-sm">
                          <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                          </svg>
                          <span className="hidden sm:inline">Seleccionar archivos</span>
                          <span className="sm:hidden">Archivos</span>
                          <input
                            type="file"
                            multiple
                            onChange={(e) => handleFileChange(a.id, e.target.files)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Archivos ya subidos - Responsive */}
                    {(archivos[a.id] || a.archivos || []).length > 0 && (
                      <div className="mt-4 pt-4 border-t border-aqua/20">
                        <p className="text-xs sm:text-sm font-medium text-cocoa mb-2">Archivos adjuntos:</p>
                        <ul className="space-y-2">
                          {(archivos[a.id] || a.archivos || []).map((file) => (
                            <li key={file.id} className="flex items-center justify-between bg-aqua/5 p-2 sm:p-3 rounded-lg">
                              <div className="flex items-center flex-1 min-w-0">
                                <svg className="w-3 h-3 sm:w-4 sm:h-4 text-teal mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                                </svg>
                                <span className="text-xs sm:text-sm text-cocoa truncate">{file.nombre_original}</span>
                              </div>
                              <a
                                href={`/storage/${file.path}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-teal hover:text-teal/80 text-xs sm:text-sm font-medium ml-2 flex-shrink-0"
                              >
                                Ver
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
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
          modal.type === "confirmSave" ? confirmSave : 
          modal.type === "confirmUpload" ? confirmUpload : 
          closeModal
        }
        title={modal.type === "confirmSave" ? "Confirmar registro" : 
               modal.type === "confirmUpload" ? "Confirmar subida" : 
               modal.type === "success" ? "¡Éxito!" : "Error"}
        message={modal.message}
        confirmText={modal.type === "success" || modal.type === "error" ? "Aceptar" : "Confirmar"}
        cancelText={modal.type === "success" || modal.type === "error" ? null : "Cancelar"}
      />

      {/* Estilos para los colores personalizados */}
      <style jsx>{`
        :global(:root) {
          --aqua: #9DDDD5;
          --peach: #FEA486;
          --white: #FFFFFF;
          --cocoa: #423532;
          --teal: #4ABEA6;
          --orange: #D15E37;
        }
        
        .bg-aqua { background-color: #9DDDD5; }
        .bg-aqua\/5 { background-color: rgba(157, 221, 213, 0.05); }
        .bg-aqua\/10 { background-color: rgba(157, 221, 213, 0.1); }
        .bg-aqua\/20 { background-color: rgba(157, 221, 213, 0.2); }
        .text-aqua { color: #9DDDD5; }
        .text-aqua-dark { color: #2a8e7c; }
        
        .bg-peach { background-color: #FEA486; }
        .bg-peach\/10 { background-color: rgba(254, 164, 134, 0.1); }
        .bg-peach\/20 { background-color: rgba(254, 164, 134, 0.2); }
        .text-peach { color: #FEA486; }
        .text-peach-dark { color: #d15e37; }
        
        .bg-white { background-color: #FFFFFF; }
        .text-white { color: #FFFFFF; }
        
        .bg-cocoa { background-color: #423532; }
        .bg-cocoa\/70 { background-color: rgba(66, 53, 50, 0.7); }
        .bg-cocoa\/80 { background-color: rgba(66, 53, 50, 0.8); }
        .text-cocoa { color: #423532; }
        
        .bg-teal { background-color: #4ABEA6; }
        .bg-teal\/10 { background-color: rgba(74, 190, 166, 0.1); }
        .bg-teal\/20 { background-color: rgba(74, 190, 166, 0.2); }
        .text-teal { color: #4ABEA6; }
        
        .bg-orange { background-color: #D15E37; }
        .bg-orange\/20 { background-color: rgba(209, 94, 55, 0.2); }
        .text-orange { color: #D15E37; }
        
        /* Responsive utilities */
        @media (max-width: 640px) {
          .text-responsive { font-size: 0.875rem; }
          .padding-responsive { padding: 0.75rem; }
        }
        
        @media (max-width: 480px) {
          .container-responsive { padding: 0.5rem; }
          .modal-responsive { margin: 1rem; }
        }
      `}</style>
    </div>
  );
}