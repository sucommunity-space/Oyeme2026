import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    // Token de auth
    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Evitar enviar headers de perfil en login/register
    const isAuthRoute = /\/api\/(login|register)(\?|$)/.test(config.url || "");

    if (!isAuthRoute) {
      // Perfil almacenado: "apoderado" | "123" (ID numérico del paciente) | opcionalmente "paciente:<ID>"
      let perfilHeader = localStorage.getItem("perfil");
      perfilHeader = perfilHeader ? String(perfilHeader).trim() : null;

      // Compat: tu backend de menú lateral siempre funcionó con ID numérico cuando es paciente
      const isMenuRoute = /\/api\/menu-lateral(\?|$)/.test(config.url || "");
      if (isMenuRoute && perfilHeader && perfilHeader.startsWith("paciente:")) {
        const id = Number(perfilHeader.split(":")[1]);
        if (Number.isFinite(id)) perfilHeader = String(id);
      }

      if (perfilHeader) {
        config.headers["Perfil-Activo"] = perfilHeader;
      }

      // Opcionales (útiles para trazas y auditoría)
      const perfilTipo = localStorage.getItem("perfil_tipo");      // 'apoderado' | 'paciente'
      const perfilNombre = localStorage.getItem("perfil_nombre");  // string
      if (perfilTipo)  config.headers["Perfil-Tipo"] = perfilTipo;
      if (perfilNombre) config.headers["Perfil-Nombre"] = perfilNombre;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default apiClient;
