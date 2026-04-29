// src/components/atencion/Suicht.jsx
import { useState } from "react";
import RegistroAtencion from "./RegistroAtencion";
import RegistroTratamiento from "./RegistroTratamiento";

export default function Suicht() {
  const [mostrar, setMostrar] = useState("atencion");

  return (
    <div className="p-4 sm:p-6 md:p-6 lg:p-8 space-y-6 sm:space-y-8">
      {/* Switch Premium Mejorado */}
      <div className="flex justify-center">
        <div className="relative flex items-center bg-gray-900 rounded-full shadow-xl p-1 w-full max-w-xs sm:max-w-sm md:max-w-md border border-gray-700">
          
          {/* Botón Atención */}
          <button
            onClick={() => setMostrar("atencion")}
            className={`flex-1 py-2 sm:py-2.5 text-center text-sm sm:text-base md:text-base lg:text-lg font-semibold transition-all duration-500 ease-in-out rounded-full relative z-10
              ${mostrar === "atencion" ? "text-white" : "text-gray-300 hover:text-white"}`}
          >
            Atención
          </button>

          {/* Botón Tratamiento */}
          <button
            onClick={() => setMostrar("tratamiento")}
            className={`flex-1 py-2 sm:py-2.5 text-center text-sm sm:text-base md:text-base lg:text-lg font-semibold transition-all duration-500 ease-in-out rounded-full relative z-10
              ${mostrar === "tratamiento" ? "text-white" : "text-gray-300 hover:text-white"}`}
          >
            Tratamiento
          </button>

          {/* Indicador deslizante */}
          <span
            className={`absolute top-1 bottom-1 w-[48%] rounded-full shadow-lg transition-all duration-500 ease-in-out
              ${mostrar === "atencion"
                ? "left-1 bg-gradient-to-r from-teal-400 to-teal-600"
                : "left-[50%] bg-gradient-to-r from-orange-500 to-red-600"
              }`}
          ></span>
        </div>
      </div>

      {/* Contenido dinámico */}
      <div className="mt-4 sm:mt-6 md:mt-6 lg:mt-6">
        {mostrar === "atencion" ? <RegistroAtencion /> : <RegistroTratamiento />}
      </div>
    </div>
  );
}
