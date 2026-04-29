import { Link } from "react-router-dom";
import { useState } from "react";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const handleToggle = () => setOpen(true);
  const handleClose = () => setOpen(false);

  return (
    <nav className="bg-white text-brand-black shadow-md sticky top-0 z-50 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center font-black text-xl group pb-2"
            onClick={handleClose}
          >
            <img
              src="/img/logo original.png"
              alt="Logo OYEME"
              className="h-16 w-auto mr-2 transition-transform duration-300 group-hover:scale-105"
            />
          </Link>

          {/* Desktop Menu */}
          <div className="hidden lg:flex space-x-6 items-center text-sm font-semibold">
            {[
              { label: "Inicio", href: "#inicio", icon: "home" },
              { label: "Conócenos", href: "#nosotros", icon: "groups" },
              { label: "¿Cómo agendar?", href: "#como-agendar", icon: "event" },
              { label: "Blog", href: "#blog", icon: "menu_book" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative flex items-center gap-1 group hover:text-brand-aqua transition-colors duration-300"
              >
                <span className="material-icons text-base">{item.icon}</span>
                {item.label}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-brand-aqua transition-all duration-300 group-hover:w-full"></span>
              </a>
            ))}
          </div>

          {/* Acciones desktop */}
          <div className="hidden lg:flex space-x-4 items-center">
            <Link
              to="/login"
              className="px-4 py-1.5 border border-brand-aqua text-brand-black rounded-lg hover:bg-brand-aqua hover:text-white transition"
            >
              Iniciar sesión
            </Link>
            <Link
              to="/registro"
              className="px-4 py-1.5 bg-brand-aqua text-white font-semibold rounded-lg hover:bg-brand-black transition"
            >
              Registrarse
            </Link>
          </div>

          {/* Botón hamburguesa móvil */}
          <div className="lg:hidden flex items-center">
            <button
              onClick={handleToggle}
              className="text-brand-black focus:outline-none transition-transform duration-300 hover:scale-110"
              aria-label="Abrir menú"
            >
              <span className="material-icons text-3xl">menu</span>
            </button>
          </div>
        </div>
      </div>

      {/* Menú móvil */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-500"
            onClick={handleClose}
          ></div>

          {/* Drawer */}
          <div className="absolute top-0 left-0 h-full w-4/5 max-w-sm bg-white shadow-2xl transform transition-all duration-500 ease-in-out animate-slideIn">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-brand-aqua/30">
              <img
                src="/img/logo original.png"
                alt="Logo OYEME"
                className="h-16 w-auto"
              />
              <button
                onClick={handleClose}
                className="text-brand-black hover:text-brand-aqua transition-colors duration-300"
              >
                <span className="material-icons text-3xl">close</span>
              </button>
            </div>

            {/* Links */}
            <nav className="p-6 space-y-4">
              {[
                { label: "Inicio", href: "#inicio", icon: "home" },
                { label: "Conócenos", href: "#nosotros", icon: "groups" },
                {
                  label: "¿Cómo agendar?",
                  href: "#como-agendar",
                  icon: "event",
                },
                { label: "Blog", href: "#blog", icon: "menu_book" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={handleClose}
                  className="flex items-center gap-2 py-3 px-4 rounded-lg text-brand-black hover:bg-brand-aqua/10 hover:text-brand-aqua transition-all duration-300"
                >
                  <span className="material-icons">{item.icon}</span>
                  {item.label}
                </a>
              ))}

              <div className="pt-6 border-t border-brand-aqua/30 space-y-3">
                <Link
                  to="/login"
                  onClick={handleClose}
                  className="block py-3 px-4 rounded-lg border border-brand-aqua text-brand-black hover:bg-brand-aqua hover:text-white transition-all duration-300"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/registro"
                  onClick={handleClose}
                  className="block py-3 px-4 rounded-lg bg-brand-aqua text-white font-semibold hover:bg-brand-black transition-all duration-300"
                >
                  Registrarse
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}
    </nav>
  );
}
