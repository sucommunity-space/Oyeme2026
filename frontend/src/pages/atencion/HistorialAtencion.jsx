import { useEffect, useState, useMemo } from "react";
import { getAtenciones } from "../../services/atencion/atencionService";
import { getTratamientos } from "../../services/atencion/tratamientoService";

export default function HistorialAtencionPage() {
  const [atenciones, setAtenciones] = useState([]);
  const [tratamientos, setTratamientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    Promise.all([getAtenciones(), getTratamientos()])
      .then(([a, t]) => {
        // Ordenar por fecha (más reciente primero)
        const atencionesData = a?.data ?? a ?? [];
        const tratamientosData = t?.data ?? t ?? [];
        
        const atencionesOrdenadas = atencionesData
          .sort((a, b) => new Date(b.fecha_atencion || 0) - new Date(a.fecha_atencion || 0));
        
        const tratamientosOrdenados = tratamientosData
          .sort((a, b) => new Date(b.fecha_inicio || 0) - new Date(a.fecha_inicio || 0));
        
        setAtenciones(atencionesOrdenadas);
        setTratamientos(tratamientosOrdenados);
        
        // Debug: Verificar estructura de datos
        console.log("Datos de atenciones:", atencionesOrdenadas);
        console.log("Datos de tratamientos:", tratamientosOrdenados);
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg("Error al cargar historial.");
      })
      .finally(() => setLoading(false));
  }, []);

  // Función para buscar en todas las propiedades de an object
  const searchInObject = (obj, searchTerm) => {
    if (!obj || typeof obj !== 'object') return false;
    if (!searchTerm.trim()) return true;
    
    const term = searchTerm.toLowerCase().trim();
    
    // Buscar en todas las propiedades incluyendo las anidadas
    const searchInNested = (obj) => {
      return Object.values(obj).some(value => {
        if (value === null || value === undefined) return false;
        
        if (typeof value === 'string') {
          return value.toLowerCase().includes(term);
        }
        if (typeof value === 'object') {
          return searchInNested(value);
        }
        if (typeof value === 'number') {
          return value.toString().includes(term);
        }
        return false;
      });
    };
    
    return searchInNested(obj);
  };

  // Filtrar atenciones y tratamientos con useMemo para mejor rendimiento
  const atencionesFiltradas = useMemo(() => {
    return search
      ? atenciones.filter(a => searchInObject(a, search))
      : atenciones;
  }, [atenciones, search]);

  const tratamientosFiltrados = useMemo(() => {
    return search
      ? tratamientos.filter(t => searchInObject(t, search))
      : tratamientos;
  }, [tratamientos, search]);

  // Función para formatear el tipo de atención
  const formatTipoAtencion = (tipo) => {
    if (!tipo) return "Sin tipo especificado";
    
    const tipos = {
      'consulta': 'Consulta',
      'seguimiento': 'Seguimiento',
      'emergencia': 'Emergencia'
    };
    
    return tipos[tipo] || tipo.charAt(0).toUpperCase() + tipo.slice(1);
  };

  // Función para formatear la fecha
  const formatFecha = (fecha) => {
    if (!fecha) return "No especificada";
    
    try {
      return new Date(fecha).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (e) {
      return fecha;
    }
  };

  // Función para obtener el nombre del beneficiario (paciente o apoderado)
  const getNombreBeneficiario = (atencion) => {
    if (atencion.paciente_id && atencion.paciente) {
      return atencion.paciente.nombre || "Paciente sin nombre";
    } else if (atencion.apoderado_id && atencion.apoderado) {
      // Acceder al nombre a través de apoderado.usuario.nombre según la estructura de tu API
      return atencion.apoderado.usuario?.nombre || atencion.apoderado.nombre || "Apoderado sin nombre";
    }
    return "Sin beneficiario";
  };

  // Función para obtener el tipo de beneficiario
  const getTipoBeneficiario = (atencion) => {
    if (atencion.paciente_id && atencion.paciente) {
      return "Paciente";
    } else if (atencion.apoderado_id && atencion.apoderado) {
      return "Apoderado";
    }
    return "Beneficiario";
  };

  // Función para obtener el nombre del apoderado en tratamientos
  const getNombreApoderado = (tratamiento) => {
    // Acceder al nombre a través de apoderado.usuario.nombre según la estructura de tu API
    return tratamiento.apoderado?.usuario?.nombre || tratamiento.apoderado?.nombre || "-";
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        <span className="ml-3 text-gray-600">Cargando historial...</span>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-8 max-w-7xl mx-auto">
      <h1 className="text-2xl md:text-3xl font-bold mb-6 text-emerald-700 text-center md:text-left">
        Historial de Atención y Tratamientos
      </h1>

      {errorMsg && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 text-red-700 rounded">
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Buscador */}
      <div className="mb-6 relative">
        <input
          type="text"
          placeholder="🔍 Buscar por cualquier campo (paciente, apoderado, diagnóstico, tipo, etc.)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border rounded-lg p-3 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 pr-10"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-3 text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        )}
      </div>

      {/* Contador de resultados */}
      <div className="flex flex-wrap gap-4">
        <div className="bg-white rounded-lg shadow px-4 py-2">
          <span className="font-semibold text-emerald-700">Atenciones: </span>
          <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-sm">
            {atencionesFiltradas.length}
          </span>
        </div>
        <div className="bg-white rounded-lg shadow px-4 py-2">
          <span className="font-semibold text-emerald-700">Tratamientos: </span>
          <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-sm">
            {tratamientosFiltrados.length}
          </span>
        </div>
      </div>

      {/* Bloque de Atención */}
      <div className="border rounded-lg shadow p-4 md:p-6 bg-white overflow-hidden">
        <h2 className="text-xl md:text-2xl font-semibold mb-4 text-emerald-600">
          Historial de Atenciones
        </h2>
        {atencionesFiltradas.length === 0 ? (
          <p className="text-gray-500 p-4 text-center">
            {search ? "No se encontraron atenciones con ese criterio." : "No hay atenciones registradas."}
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {atencionesFiltradas.map((a) => (
              <div
                key={a.id}
                className="border rounded-xl p-4 bg-white shadow hover:shadow-md transition overflow-hidden break-words"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-lg text-emerald-700 truncate" title={formatTipoAtencion(a.tipo_atencion)}>
                    {formatTipoAtencion(a.tipo_atencion)}
                  </span>
                  <span
                    className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ${
                      a.estado === "en_progreso"
                        ? "bg-yellow-100 text-yellow-700"
                        : a.estado === "cancelada"
                        ? "bg-red-100 text-red-600"
                        : a.estado === "completada"
                        ? "bg-green-100 text-green-600"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {a.estado ? a.estado.replace('_', ' ').charAt(0).toUpperCase() + a.estado.slice(1) : "Sin estado"}
                  </span>
                </div>
                
                <p className="text-sm text-gray-600 truncate" title={getNombreBeneficiario(a)}>
                  <span className="font-medium">{getTipoBeneficiario(a)}:</span> {getNombreBeneficiario(a)}
                </p>
                
                <p className="text-sm">
                  <span className="font-medium">Fecha:</span> {formatFecha(a.fecha_atencion)}
                </p>
                
                <p className="text-sm">
                  <span className="font-medium">Duración:</span> {a.duracion_minutos || 0} minutos
                </p>
                
                <p className="text-sm italic text-gray-700 mt-2 break-words">
                  <span className="font-medium not-italic">Observaciones:</span> {a.observaciones || "Ninguna"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bloque de Tratamiento */}
      <div className="border rounded-lg shadow p-4 md:p-6 bg-white overflow-hidden">
        <h2 className="text-xl md:text-2xl font-semibold mb-4 text-emerald-600">
          Historial de Tratamientos
        </h2>
        {tratamientosFiltrados.length === 0 ? (
          <p className="text-gray-500 p-4 text-center">
            {search ? "No se encontraron tratamientos con ese criterio." : "No hay tratamientos registrados."}
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tratamientosFiltrados.map((t) => (
              <div
                key={t.id}
                className="border rounded-xl p-4 bg-white shadow hover:shadow-md transition overflow-hidden break-words"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-lg text-emerald-700 truncate" title={t.diagnostico}>
                    {t.diagnostico || "Sin diagnóstico"}
                  </span>
                  <span
                    className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ${
                      t.prioridad === "alta"
                        ? "bg-red-100 text-red-600"
                        : t.prioridad === "media"
                        ? "bg-yellow-100 text-yellow-600"
                        : "bg-green-100 text-green-600"
                    }`}
                  >
                    {t.prioridad || "Sin prioridad"}
                  </span>
                </div>
                
                <p className="text-sm text-gray-600 truncate" title={t.paciente?.nombre}>
                  <span className="font-medium">Paciente:</span> {t.paciente?.nombre || "-"}
                </p>
                
                <p className="text-sm text-gray-600 truncate" title={getNombreApoderado(t)}>
                  <span className="font-medium">Apoderado:</span> {getNombreApoderado(t)}
                </p>
                
                <p className="text-sm">
                  <span className="font-medium">Inicio:</span> {formatFecha(t.fecha_inicio)}
                </p>
                
                <p className="text-sm break-words">
                  <span className="font-medium">Objetivos:</span> {t.objetivos || "No especificados"}
                </p>
                
                <p className="text-sm">
                  <span className="font-medium">Frecuencia:</span> {t.frecuencia || "No especificada"}
                </p>
                
                <p className="text-sm">
                  <span className="font-medium">Semanas:</span> {t.semanas || "No especificadas"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}