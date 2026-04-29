import { useState, useEffect, useRef } from "react";

export default function Professionals() {
  const facilitadoras = [
    { name: "María López", role: "Psicóloga especialista en TCA", exp: "5 años de experiencia", img: "https://randomuser.me/api/portraits/women/44.jpg" },
    { name: "Ana García", role: "Nutricionista clínica", exp: "7 años de experiencia", img: "https://randomuser.me/api/portraits/women/65.jpg" },
    { name: "Laura Fernández", role: "Psicoterapeuta", exp: "6 años de experiencia", img: "https://randomuser.me/api/portraits/women/68.jpg" },
    { name: "Sofía Ramírez", role: "Psicóloga conductual", exp: "4 años de experiencia", img: "https://randomuser.me/api/portraits/women/70.jpg" },
    { name: "Carla Torres", role: "Nutricionista integral", exp: "8 años de experiencia", img: "https://randomuser.me/api/portraits/women/72.jpg" },
    { name: "Valeria Castro", role: "Psicóloga clínica", exp: "9 años de experiencia", img: "https://randomuser.me/api/portraits/women/75.jpg" },
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemsPerView, setItemsPerView] = useState(3);
  const intervalRef = useRef(null);

  // Detectar ancho de pantalla
  useEffect(() => {
    const updateItems = () => {
      if (window.innerWidth < 640) {
        setItemsPerView(1);
      } else if (window.innerWidth < 1024) {
        setItemsPerView(2);
      } else {
        setItemsPerView(3);
      }
    };
    updateItems();
    window.addEventListener("resize", updateItems);
    return () => window.removeEventListener("resize", updateItems);
  }, []);

  // Auto-play con pausa en hover
  const startAutoPlay = () => {
    intervalRef.current = setInterval(() => {
      setCurrentIndex((prev) =>
        prev >= facilitadoras.length - itemsPerView ? 0 : prev + 1
      );
    }, 4000);
  };

  const stopAutoPlay = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  useEffect(() => {
    startAutoPlay();
    return () => stopAutoPlay();
  }, [itemsPerView]);

  const nextSlide = () => {
    setCurrentIndex((prev) =>
      prev >= facilitadoras.length - itemsPerView ? 0 : prev + 1
    );
  };

  const prevSlide = () => {
    setCurrentIndex((prev) =>
      prev <= 0 ? facilitadoras.length - itemsPerView : prev - 1
    );
  };

  return (
    <section id="profesionales" className="bg-brand-peach/10 py-20">
      <div className="container mx-auto text-center space-y-12">
        {/* Título */}
        <div className="space-y-4">
          <h2 className="text-3xl md:text-4xl font-extrabold text-brand-black">
            Nuestras facilitadoras
          </h2>
          <p className="text-lg text-brand-black/80 max-w-2xl mx-auto">
            Psicólogas y nutricionistas especializadas en Trastornos de la Conducta Alimentaria, listas para acompañarte en tu proceso.
          </p>
        </div>

        {/* Carrusel */}
        <div
          className="relative"
          onMouseEnter={stopAutoPlay}
          onMouseLeave={startAutoPlay}
        >
          {/* Botón prev */}
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 -translate-y-1/2 bg-brand-aqua text-white p-3 rounded-full shadow-md hover:bg-brand-peach transition z-10"
          >
            <span className="material-icons">chevron_left</span>
          </button>

          {/* Wrapper */}
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-500"
              style={{
                transform: `translateX(-${(currentIndex * 100) / itemsPerView}%)`,
              }}
            >
              {facilitadoras.map((f, i) => (
                <div
                  key={i}
                  className="basis-full sm:basis-1/2 lg:basis-1/3 flex-shrink-0 px-4"
                >
                  <div className="bg-white rounded-2xl shadow-soft p-6 h-full flex flex-col justify-between text-center items-center transition-transform hover:scale-105">
                    <img
                      src={f.img}
                      alt={f.name}
                      className="w-24 h-24 mx-auto rounded-full object-cover border-4 border-brand-aqua mb-4"
                    />
                    <div>
                      <h3 className="text-xl font-semibold text-brand-black">
                        {f.name}
                      </h3>
                      <p className="text-brand-black/80">{f.role}</p>
                      <p className="text-sm text-brand-black/60">{f.exp}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Botón next */}
          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 -translate-y-1/2 bg-brand-aqua text-white p-3 rounded-full shadow-md hover:bg-brand-peach transition z-10"
          >
            <span className="material-icons">chevron_right</span>
          </button>
        </div>
      </div>
    </section>
  );
}
