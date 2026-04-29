import { createBrowserRouter } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import AuthLayout from "@/components/layout/AuthLayout";
import DashboardLayout from "@/components/layout/DashboardLayout";

import HomePage from "@/pages/HomePage";
import HealthPage from "@/pages/HealthPage";
import SeleccionPerfil from "@/pages/Auth/SeleccionPerfil";

// Auth pages
import Login from "@/pages/Auth/Login";
import SeleccionRegistro from "@/pages/Auth/SeleccionRegistro";
import RegistroApoderado from "@/pages/Auth/RegistroApoderado";
import RegistroFacilitadora from "@/pages/Auth/RegistroFacilitadora";
import RegistroMentor from "@/pages/Auth/RegistroMentor";

// Context & Protected Route
import { AuthProvider } from "@/context/AuthContext";
import { PermisosProvider } from "@/context/PermisosContext";
import ProtectedRoute from "@/components/ProtectedRoute";

// Invitado
import InfoInvitado from "@/pages/invitado/InfoInvitado";
import RecorridoInvitado from "@/pages/invitado/RecorridoInvitado";

// Citas
import Testoyeme from "@/pages/citas/Testoyeme";
import HistorialCitas from "@/pages/citas/HistorialCitas";
import RegistrarCita from "@/pages/citas/RegistrarCita";
import SeleccionStaff from "@/pages/citas/SeleccionStaff";
import GestionCitas from "@/pages/citas/GestionCitas";
import CitaAsistida from "@/pages/citas/CitaAsistida";
import RepositorioCitas from "@/pages/citas/RepositorioCitas";

// Atención
import GestionPacientes from "@/pages/atencion/GestionPacientes";
import RegistrarAtencion from "@/pages/atencion/RegistrarAtencion";
import HistorialAtencion from "@/pages/atencion/HistorialAtencion";
import RegistrarRecomendacion from "@/pages/atencion/RegistrarRecomendacion";

// Retroalimentación
import RepositorioPaciente from "@/pages/retroalimentacion/RepositorioPaciente";
import ResumenSoporte from "@/pages/retroalimentacion/ResumenSoporte";
import MiRepositorio from "@/pages/retroalimentacion/MiRepositorio";

// Plataforma
import SolicitudesAcceso from "@/pages/plataforma/SolicitudesAcceso";
import MiembrosPlataforma from "@/pages/plataforma/MiembrosPlataforma";

// Sistemas
import GestionUsuarios from "@/pages/sistemas/GestionUsuarios";

// Configuración
import Perfil from "@/pages/configuracion/Perfil";
import SobreMi from "@/pages/configuracion/SobreMi";

// Añadido para Google
import Success from "@/pages/citas/google/Success";
import Error from "@/pages/citas/google/Error";
import ConfiguracionGC from "@/pages/configuracion/ConfiguracionGC";

// Dashboard
import Dashboard from "@/pages/Dashboard";

// Fallback Unauthorized
import Unauthorized from "@/pages/Unauthorized";

export const router = createBrowserRouter([
  // Rutas públicas
  {
    path: "/",
    element: (
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    ),
    children: [
      { index: true, element: <HomePage /> },
      { path: "health", element: <HealthPage /> },
    ],
  },

  // Rutas de autenticación
  {
    element: (
      <AuthProvider>
        <AuthLayout />
      </AuthProvider>
    ),
    children: [
      { path: "login", element: <Login /> },
      { path: "registro", element: <SeleccionRegistro /> },
      { path: "registro/apoderado", element: <RegistroApoderado /> },
      { path: "registro/facilitadora", element: <RegistroFacilitadora /> },
      { path: "registro/mentor", element: <RegistroMentor /> },
    ],
  },

  // Selección de perfil
  {
    path: "/seleccion-perfil",
    element: (
      <AuthProvider>
        <PermisosProvider>
          <ProtectedRoute>
            <SeleccionPerfil />
          </ProtectedRoute>
        </PermisosProvider>
      </AuthProvider>
    ),
  },

  // Layout privado (con menú lateral)
  {
    element: (
      <AuthProvider>
        <PermisosProvider>
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        </PermisosProvider>
      </AuthProvider>
    ),
    children: [
      // Página principal del dashboard
      { path: "/dashboard", element: <Dashboard /> },

      // Invitado
      { path: "/invitado/info", element: <InfoInvitado /> },
      { path: "/invitado/recorrido", element: <RecorridoInvitado /> },

      // Citas
      { path: "/citas/test", element: <Testoyeme /> },
      { path: "/citas/staff", element: <SeleccionStaff /> },
      { path: "/citas/registrar", element: <RegistrarCita /> },
      { path: "/citas/historial", element: <HistorialCitas /> },
      { path: "/citas/gestion", element: <GestionCitas /> },
      { path: "/citas/agendar", element: <CitaAsistida /> },
      { path: "/citas/repositorio", element: <RepositorioCitas /> },

      // Atención
      { path: "/atencion/pacientes", element: <GestionPacientes /> },
      { path: "/atencion/registrar", element: <RegistrarAtencion /> },
      { path: "/atencion/historial", element: <HistorialAtencion /> },
      { path: "/atencion/recomendacion", element: <RegistrarRecomendacion /> },

      // Retroalimentación
      { path: "/retroalimentacion/repositorio", element: <RepositorioPaciente /> },
      { path: "/retroalimentacion/soporte", element: <ResumenSoporte /> },
      { path: "/retroalimentacion/mirepositorio", element: <MiRepositorio /> },

      // Plataforma
      { path: "/plataforma/solicitudes", element: <SolicitudesAcceso /> },
      { path: "/plataforma/miembros", element: <MiembrosPlataforma /> },

      // Sistemas
      { path: "/sistemas/usuarios", element: <GestionUsuarios /> },

      // Configuración
      { path: "/configuracion/perfil", element: <Perfil /> },
      { path: "/configuracion/sobre-mi", element: <SobreMi /> },
      { path: "/configuracion/google", element: <ConfiguracionGC /> },

      //Google
      { path: "/google/success", element: <Success /> },
      { path: "/google/error", element: <Error /> },

      // Fallback Unauthorized
      { path: "/unauthorized", element: <Unauthorized /> },
    ],
  },
]);
