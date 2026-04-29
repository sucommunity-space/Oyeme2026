import { useEffect, useState } from "react";

export default function InformacionOyeme() {
  const secciones = [
    {
      id: 1,
      icon: "menu_book",
      titulo: "Nuestra historia",
      texto:
        "Nacimos en 2020 como respuesta a la necesidad de apoyo digital frente a los TCA. Inspirados en modelos internacionales de salud emocional, creamos una propuesta local adaptada al contexto latinoamericano, priorizando siempre la empatía y la cercanía.",
      color: "#FEA486", // peach
    },
    {
      id: 2,
      icon: "favorite",
      titulo: "Qué hacemos",
      texto:
        "Ofrecemos acompañamiento continuo mediante sesiones con profesionales, actividades personalizadas y un chatbot de apoyo en momentos de crisis, todo en un entorno de confianza y privacidad.",
      color: "#D15E37", // orange
    },
    {
      id: 3,
      icon: "verified_user",
      titulo: "Nuestro compromiso",
      texto:
        "Creemos que la tecnología puede ser una aliada poderosa para el bienestar emocional. Por eso trabajamos con un enfoque humano, ético y responsable, protegiendo siempre la seguridad y privacidad de cada persona.",
      color: "#423532", // cocoa
    },
    {
      id: 4,
      icon: "lightbulb",
      titulo: "Nuestros valores",
      texto:
        "Trabajamos guiados por la empatía, la innovación y la responsabilidad social, buscando siempre el bienestar de las adolescentes y sus familias.",
      color: "#4ABEA6", // teal
    },
  ];

  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  // autoplay cada 5 segundos
  useEffect(() => {
    if (paused) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % secciones.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [paused, secciones.length]);

  const prevSlide = () => {
    setCurrent((prev) => (prev - 1 + secciones.length) % secciones.length);
  };

  const nextSlide = () => {
    setCurrent((prev) => (prev + 1) % secciones.length);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand.aqua to-brand.white text-brand.black px-6 py-12 flex flex-col items-center font-sans">
      <div className="max-w-5xl w-full space-y-12">
        {/* Encabezado informativo */}
        <div className="text-center space-y-2">
          <p className="text-sm md:text-base text-brand.black opacity-70">
            Conoce Óyeme mientras validamos tus datos
          </p>
          <h1 className="text-4xl md:text-5xl font-bold text-brand.cocoa">
            Quiénes somos
          </h1>
          <p className="text-lg md:text-xl text-brand.black italic opacity-80">
            Un espacio seguro para acompañar a adolescentes y familias en su camino de sanación.
          </p>
        </div>

        {/* Carrusel */}
        <div
          className="relative w-full overflow-hidden rounded-2xl shadow-soft"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Slides */}
          <div
            className="flex transition-transform duration-700 ease-in-out"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {secciones.map((sec) => (
              <div
                key={sec.id}
                className="w-full flex-shrink-0 p-8 flex flex-col justify-center items-center text-center bg-white"
              >
                <span
                  className="material-icons text-5xl mb-4 transition-transform duration-500"
                  style={{ color: sec.color }}
                >
                  {sec.icon}
                </span>
                <h2
                  className="text-2xl md:text-3xl font-semibold mb-4"
                  style={{ color: sec.color }}
                >
                  {sec.titulo}
                </h2>
                <p className="text-base md:text-lg leading-relaxed text-brand.black opacity-80 max-w-2xl">
                  {sec.texto}
                </p>
              </div>
            ))}
          </div>

          {/* Botones navegación */}
          <button
            onClick={prevSlide}
            className="absolute top-1/2 left-4 -translate-y-1/2 bg-brand.teal text-white p-2 rounded-full shadow hover:bg-brand.orange transition"
          >
            <span className="material-icons">chevron_left</span>
          </button>
          <button
            onClick={nextSlide}
            className="absolute top-1/2 right-4 -translate-y-1/2 bg-brand.teal text-white p-2 rounded-full shadow hover:bg-brand.orange transition"
          >
            <span className="material-icons">chevron_right</span>
          </button>

          {/* Indicadores */}
          <div className="absolute bottom-4 w-full flex justify-center gap-2">
            {secciones.map((_, idx) => (
              <span
                key={idx}
                className={`w-3 h-3 rounded-full transition-all duration-500 ${
                  current === idx ? "bg-brand.teal scale-125" : "bg-gray-300"
                }`}
              />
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
