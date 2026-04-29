import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { usePermisos } from "@/context/PermisosContext";

export default function ProtectedRoute({ children }) {
  const { user, loading: authLoading } = useAuth();
  const { rutas, loading: permisosLoading } = usePermisos();
  const location = useLocation();

  // Mientras se cargan auth o permisos → mostrar spinner
  if (authLoading || permisosLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="flex flex-col items-center">
          {/* Spinner */}
          <div className="w-12 h-12 border-4 border-brand-aqua border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-brand-black font-medium">Cargando...</p>
        </div>
      </div>
    );
  }

  // Si no hay usuario logueado
  if (!user) return <Navigate to="/login" replace />;

  // Validar permisos de submódulos
  const excepciones = ["/dashboard","/unauthorized","/seleccion-perfil", "/google/success", "/google/error"];

  if (
    rutas.size > 0 &&
    !excepciones.includes(location.pathname) &&
    !rutas.has(location.pathname)
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
