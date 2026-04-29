export default function WhatWeTreat() {
  const items = [
    {
      icon: "female",
      title: "Especialización en TCA",
      desc: "Facilitadoras enfocadas en la atención de Trastornos de Conducta Alimentaria en mujeres.",
    },
    {
      icon: "support_agent",
      title: "Acompañamiento 24/7",
      desc: "Retroalimentación y apoyo constante mediante facilitadoras y asistencia con IA.",
    },
    {
      icon: "favorite",
      title: "Solución integral",
      desc: "Atención psicológica y nutricional a tu alcance, para un bienestar completo.",
    },
  ];

  return (
    <section
      id="que-atendemos"
      className="bg-brand-peach/20 py-20"
    >
      <div className="container mx-auto text-center space-y-12">
        {/* Título */}
        <div className="space-y-4">
          <h2 className="text-3xl md:text-4xl font-extrabold text-brand-black">
            ¿Qué atendemos?
          </h2>
          <p className="text-lg text-brand-black/80 max-w-2xl mx-auto">
            Nos enfocamos en brindar atención especializada para mujeres que
            enfrentan Trastornos de la Conducta Alimentaria, con un modelo de
            acompañamiento integral.
          </p>
        </div>

        {/* Grid de características */}
        <div className="grid gap-8 md:grid-cols-3">
          {items.map((item, i) => (
            <div
              key={i}
              className="bg-white shadow-soft rounded-2xl p-8 flex flex-col items-center text-center transition-transform hover:scale-105"
            >
              <span className="material-icons text-5xl text-brand-peach mb-4 animate-pulse">
                {item.icon}
              </span>
              <h3 className="text-xl font-semibold text-brand-black mb-2">
                {item.title}
              </h3>
              <p className="text-brand-black/80">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
