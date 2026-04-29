import React, { useState, useEffect, useMemo } from "react";
import { buscarPacientePorDni, obtenerDisponibilidadCitaAsistida, crearCitaAsistida } from "@/services/citas/citaAsistidaService"; // Importamos servicios

export default function CitaAsistida() {
  const [numDocumento, setNumDocumento] = useState("");
  const [staff, setStaff] = useState([]);
  const [message, setMessage] = useState("");
  const [actorTipo, setActorTipo] = useState("");
  const [titularNombre, setTitularNombre] = useState(""); // Estado para nombre completo
  const [pacienteId, setPacienteId] = useState("");
  const [apoderadoId, setApoderadoId] = useState("");
  const [profesionalId, setProfesionalId] = useState("");
  const [fecha, setFecha] = useState("");
  const [slotMinutos, setSlotMinutos] = useState(30); // Duración seleccionada
  const [disponibilidad, setDisponibilidad] = useState([]);
  const [slotSel, setSlotSel] = useState(null);
  const [correoContacto, setCorreoContacto] = useState("");
  const [invitadosExtra, setInvitadosExtra] = useState([]);
  const [motivo, setMotivo] = useState("");  // Agregar el estado para el motivo

  // Nuevo estado para mostrar el modal de cita creada
  const [citaCreada, setCitaCreada] = useState(false);

  // Estado para disponibilidad de citas
  const [disp, setDisp] = useState({ slots: [], busy: [], calendarId: "primary" });

  // Función para buscar paciente por DNI
  const handleSearch = async () => {
    try {
      const response = await buscarPacientePorDni(numDocumento);
      if (response.message) {
        setMessage(response.message);
        return;
      }

      setActorTipo(response.actor_tipo);
      setTitularNombre(response.titular_nombre);  // Set the full name
      setPacienteId(response.paciente_id);
      setApoderadoId(response.apoderado_id);
      setStaff(response.staff);
      setProfesionalId(response.staff[0]?.id || "");  // Selecciona el primer profesional si hay staff
    } catch (error) {
      setMessage("Error al buscar el DNI. Verifique el número o intente nuevamente.");
      setStaff([]); // Limpiar staff en caso de error
    }
  };

  // Función para obtener la disponibilidad de citas
  const fetchDisponibilidad = async () => {
    try {
      if (!profesionalId) return;
      const response = await obtenerDisponibilidadCitaAsistida({
        num_documento: numDocumento,
        profesional_id: profesionalId,
        tz: "America/Lima",
        dias: 14,
        slot: slotMinutos,
      });
      setDisponibilidad(response.slots);

      // Actualiza el estado 'disp' para slots disponibles
      setDisp({ slots: response.slots, busy: [], calendarId: "primary" });
    } catch (error) {
      setMessage("Error al obtener los horarios disponibles.");
    }
  };

  // Función para crear la cita asistida
  const handleSubmit = async () => {
    try {
      // Asegúrate de que la fecha y la hora estén en el formato correcto
      const formattedFecha = new Date(fecha).toISOString().split('T')[0];  // 'yyyy-MM-dd'
      const formattedHora = slotSel ? new Date(slotSel.start).toLocaleTimeString('en-GB').slice(0, 8) : "";  // 'HH:mm:ss'

      // Preparar el payload
      const payload = {
        num_documento: numDocumento,
        profesional_id: profesionalId,
        fecha: formattedFecha,  // Solo la parte de la fecha
        hora: formattedHora,    // Solo la parte de la hora sin zona horaria
        slot_minutos: slotMinutos,
        correo_contacto: correoContacto,
        invitados_extra: invitadosExtra,
        motivo,  // Agregar el motivo al payload
        tz: "America/Lima",  // Zona horaria
      };

      // Verificación para agregar solo el paciente_id si el actor es paciente
      if (actorTipo === "paciente") {
        payload.paciente_id = pacienteId;  // Solo incluir el paciente_id si es paciente
        delete payload.apoderado_id;  // Eliminar apoderado_id en caso de ser paciente
      } else if (actorTipo === "apoderado") {
        payload.apoderado_id = apoderadoId;  // Incluir apoderado_id si es apoderado
        delete payload.paciente_id;  // Eliminar paciente_id si es apoderado
      }

      // Agregar un log para verificar el payload
      console.log("Payload enviado:", payload);

      // Enviar la solicitud para crear la cita
      const response = await crearCitaAsistida(payload);
      setMessage("Cita creada con éxito");

      // Mostrar el modal de cita creada
      setCitaCreada(true);

      // Opcionalmente, manejar la respuesta, por ejemplo, mostrar detalles de la cita creada
      console.log(response);
    } catch (error) {
      setMessage("Error al crear la cita. Intente nuevamente.");
      console.error(error.response?.data);  // Log para el error completo
    }
  };

  // Uso de useEffect para obtener disponibilidad cuando se selecciona un profesional
  useEffect(() => {
    if (profesionalId) {
      fetchDisponibilidad();
    }
  }, [profesionalId, slotMinutos]);

  // Limpiar staff y disponibilidad cuando el DNI se modifica
  useEffect(() => {
    if (numDocumento === "") {
      setStaff([]);
      setDisponibilidad([]);
    }
  }, [numDocumento]);

  // Funciones de helpers
  function formatHM(isoStr) {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return isoStr;
    }
  }

  function ymdFromIso(isoStr) {
    try {
      const d = new Date(isoStr);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    } catch {
      return "";
    }
  }

  // Filtrar slots por la fecha seleccionada
  const slotsDelDia = useMemo(() => {
    if (!disp?.slots?.length || !fecha) return [];
    return disp.slots.filter((s) => ymdFromIso(s.start) === fecha);
  }, [disp, fecha]);

  // Función para cerrar el modal de cita creada
  const handleCloseModal = () => {
    setCitaCreada(false);

    // Limpiar campos de formulario después de cerrar el modal
    setNumDocumento("");  // Limpiar el DNI
    setTitularNombre("");  // Limpiar el nombre del titular
    setStaff([]);  // Limpiar el staff
    setFecha("");  // Limpiar la fecha
    setSlotSel(null);  // Limpiar la selección de hora
    setCorreoContacto("");  // Limpiar el correo de contacto
    setInvitadosExtra([]);  // Limpiar los invitados extra
    setMotivo("");  // Limpiar el motivo
    setMessage("");  // Limpiar el mensaje de error o éxito
  };

  // ------- UI ------- 
  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-7xl mx-auto w-full">
      <h1 className="text-3xl font-semibold mb-4">Cita Asistida</h1>
      <p className="mb-6">Página para buscar y agendar citas con el personal de la plataforma.</p>

      {/* Formulario de búsqueda por DNI */}
      <div className="mb-4 flex items-center space-x-2">
        <div className="flex-1">
          <label htmlFor="dni" className="block text-sm font-medium text-gray-700">Número de Documento (DNI):</label>
          <input
            type="text"
            id="dni"
            placeholder="Ingrese DNI"
            value={numDocumento}
            onChange={(e) => setNumDocumento(e.target.value)}
            className="mt-1 block w-1/3 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          />

          <button
            onClick={handleSearch}
            className="mt-4 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700"
          >
            Buscar
          </button>
        </div>
      </div>

      {/* Mostrar el nombre completo del paciente o apoderado */}
      {actorTipo === "paciente" && (
        <p className="text-xl font-semibold mt-4">Paciente: {titularNombre}</p>  // Mostramos el nombre completo del paciente
      )}

      {actorTipo === "apoderado" && (
        <p className="text-xl font-semibold mt-4">Apoderado: {titularNombre}</p>  // Mostramos el nombre completo del apoderado
      )}

      {/* Mostrar mensaje si hay error o resultado */}
      {message && <p className="text-red-500">{message}</p>}

      {/* Mostrar el staff de profesionales disponibles */}
      {staff.length > 0 && (
        <div className="mb-6">
          <h4 className="text-xl font-semibold mb-4">Profesionales Disponibles:</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {staff.map((prof) => (
              <div key={prof.id} className="p-4 border rounded-lg shadow-sm">
                <p className="font-semibold">{prof.nombre} - {prof.rol}</p>
                <p className="text-sm text-gray-500">{prof.google_connected ? 'Conectado a Google' : 'No Conectado a Google'}</p>
                <button
                  onClick={() => setProfesionalId(prof.id)}
                  className={`mt-2 py-1 px-4 rounded-lg ${prof.id === profesionalId ? 'bg-gray-500 text-white' : 'bg-green-500 text-white hover:bg-green-600'}`}
                  disabled={prof.id === profesionalId}
                >
                  {prof.id === profesionalId ? 'Seleccionado' : 'Seleccionar Profesional'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formulario para seleccionar fecha, hora y duración */}
      {profesionalId && (
        <div className="mb-6">
          <h4 className="text-xl font-semibold mb-4">Seleccionar Fecha y Hora</h4>
          <label className="block text-sm font-medium text-gray-700">Fecha:</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            min={new Date().toISOString().split('T')[0]} // Deshabilitar fechas pasadas
          />

          {/* Mostrar slots disponibles como botones */}
          <div className="mt-6">
            <h4 className="text-lg font-semibold mb-4">Horarios Disponibles:</h4>
            {slotsDelDia.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {slotsDelDia.map((slot, index) => (
                  <button
                    key={index}
                    onClick={() => setSlotSel(slot)}
                    className={`w-full py-2 px-4 text-sm border rounded-lg ${slotSel?.start === slot.start ? 'bg-blue-500 text-white' : 'bg-white'}`}
                  >
                    {formatHM(slot.start)} - {formatHM(slot.end)}
                  </button>
                ))}
              </div>
            ) : (
              <p>No hay slots disponibles.</p>
            )}
          </div>

          {/* Correo de contacto y Invitados adicionales en una sola fila */}
          <div className="flex gap-4 mb-6">
            <div className="w-1/2">
              <label className="block text-sm font-medium text-gray-700">Correo de Contacto:</label>
              <input
                type="email"
                value={correoContacto}
                onChange={(e) => setCorreoContacto(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div className="w-1/2">
              <label className="block text-sm font-medium text-gray-700">Invitados adicionales:</label>
              <input
                type="text"
                value={invitadosExtra}
                onChange={(e) => setInvitadosExtra(e.target.value.split(","))}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Separar por coma"
              />
            </div>
          </div>

          {/* Motivo en una fila */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700">Motivo (opcional):</label>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Breve motivo de la consulta..."
            />
          </div>

          <button
            onClick={handleSubmit}
            className="mt-6 bg-blue-600 text-white py-2 px-6 rounded-lg hover:bg-blue-700"
          >
            Agendar Cita
          </button>
        </div>
      )}

      {/* Modal de cita creada */}
      {citaCreada && (
        <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold">¡Cita creada con éxito!</h2>
            <p className="mt-4">La cita ha sido agendada correctamente.</p>
            <button
              onClick={handleCloseModal}
              className="mt-4 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700"
            >
              Aceptar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
