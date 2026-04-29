import { createContext, useContext, useEffect, useState } from "react";
import apiClient from "@/apiClient";

const PermisosContext = createContext();

export function PermisosProvider({ children }) {
  const [rutas, setRutas] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await apiClient.get("/api/menu-lateral");

        const rutasSet = new Set();
        if (Array.isArray(data)) {
          data.forEach(mod => {
            if (Array.isArray(mod.submodulos)) {
              mod.submodulos.forEach(s => {
                if (s.ruta) rutasSet.add(s.ruta);
              });
            }
          });
        }

        setRutas(rutasSet);
      } catch (err) {
        console.error("❌ Error cargando permisos:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <PermisosContext.Provider value={{ rutas, loading }}>
      {children}
    </PermisosContext.Provider>
  );
}

export const usePermisos = () => useContext(PermisosContext);
