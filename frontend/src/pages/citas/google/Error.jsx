import React from "react";
import { useSearchParams, Link } from "react-router-dom";

export default function GoogleError() {
  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">No se pudo conectar con Google ❌</h1>
      <p className="mt-2 text-sm text-gray-600">
        Intenta de nuevo desde Configuración &gt; Google.
      </p>
      <div className="mt-4">
        <Link to="/configuracion/google" className="text-blue-600 underline">
          Ir a configuración
        </Link>
      </div>
    </div>
  );
}