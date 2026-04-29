// src/components/HeaderBar.jsx
import { Link } from "react-router-dom";
import LogoutButton from "@/components/LogoutButton";

export default function HeaderBar({ onOpenSidebar }) {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-brand-aqua/50">
      <div className="h-16 container mx-auto px-4 flex items-center justify-between">
        {/* Izquierda: hamburguesa (solo móvil) + logo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={onOpenSidebar}
            className="md:hidden p-2 rounded-lg hover:bg-brand-aqua/10"
          >
            <span className="material-icons text-2xl text-brand-black">menu</span>
          </button>

          <Link to="/dashboard" className="flex items-center gap-3">
            <img src="/img/logo original.png" alt="Oyeme Logo" className="h-10" />
            <span className="sr-only">Óyeme</span>
          </Link>
        </div>

        {/* Derecha: acciones */}
        <div className="flex items-center gap-2">
          <Link to="/dashboard" className="p-2 rounded-lg hover:bg-brand-aqua/10" title="Inicio">
            <span className="material-icons text-[22px] text-brand-black">home</span>
          </Link>
          <Link to="/retroalimentacion/soporte" className="p-2 rounded-lg hover:bg-brand-aqua/10" title="Notificaciones / Soporte">
            <span className="material-icons text-[22px] text-brand-black">notifications</span>
          </Link>
          <Link to="/configuracion/perfil" className="p-2 rounded-lg hover:bg-brand-aqua/10" title="Mi perfil">
            <span className="material-icons text-[22px] text-brand-black">account_circle</span>
          </Link>
          <LogoutButton>
            <div className="ml-1 px-3 py-2 bg-brand-peach text-white rounded-lg font-semibold hover:opacity-95 transition flex items-center gap-1">
              <span className="material-icons text-[20px]">logout</span>
              <span className="hidden sm:inline">Salir</span>
            </div>
          </LogoutButton>
        </div>
      </div>
    </header>
  );
}
