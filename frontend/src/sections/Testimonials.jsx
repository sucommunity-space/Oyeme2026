export default function Testimonials() {
  const testimonios = [
    {
      name: "Andrea Gómez",
      role: "Paciente",
      text: "Óyeme me ha ayudado a sentirme acompañada en mi proceso con TCA. La atención es cercana y profesional.",
      img: "https://randomuser.me/api/portraits/women/45.jpg",
    },
    {
      name: "Camila Ruiz",
      role: "Paciente",
      text: "Gracias al acompañamiento psicológico y nutricional he logrado grandes avances en mi bienestar.",
      img: "https://randomuser.me/api/portraits/women/46.jpg",
    },
    {
      name: "Fernanda Torres",
      role: "Paciente",
      text: "La disponibilidad 24/7 me hace sentir apoyada en todo momento. Recomiendo Óyeme totalmente.",
      img: "https://randomuser.me/api/portraits/women/47.jpg",
    },
  ];

  return (
    <section id="testimonios" className="bg-brand-peach/10 py-20">
      <div className="container mx-auto text-center space-y-12">
        {/* Título */}
        <div className="space-y-4">
          <h2 className="text-3xl md:text-4xl font-extrabold text-brand-black">
            Lo que dicen nuestras pacientes
          </h2>
          <p className="text-lg text-brand-black/80 max-w-2xl mx-auto">
            Historias reales de mujeres que han confiado en Óyeme.
          </p>
        </div>

        {/* Grid / Carrusel */}
        <div className="flex gap-6 overflow-x-auto md:grid md:grid-cols-3 md:gap-8 md:overflow-hidden snap-x snap-mandatory px-2">
          {testimonios.map((t, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-80 md:w-auto bg-white shadow-soft rounded-2xl p-6 text-left snap-center"
            >
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={t.img}
                  alt={t.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-brand-aqua"
                />
                <div>
                  <h4 className="font-semibold text-brand-black">{t.name}</h4>
                  <p className="text-sm text-brand-black/60">{t.role}</p>
                </div>
              </div>
              <p className="text-brand-black/80 italic">“{t.text}”</p>
              {/* Estrellas opcionales */}
              <div className="flex text-brand-peach mt-3">
                <span className="material-icons text-sm">star</span>
                <span className="material-icons text-sm">star</span>
                <span className="material-icons text-sm">star</span>
                <span className="material-icons text-sm">star</span>
                <span className="material-icons text-sm">star_half</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
