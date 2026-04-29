import React, { useState } from "react";
import { getGoogleAuthUrl } from "@/services/citas/googleService";

export default function GoogleConnectButton({ className = "" }) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    try {
      setLoading(true);
      const url = await getGoogleAuthUrl(); // pide al backend la URL (requiere sesión)
      window.location.assign(url);          // abre Google OAuth
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "No se pudo iniciar la conexión con Google.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-60 ${className}`}
    >
      {loading ? "Conectando..." : "Conectar Google Calendar"}
    </button>
  );
}
