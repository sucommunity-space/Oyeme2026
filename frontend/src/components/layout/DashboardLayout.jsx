// src/components/layout/DashboardLayout.jsx
import { Outlet } from "react-router-dom";
import { useState } from "react";
import MenuLateral from "@/components/MenuLateral";
import HeaderBar from "@/components/HeaderBar";

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);   // Colapso en desktop
  const [mobileOpen, setMobileOpen] = useState(false); // Drawer en móvil

  return (
    <div className="relative min-h-screen flex flex-col bg-white">
      {/* Header fijo arriba */}
      <HeaderBar onOpenSidebar={() => setMobileOpen(true)} />

      {/* Cuerpo: sidebar + contenido */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (controlado desde props) */}
        <MenuLateral
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        {/* Contenido: scroll interno y ancho máximo */}
        <main className="flex-1 overflow-y-auto px-4 py-6">
          <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-soft p-4 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
