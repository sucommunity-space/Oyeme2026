import { useState } from "react";

export default function RecorridoPaciente() {
  const pasos = [
    {
      id: 1,
      icon: "assignment",
      titulo: "Completar un test",
      texto: "Un breve cuestionario inicial para conocerte mejor.",
      color: "#FEA486", // peach
    },
    {
      id: 2,
      icon: "groups",
      titulo: "Selecciona tu staff",
      texto: "Elige a los profesionales que formarán tu equipo de apoyo.",
      color: "#4ABEA6", // teal
    },
    {
      id: 3,
      icon: "event_available",
      titulo: "Agenda una cita",
      texto: "Reserva tu sesión en Google Meet con tu profesional.",
      color: "#D15E37", // orange
    },
    {
      id: 4,
      icon: "mail",
      titulo: "Recibe confirmación",
      texto: "Te llegará un correo con el link y datos de tu cita.",
      color: "#423532", // cocoa
    },
    {
      id: 5,
      icon: "videocam",
      titulo: "Día de tu cita",
      texto: "Conéctate con tu profesional o mentor y recibe la atención.",
      color: "#4ABEA6", // teal
    },
    {
      id: 6,
      icon: "emoji_events",
      titulo: "Cumple tus metas",
      texto: "Con nuestro apoyo, esperamos que alcances tus objetivos.",
      color: "#FEA486", // peach
    },
  ];

  const extras = [
    {
      id: 1,
      icon: "folder_open",
      titulo: "Repositorio de documentos",
      texto: "Accede a tus recomendaciones, tratamientos y archivos.",
      color: "#4ABEA6",
    },
    {
      id: 2,
      icon: "chat",
      titulo: "Chatbot de apoyo",
      texto: "Habla con Óyeme para apoyo y alertas de emergencia.",
      color: "#FEA486",
    },
  ];

  const [hovered, setHovered] = useState(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand.aqua to-brand.white text-brand.black px-6 py-12 flex flex-col items-center font-sans">
      <div className="max-w-6xl w-full space-y-16">
        {/* Encabezado */}
        <div className="text-center space-y-3">
          <p className="text-sm md:text-base text-brand.black opacity-70">
            Conoce tu recorrido en Óyeme
          </p>
          <h1 className="text-4xl md:text-5xl font-bold text-brand.cocoa">
            Pasos a seguir
          </h1>
          <p className="text-lg md:text-xl text-brand.black italic opacity-80">
            Mientras validamos tus datos, te mostramos cómo será tu experiencia dentro de la plataforma.
          </p>
        </div>

        {/* Timeline en 2 filas */}
        <div className="space-y-12">
          {/* Fila 1 */}
          <div className="flex flex-col md:flex-row items-center md:justify-center md:gap-10 relative">
            {pasos.slice(0, 3).map((paso, idx) => (
              <div key={paso.id} className="flex flex-col items-center relative">
                {/* Card */}
                <div
                  onMouseEnter={() => setHovered(paso.id)}
                  onMouseLeave={() => setHovered(null)}
                  className="relative bg-white rounded-2xl shadow-soft p-4 md:p-6 text-center w-56 md:w-60 transition-all duration-500 cursor-pointer"
                >
                  {/* Numeración */}
                  <div
                    className="absolute top-2 left-2 w-8 h-8 flex items-center justify-center rounded-full text-white text-sm font-bold shadow"
                    style={{
                      backgroundColor:
                        hovered === paso.id ? paso.color : "#4ABEA6",
                      transition: "all 0.5s",
                    }}
                  >
                    {paso.id}
                  </div>

                  <div
                    className="flex justify-center mb-2"
                    style={{
                      color: hovered === paso.id ? paso.color : "#4ABEA6",
                      transform: hovered === paso.id ? "scale(1.2)" : "scale(1)",
                      transition: "all 0.5s",
                    }}
                  >
                    <span className="material-icons text-4xl">{paso.icon}</span>
                  </div>
                  <h2
                    className="text-lg md:text-xl font-bold mb-1"
                    style={{
                      color: hovered === paso.id ? paso.color : "#423532",
                    }}
                  >
                    {paso.titulo}
                  </h2>
                  <p className="text-xs md:text-sm text-brand.black opacity-80">
                    {paso.texto}
                  </p>
                </div>

                {/* Flecha */}
                {idx < 2 && (
                  <>
                    <div className="md:hidden w-0.5 h-8 border-l-2 border-dashed border-gray-400"></div>
                    <div className="hidden md:block w-8 h-0.5 border-t-2 border-dashed border-gray-400 absolute top-1/2 right-[-32px]"></div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Fila 2 */}
          <div className="flex flex-col md:flex-row items-center md:justify-center md:gap-10 relative">
            {pasos.slice(3).map((paso, idx) => (
              <div key={paso.id} className="flex flex-col items-center relative">
                {/* Card */}
                <div
                  onMouseEnter={() => setHovered(paso.id)}
                  onMouseLeave={() => setHovered(null)}
                  className="relative bg-white rounded-2xl shadow-soft p-4 md:p-6 text-center w-56 md:w-60 transition-all duration-500 cursor-pointer"
                >
                  {/* Numeración */}
                  <div
                    className="absolute top-2 left-2 w-8 h-8 flex items-center justify-center rounded-full text-white text-sm font-bold shadow"
                    style={{
                      backgroundColor:
                        hovered === paso.id ? paso.color : "#4ABEA6",
                      transition: "all 0.5s",
                    }}
                  >
                    {paso.id}
                  </div>

                  <div
                    className="flex justify-center mb-2"
                    style={{
                      color: hovered === paso.id ? paso.color : "#4ABEA6",
                      transform: hovered === paso.id ? "scale(1.2)" : "scale(1)",
                      transition: "all 0.5s",
                    }}
                  >
                    <span className="material-icons text-4xl">{paso.icon}</span>
                  </div>
                  <h2
                    className="text-lg md:text-xl font-bold mb-1"
                    style={{
                      color: hovered === paso.id ? paso.color : "#423532",
                    }}
                  >
                    {paso.titulo}
                  </h2>
                  <p className="text-xs md:text-sm text-brand.black opacity-80">
                    {paso.texto}
                  </p>
                </div>

                {/* Flecha */}
                {idx < pasos.slice(3).length - 1 && (
                  <>
                    <div className="md:hidden w-0.5 h-8 border-l-2 border-dashed border-gray-400"></div>
                    <div className="hidden md:block w-8 h-0.5 border-t-2 border-dashed border-gray-400 absolute top-1/2 right-[-32px]"></div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Funcionalidades extra */}
        <div className="space-y-6">
          <h2 className="text-2xl md:text-3xl font-bold text-center text-brand.orange">
            Funcionalidades adicionales
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {extras.map((extra) => (
              <div
                key={extra.id}
                onMouseEnter={() => setHovered(extra.id + 100)}
                onMouseLeave={() => setHovered(null)}
                className="bg-white rounded-2xl shadow-soft p-4 text-center transition-all duration-500 cursor-pointer relative"
              >
                <div
                  className="flex justify-center mb-2"
                  style={{
                    color: hovered === extra.id + 100 ? extra.color : "#4ABEA6",
                    transform:
                      hovered === extra.id + 100 ? "scale(1.2)" : "scale(1)",
                    transition: "all 0.5s",
                  }}
                >
                  <span className="material-icons text-3xl">{extra.icon}</span>
                </div>
                <h3
                  className="text-base md:text-lg font-semibold mb-1"
                  style={{
                    color: hovered === extra.id + 100 ? extra.color : "#423532",
                  }}
                >
                  {extra.titulo}
                </h3>
                <p className="text-xs md:text-sm text-brand.black opacity-80">
                  {extra.texto}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Cierre */}
        <footer className="pt-10 text-center text-sm md:text-base text-brand.black opacity-70">
          Óyeme – Bienestar y Crecimiento.
        </footer>
      </div>
    </div>
  );
}
