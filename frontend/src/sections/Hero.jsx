export default function Hero() {
  return (
    <section
      id="inicio"
      className="relative bg-gradient-to-b from-brand-aqua to-white pt-28 pb-16 overflow-hidden scroll-mt-20"
    >
      <div className="container mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
        {/* Texto principal */}
        <div className="flex-1 text-center lg:text-left space-y-6 order-1 lg:order-1 lg:ml-16 xl:ml-28">
          <div className="flex justify-center lg:justify-start items-center gap-3">
            <h1 className="text-3xl md:text-5xl font-extrabold text-brand-black leading-tight">
              Escucha y conecta con{" "}
              <span className="text-brand-peach">ÓYEME</span>
            </h1>
          </div>

          <p className="text-lg md:text-xl text-brand-black/80 max-w-xl mx-auto lg:mx-0">
            Somos una red profesional enfocada en la atención de Trastornos de
            la Conducta Alimentaria en mujeres. Nuestro equipo de especialistas
            en psicología y nutrición está aquí para acompañarte en tu proceso
            de recuperación y bienestar integral.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mt-6">
            <a
              href="#como-agendar"
              className="px-6 py-3 bg-brand-aqua text-brand-black font-semibold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition-all duration-300 transform hover:scale-105"
            >
              Empieza tu camino
            </a>
            <a
              href="#nosotros"
              className="px-6 py-3 border-2 border-brand-peach text-brand-peach font-semibold rounded-lg hover:bg-brand-peach hover:text-white transition-all duration-300 transform hover:scale-105"
            >
              Conócenos
            </a>
          </div>

          <div className="flex justify-center lg:justify-start gap-6 pt-6 text-brand-peach">
            <span className="material-icons text-4xl animate-bounce">
              favorite
            </span>
            <span className="material-icons text-4xl animate-pulse">
              self_improvement
            </span>
            <span className="material-icons text-4xl animate-bounce">
              restaurant
            </span>
          </div>
        </div>

        {/* Ilustración chica */}
        <div className="flex-1 relative flex justify-center order-2 lg:order-2">
          <div className="relative w-full max-w-sm md:max-w-lg lg:max-w-xl">
            <div className="absolute -z-10 inset-0 flex items-center justify-center">
              <div className="w-72 h-72 bg-brand-peach opacity-30 rounded-full blur-3xl animate-pulse"></div>
            </div>
            <img
              src="/img/imageninicio.jpg"
              alt="Ilustración Atención TCA"
              className="rounded-2xl shadow-lg transition-transform duration-700 ease-in-out hover:scale-90"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
