export default function HowToBook() {
  const steps = [
    {
      icon: "person_add",
      title: "Accede o crea tu cuenta",
      desc: "Si ya eres usuario, inicia sesión. Si eres nuevo, regístrate.",
    },
    {
      icon: "medical_services",
      title: "Elige un servicio y tipo de consulta",
      desc: "Selecciona la especialidad que necesitas.",
    },
    {
      icon: "event",
      title: "Selecciona fecha y hora",
      desc: "De acuerdo a tu disponibilidad.",
    },
    {
      icon: "check_circle",
      title: "Revisa la confirmación",
      desc: "Te llegará un correo con los detalles de tu reserva.",
    },
  ];

  return (
    <section id="como-agendar" className="bg-brand-aqua/10 py-20">
      <div className="container mx-auto text-center space-y-12">
        {/* Título */}
        <div className="space-y-4">
          <h2 className="text-3xl md:text-4xl font-extrabold text-brand-black">
            ¿Cómo agendar tu cita?
          </h2>
          <p className="text-lg text-brand-black/80">
            En tan solo 4 sencillos pasos.
          </p>
        </div>

        {/* Pasos */}
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl shadow-soft p-6 flex flex-col items-center text-center hover:scale-105 transition-transform"
            >
              <span className="material-icons text-5xl text-brand-peach mb-4">
                {s.icon}
              </span>
              <div className="w-10 h-10 flex items-center justify-center bg-brand-aqua text-brand-black font-bold rounded-full mb-4">
                {i + 1}
              </div>
              <h4 className="text-xl font-semibold text-brand-black mb-2">
                {s.title}
              </h4>
              <p className="text-brand-black/70">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="pt-8">
          <a
            href="/registro"
            className="px-6 py-3 bg-brand-aqua text-brand-black font-semibold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition-all duration-300 transform hover:scale-105"
          >
            Agendar cita ahora
          </a>
        </div>
      </div>
    </section>
  );
}
