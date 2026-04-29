export default function Footer() {
  return (
    <footer className="bg-brand-cocoa text-white pt-12">
      <div className="container mx-auto grid gap-12 md:grid-cols-3 px-4">
        {/* Columna 1: Marca */}
        <div>
          <h2 className="text-2xl font-extrabold text-brand-aqua">ÓYEME</h2>
          <p className="mt-2 text-brand-white/80">
            Conectando contigo para cuidar tu salud.
          </p>
        </div>

        {/* Columna 2: Navegación */}
        <div>
          <h4 className="text-lg font-semibold mb-3 text-brand-peach">Enlaces</h4>
          <nav className="flex flex-col gap-2">
            <a
              href="#inicio"
              className="hover:text-brand-aqua transition-colors"
            >
              Inicio
            </a>
            <a
              href="#nosotros"
              className="hover:text-brand-aqua transition-colors"
            >
              Conócenos
            </a>
            <a
              href="#como-agendar"
              className="hover:text-brand-aqua transition-colors"
            >
              Agendar cita
            </a>
            <a
              href="#blog"
              className="hover:text-brand-aqua transition-colors"
            >
              Blog
            </a>
          </nav>
        </div>

        {/* Columna 3: Contacto */}
        <div>
          <h4 className="text-lg font-semibold mb-3 text-brand-peach">
            Contacto
          </h4>
          <div className="space-y-2 text-brand-white/80">
            <p className="flex items-center gap-2">
              <span className="material-icons text-brand-aqua">mail</span>
              contacto@oyeme.com
            </p>
            <p className="flex items-center gap-2">
              <span className="material-icons text-brand-aqua">call</span>
              +51 999 999 999
            </p>
          </div>
        </div>
      </div>

      {/* Línea inferior */}
      <div className="mt-12 border-t border-white/20 py-6 text-center text-sm text-brand-white/70">
        © {new Date().getFullYear()} OYEME. Todos los derechos reservados.
      </div>
    </footer>
  );
}
