// src/components/MenuLateral.jsx
import { useEffect, useState } from "react";
import { getMenuLateral } from "../services/menuService";
import { useNavigate, useLocation } from "react-router-dom";

export default function MenuLateral({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openModulo, setOpenModulo] = useState(null);
  const [hoveredItem, setHoveredItem] = useState(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    getMenuLateral()
      .then((data) => setMenu(data || []))
      .catch((err) => console.error("Error al cargar el menú:", err))
      .finally(() => setLoading(false));
  }, []);

  const toggleModulo = (id) => {
    setOpenModulo((prev) => (prev === id ? null : id));
  };

  const AsideContent = (
    <div className="flex flex-col h-full">
      {/* Header con gradiente y efectos */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-3.5 border-b border-brand-aqua/30 bg-gradient-to-r from-brand-aqua/20 to-brand-aqua/10 backdrop-blur-sm shadow-sm">
        <div
          className="flex items-center gap-2.5 cursor-pointer transition-all duration-300 hover:opacity-80"
          onClick={() => navigate("/dashboard")}
        >
          <span className="material-icons text-brand-aqua text-xl">home</span>
          {!collapsed && (
            <span className="font-semibold text-brand-black text-sm tracking-wider uppercase">MENÚ</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCollapsed && setCollapsed((s) => !s)}
            className="hidden md:flex p-1.5 rounded-md hover:bg-brand-aqua/20 transition-all duration-300 hover:scale-110"
            title={collapsed ? "Expandir" : "Colapsar"}
          >
            <span className="material-icons text-brand-black text-lg">
              {collapsed ? "chevron_right" : "chevron_left"}
            </span>
          </button>
          <button
            onClick={() => setMobileOpen && setMobileOpen(false)}
            className="md:hidden p-1.5 rounded-md hover:bg-brand-aqua/20 transition-all duration-300 hover:scale-110"
            title="Cerrar"
          >
            <span className="material-icons text-brand-black text-lg">close</span>
          </button>
        </div>
      </div>

      {/* Contenedor principal para scroll independiente - Altura mínima forzada */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {/* Lista de módulos con scroll siempre disponible */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4 custom-scrollbar" style={{ minHeight: '200px' }}>
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-aqua"></div>
            </div>
          ) : (
            <ul className="space-y-2">
              {menu.map((modulo) => {
                const isOpen = openModulo === modulo.id;
                return (
                  <li key={modulo.id} className="group">
                    {/* Módulo con diseño mejorado */}
                    <div
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 cursor-pointer ${
                        isOpen 
                          ? "bg-brand-aqua/20 border border-brand-aqua/40 shadow-md" 
                          : "bg-white/90 border border-transparent group-hover:border-brand-aqua/40 group-hover:bg-brand-aqua/10"
                      }`}
                      onClick={() => toggleModulo(modulo.id)}
                      onMouseEnter={() => setHoveredItem(modulo.id)}
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      <div className="relative">
                        <span className="material-icons text-brand-aqua text-lg flex-shrink-0 relative z-10">{modulo.icon}</span>
                        {hoveredItem === modulo.id && (
                          <div className="absolute inset-0 bg-brand-aqua/20 rounded-full scale-125 animate-pulse"></div>
                        )}
                      </div>
                      {!collapsed && (
                        <span className="font-medium text-brand-black text-sm flex-1 truncate transition-all duration-300">{modulo.nombre}</span>
                      )}
                      {!collapsed && (
                        <span className="material-icons text-brand-black/50 text-base transition-transform duration-300 ml-auto flex-shrink-0 transform rotate-0">
                          {isOpen ? "expand_less" : "expand_more"}
                        </span>
                      )}
                    </div>

                    {/* Submódulos con animación y diseño mejorado */}
                    {!collapsed && (
                      <div 
                        className={`overflow-hidden transition-all duration-500 ease-in-out ${
                          isOpen ? "max-h-96 opacity-100 mt-1.5" : "max-h-0 opacity-0"
                        }`}
                      >
                        <ul className="space-y-1 pl-6 border-l border-brand-aqua/30 ml-2">
                          {(modulo.submodulos || []).map((sub) => {
                            const activo = sub.ruta && pathname === sub.ruta;
                            const clickable = !!sub.ruta;
                            return (
                              <li
                                key={sub.id}
                                onClick={() => clickable && navigate(sub.ruta)}
                                onMouseEnter={() => setHoveredItem(`sub-${sub.id}`)}
                                onMouseLeave={() => setHoveredItem(null)}
                                className={[
                                  "flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all duration-300 transform origin-left",
                                  clickable ? "hover:bg-brand-peach/20 hover:translate-x-1" : "cursor-default opacity-60",
                                  activo
                                    ? "bg-gradient-to-r from-brand-peach/25 to-brand-peach/15 text-brand-black border-l-2 border-brand-peach shadow-sm"
                                    : "",
                                  hoveredItem === `sub-${sub.id}` ? "scale-105" : "scale-100"
                                ].join(" ")}
                              >
                                <div className="relative">
                                  <span className="material-icons text-brand-aqua/80 text-[18px] flex-shrink-0 relative z-10">
                                    {sub.icon}
                                  </span>
                                  {hoveredItem === `sub-${sub.id}` && (
                                    <div className="absolute inset-0 bg-brand-aqua/20 rounded-full scale-125"></div>
                                  )}
                                </div>
                                <span className="text-sm text-brand-black truncate transition-all duration-300">{sub.nombre}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
              
              {/* Espaciador para asegurar que siempre haya scroll */}
              {!collapsed && (
                <div className="h-10 opacity-0 pointer-events-none">Espaciador</div>
              )}
            </ul>
          )}
        </nav>
      </div>

      {/* Información de usuario */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-brand-aqua/20 bg-gradient-to-r from-brand-aqua/5 to-brand-aqua/10">
        {!collapsed && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="material-icons text-brand-aqua text-lg">person</span>
              <p className="text-xs text-brand-black/70 truncate">Bienvenido, usuarioprueba</p>
            </div>
          </div>
        )}
      </div>

      {/* Footer mejorado */}
      <div className="flex-shrink-0 px-4 py-2.5 border-t border-brand-aqua/20 bg-gradient-to-r from-brand-aqua/5 to-brand-aqua/10">
        {!collapsed && (
          <p className="text-xs text-brand-black/50 text-center tracking-wide">© {new Date().getFullYear()} Óyeme App</p>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside
        className={`hidden md:flex flex-col bg-gradient-to-b from-brand-aqua/5 via-white to-brand-peach/5 border-r border-brand-aqua/30 shadow-xl transition-all duration-300 ${
          collapsed ? "w-20" : "w-64"
        }`}
        style={{ height: '100vh' }}
      >
        {AsideContent}
      </aside>

      {/* Mobile mejorado */}
      <div className={`md:hidden ${mobileOpen ? "block" : "hidden"}`}>
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={() => setMobileOpen(false)}
        />
        <aside 
          className="fixed inset-y-0 left-0 w-72 bg-gradient-to-b from-brand-aqua/10 via-white to-brand-peach/10 z-50 shadow-2xl border-r border-brand-aqua/30 transform transition-transform duration-300"
          style={{ height: '100vh' }}
        >
          {AsideContent}
        </aside>
      </div>

      {/* Estilos para la barra de scroll personalizada - Siempre visible */}
      <style>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(0, 131, 143, 0.3) transparent;
          overscroll-behavior: contain;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 131, 143, 0.1);
          border-radius: 10px;
          margin: 5px 0;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(to bottom, rgba(0, 131, 143, 0.5), rgba(0, 131, 143, 0.3));
          border-radius: 10px;
          transition: all 0.3s ease;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(to bottom, rgba(0, 131, 143, 0.7), rgba(0, 131, 143, 0.5));
        }
        
        /* Forzar la visibilidad del track del scrollbar */
        .custom-scrollbar::-webkit-scrollbar-track-piece:start {
          background: transparent;
        }
        
        /* Prevenir que el scroll se propague */
        .overflow-y-auto {
          overscroll-behavior: contain;
        }
      `}</style>
    </>
  );
}