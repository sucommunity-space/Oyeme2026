import { useEffect, useState } from "react";
import { suscribirNewsletter } from "../services/newsletterService";

export default function CTA() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  // Estado del modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState("neutral"); // success | error | info | neutral

  // Cerrar modal con ESC
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") setModalOpen(false);
    }
    if (modalOpen) document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const openModal = (title, message, type = "neutral") => {
    setModalTitle(title);
    setModalMessage(message);
    setModalType(type);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    try {
      const data = await suscribirNewsletter(email);

      if (data.message.includes("Gracias por suscribirte")) {
        openModal("¡Suscripción exitosa! 🎉", data.message, "success");
      } else if (data.message.includes("Ya estabas suscrito")) {
        openModal("Ya estabas suscrito 🔄", data.message, "info");
      } else {
        openModal("Información", data.message, "neutral");
      }

      setEmail("");
    } catch (err) {
      openModal("Error ❌", err?.message ?? "No pudimos procesar tu suscripción.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Estilos según tipo usando la paleta Oyeme
  const modalStyles = {
    success: "bg-brand-teal hover:bg-brand-cocoa text-white",   // éxito
    error: "bg-brand-orange hover:bg-brand-cocoa text-white",   // error
    info: "bg-brand-aqua hover:bg-brand-cocoa text-brand-black", // info
    neutral: "bg-brand-peach hover:bg-brand-cocoa text-white", // neutral
  };

  const ringByType = {
    success: "ring-2 ring-brand-teal",
    error: "ring-2 ring-brand-orange",
    info: "ring-2 ring-brand-aqua",
    neutral: "ring-2 ring-brand-peach",
  }[modalType];

  return (
    <section id="cta" className="bg-brand-aqua py-20">
      <div className="container mx-auto text-center space-y-8 text-white">
        {/* Título */}
        <h2 className="text-3xl md:text-4xl font-extrabold">Agenda tu cita hoy</h2>
        <p className="text-lg max-w-2xl mx-auto">
          Promovemos la importancia de cuidarte a ti misma.  
          Si estás bien, puedes crecer.
        </p>

        {/* Formulario newsletter */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row justify-center gap-4 max-w-xl mx-auto"
        >
          <input
            type="email"
            placeholder="Tu correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 px-4 py-3 rounded-lg text-brand-black focus:outline-none focus:ring-2 focus:ring-brand-peach"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-brand-peach text-white font-semibold rounded-lg shadow-md hover:bg-white hover:text-brand-peach transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Enviando..." : "Suscribirme"}
          </button>
        </form>

        {/* Botones secundarios */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
          <a
            href="/registro"
            className="px-6 py-3 bg-white text-brand-aqua font-semibold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition-all duration-300"
          >
            Crear cuenta
          </a>
          <a
            href="/login"
            className="px-6 py-3 border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-brand-aqua transition-all duration-300"
          >
            Iniciar sesión
          </a>
        </div>
      </div>

      {/* Modal embebido */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setModalOpen(false)}
          />
          {/* Caja */}
          <div
            className={`relative bg-white rounded-2xl shadow-lg max-w-md w-[92%] mx-auto p-6 text-center ${ringByType}`}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold mb-3 text-brand-cocoa">{modalTitle}</h3>
            <p className="text-gray-700 mb-6">{modalMessage}</p>
            <button
              autoFocus
              onClick={() => setModalOpen(false)}
              className={`px-6 py-2 rounded-lg font-semibold transition-all ${modalStyles[modalType]}`}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
