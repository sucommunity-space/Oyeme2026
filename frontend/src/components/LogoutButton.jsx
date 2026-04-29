// src/components/LogoutButton.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../apiClient";

export default function LogoutButton({ children }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    apiClient.post("/api/logout").finally(() => {
      // Limpiar todo lo relacionado al usuario
      localStorage.removeItem("auth_token");
      localStorage.removeItem("rol");
      localStorage.removeItem("perfil");
      localStorage.removeItem("perfil_nombre");

      navigate("/login");
    });
  };

  return (
    <button onClick={handleLogout}>
      {children || "Cerrar sesión"}
    </button>
  );
}
