import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

export default function SeleccionRegistro() {
  const navigate = useNavigate();
  const [bgIndex, setBgIndex] = useState(0);

  // Fondos familias/naturaleza
  const backgrounds = [
    "https://images.unsplash.com/photo-1508780709619-79562169bc64?auto=format&fit=crop&q=80&w=1600",
    "https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&q=80&w=1600",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=1600",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % backgrounds.length);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const opciones = [
    {
      tipo: "apoderado",
      titulo: "Registro Apoderado",
      descripcion: "Registrar apoderado y paciente asociado",
      color: "bg-[#FFEFE9]", // peach pastel claro
      icon: "family_restroom",
      iconColor: "text-brand-peach",
    },
    {
      tipo: "facilitadora",
      titulo: "Registro Facilitadora",
      descripcion: "Registro para terapeutas, médicos y nutricionistas",
      color: "bg-[#E9FBF7]", // aqua pastel claro
      icon: "medical_services",
      iconColor: "text-brand-aqua",
    },
    {
      tipo: "mentor",
      titulo: "Registro Mentor",
      descripcion: "Registro para mentor familiar o mentor de pares",
      color: "bg-[#F0FCE9]", // verde pastel claro
      icon: "diversity_3",
      iconColor: "text-green-600",
    },
  ];

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-16">
      {/* Fondo dinámico */}
      <div className="absolute inset-0 overflow-hidden">
        {backgrounds.map((bg, i) => (
          <div
            key={i}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-[3000ms] ease-in-out ${
              i === bgIndex ? "opacity-100" : "opacity-0"
            }`}
            style={{ backgroundImage: `url(${bg})` }}
          ></div>
        ))}
        <div className="absolute inset-0 bg-black/50"></div>
      </div>

      {/* Botón volver */}
      <a
        href="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-white hover:text-brand-aqua transition z-10"
      >
        <span className="material-icons">arrow_back</span>
        Volver a inicio
      </a>

      {/* Contenido */}
      <div className="relative z-10 w-full max-w-6xl">
        {/* Título */}
        <div className="text-center mb-12 text-white">
          <h1 className="text-3xl md:text-4xl font-extrabold">
            Selecciona tu tipo de registro
          </h1>
          <p className="text-white/80 mt-2">
            Escoge la opción que mejor se adapte a ti
          </p>
        </div>

        {/* Opciones */}
        <div className="grid gap-8 md:grid-cols-3">
          {opciones.map((op) => (
            <div
              key={op.tipo}
              onClick={() => navigate(`/registro/${op.tipo}`)}
              className={`${op.color} rounded-2xl shadow-xl p-10 flex flex-col items-center text-center cursor-pointer transform transition hover:scale-105 hover:shadow-2xl`}
            >
              {/* Icono */}
              <div className="w-20 h-20 flex items-center justify-center bg-white rounded-full shadow-md mb-6">
                <span className={`material-icons text-5xl ${op.iconColor}`}>
                  {op.icon}
                </span>
              </div>

              {/* Texto */}
              <h2 className="text-2xl font-bold text-brand-black mb-4">
                {op.titulo}
              </h2>
              <p className="text-brand-black/80">{op.descripcion}</p>
            </div>
          ))}
        </div>

        {/* Link a login */}
        <div className="text-center mt-10">
          <p className="text-white">
            ¿Ya tienes cuenta?{" "}
            <a
              href="/login"
              className="text-brand-aqua font-semibold hover:underline"
            >
              Inicia sesión aquí
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
