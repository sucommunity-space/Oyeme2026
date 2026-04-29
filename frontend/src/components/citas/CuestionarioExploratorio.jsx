import { useEffect, useState } from "react";
import { getCuestionario, saveCuestionario } from "../../services/citas/cuestionarioService";

export default function CuestionarioExploratorio() {
  const [cuestionario, setCuestionario] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [validationError, setValidationError] = useState("");
  const [showModal, setShowModal] = useState(false); // 🔹 Modal de éxito

  // 🔹 Paginación
  const [page, setPage] = useState(1);
  const preguntasPorPagina = 5;

  useEffect(() => {
    setLoading(true);
    getCuestionario()
      .then((data) => {
        if (data) {
          setCuestionario(data);
          setForm(data);
        }
      })
      .catch((err) => {
        if (err?.response?.status === 404) {
          setCuestionario(null);
        } else {
          setErrorMsg("Error cargando cuestionario");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setValidationError("");
  };

  const handleNext = () => {
    const start = (page - 1) * preguntasPorPagina;
    const visibles = preguntas.slice(start, start + preguntasPorPagina);
    for (let pregunta of visibles) {
      if (!form[pregunta.props.name]) {
        setValidationError("⚠️ Debes completar todas las respuestas antes de continuar.");
        return;
      }
    }
    setPage((p) => p + 1);
  };

  const handleSave = () => {
    const start = (page - 1) * preguntasPorPagina;
    const visibles = preguntas.slice(start, start + preguntasPorPagina);
    for (let pregunta of visibles) {
      if (!form[pregunta.props.name]) {
        setValidationError("⚠️ Debes completar todas las respuestas antes de guardar.");
        return;
      }
    }

    setSaving(true);
    saveCuestionario(form)
      .then((res) => {
        setCuestionario(res.data);
        setShowModal(true); // 🔹 Mostrar modal en vez de alert
      })
      .catch((err) => {
        console.error("Error guardando cuestionario:", err);
        setErrorMsg(err.response?.data?.message || "Error al guardar.");
      })
      .finally(() => setSaving(false));
  };

  if (loading) return <p className="text-gray-500 text-center">Cargando cuestionario...</p>;

  // ================================
  // MODO LECTURA
  // ================================
  if (cuestionario) {
    return (
      <div className="p-8 bg-white rounded-2xl shadow-soft max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold mb-2 text-brand-cocoa text-center">
          Tus respuestas del Cuestionario Exploratorio
        </h2>
        <p className="text-sm text-gray-600 text-center mb-6">
          Este cuestionario tenía 20 preguntas
        </p>
        <div className="space-y-4">
          {Object.entries(cuestionario).map(([campo, valor]) => {
            if (["id", "paciente_id", "created_at", "updated_at"].includes(campo)) return null;
            return (
              <div key={campo} className="border-b pb-2 border-gray-300">
                <p className="font-medium text-brand-cocoa capitalize">{formatearCampo(campo)}:</p>
                <p className="text-gray-700">{valor || "No respondido"}</p>
              </div>
            );
          })}
        </div>

        {/* Modal de éxito */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-lg p-6 max-w-sm text-center">
              <h3 className="text-xl font-bold text-brand-teal mb-2">
                ✅ Cuestionario guardado
              </h3>
              <p className="text-gray-600 mb-4">
                Tus respuestas han sido registradas con éxito.
              </p>
              <button
                onClick={() => setShowModal(false)}
                className="bg-brand-peach hover:bg-brand-orange text-white px-4 py-2 rounded-lg shadow"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================================
  // MODO FORMULARIO
  // ================================
  const preguntas = [
    <PreguntaTexto label="1. ¿Cómo te sientes?" name="p1_como_te_sientes" value={form.p1_como_te_sientes} onChange={handleChange} />,
    <PreguntaSelect label="2. ¿Evitas algunas comidas?" name="p2_evitas_comidas" value={form.p2_evitas_comidas} onChange={handleChange} opciones={["Sí","No"]} />,
    <PreguntaTexto label="¿Cuáles evitas?" name="p2_cuales_evitas" value={form.p2_cuales_evitas} onChange={handleChange} />,
    <PreguntaSelect label="3. ¿Sueles comer...?" name="p3_sueles_comer" value={form.p3_sueles_comer} onChange={handleChange} opciones={["Sola","Acompañada","Depende del día"]} />,
    <PreguntaSelect label="4. ¿Sientes culpa después de comer?" name="p4_culpa_despues_comer" value={form.p4_culpa_despues_comer} onChange={handleChange} opciones={["Nunca","A veces","Casi siempre","Siempre"]} />,
    <PreguntaTexto label="5. ¿Qué ves en el espejo?" name="p5_espejo" value={form.p5_espejo} onChange={handleChange} />,
    <PreguntaSelect label="6. ¿Te comparas con otras chicas?" name="p6_comparacion_chicas" value={form.p6_comparacion_chicas} onChange={handleChange} opciones={["Nunca","Algunas veces","Muchas veces","Siempre"]} />,
    <PreguntaSelect label="7. ¿Cambiarías algo de ti?" name="p7_cambiar_algo" value={form.p7_cambiar_algo} onChange={handleChange} opciones={["Sí","No"]} />,
    <PreguntaTexto label="¿Qué cambiarías?" name="p7_que_cambiarias" value={form.p7_que_cambiarias} onChange={handleChange} />,
    <PreguntaTexto label="8. ¿Cuál es tu parte favorita de ti misma?" name="p8_parte_favorita" value={form.p8_parte_favorita} onChange={handleChange} />,
    <PreguntaSelect label="9. ¿Cuántas veces comes al día?" name="p9_veces_comes" value={form.p9_veces_comes} onChange={handleChange} opciones={["1","2","3","Más de 3"]} />,
    <PreguntaSelect label="10. ¿Haces ejercicio para compensar lo que comes?" name="p10_ejercicio_compensar" value={form.p10_ejercicio_compensar} onChange={handleChange} opciones={["Nunca","Algunas veces","Muchas veces","Siempre"]} />,
    <PreguntaSelect label="11. ¿Tienes horarios de comida fijos?" name="p11_horarios_comida" value={form.p11_horarios_comida} onChange={handleChange} opciones={["Sí","No","Depende del día"]} />,
    <PreguntaSelect label="12. ¿Sueles saltarte comidas?" name="p12_saltar_comidas" value={form.p12_saltar_comidas} onChange={handleChange} opciones={["Nunca","Algunas veces","Muchas veces","Siempre"]} />,
    <PreguntaTexto label="13. ¿Cómo describirías tu estado de ánimo?" name="p13_estado_animo" value={form.p13_estado_animo} onChange={handleChange} />,
    <PreguntaSelect label="14. ¿Tu estado de ánimo afecta cómo comes?" name="p14_estado_animo_comida" value={form.p14_estado_animo_comida} onChange={handleChange} opciones={["Nunca","A veces","Casi siempre","Siempre"]} />,
    <PreguntaSelect label="15. ¿Sientes presión familiar sobre tu forma de comer?" name="p15_presion_familiar" value={form.p15_presion_familiar} onChange={handleChange} opciones={["Sí","No","A veces"]} />,
    <PreguntaTexto label="16. ¿Qué cosas te hacen sentir tranquila o feliz?" name="p16_tranquilidad_felicidad" value={form.p16_tranquilidad_felicidad} onChange={handleChange} />,
    <PreguntaTexto label="17. ¿Con quién hablas cuando te sientes mal?" name="p17_con_quien_hablas" value={form.p17_con_quien_hablas} onChange={handleChange} />,
    <PreguntaSelect label="18. ¿Tu familia entiende lo que sientes?" name="p18_familia_entendimiento" value={form.p18_familia_entendimiento} onChange={handleChange} opciones={["Sí","No","A veces"]} />,
    <PreguntaSelect label="19. ¿Tus amigos entienden lo que sientes?" name="p19_amigos_entendimiento" value={form.p19_amigos_entendimiento} onChange={handleChange} opciones={["Sí","No","Algunos sí, otros no"]} />,
    <PreguntaSelect label="20. ¿Quieres recibir apoyo?" name="p20_quiere_apoyo" value={form.p20_quiere_apoyo} onChange={handleChange} opciones={["Sí","No","No estoy segura"]} />,
  ];

  const start = (page - 1) * preguntasPorPagina;
  const visibles = preguntas.slice(start, start + preguntasPorPagina);
  const totalPaginas = Math.ceil(preguntas.length / preguntasPorPagina);

  return (
    <div className="p-8 bg-white rounded-2xl shadow-soft max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-brand-cocoa text-center mb-1">
        Cuestionario Exploratorio
      </h2>
      <p className="text-sm text-gray-600 text-center mb-6">
        Este cuestionario tiene 20 preguntas
      </p>

      {/* Barra de progreso */}
      <div className="w-full bg-gray-300 rounded-full h-2 mb-6">
        <div
          className="bg-brand-teal h-2 rounded-full transition-all duration-500"
          style={{ width: `${(page / totalPaginas) * 100}%` }}
        ></div>
      </div>

      <form className="space-y-6 transition-all duration-500 ease-in-out">
        {visibles}

        {validationError && (
          <p className="text-red-600 text-sm font-medium flex items-center gap-1">
            {validationError}
          </p>
        )}

        <div className="flex justify-between pt-6">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="bg-brand-peach hover:bg-brand-orange text-white font-semibold px-5 py-2 rounded-lg shadow transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Atrás
          </button>
          {page < totalPaginas ? (
            <button
              type="button"
              onClick={handleNext}
              className="bg-brand-teal hover:bg-brand-orange text-white font-semibold px-5 py-2 rounded-lg shadow transition"
            >
              Siguiente
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="bg-brand-teal hover:bg-brand-orange text-white font-semibold px-6 py-2 rounded-lg shadow transition disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar cuestionario"}
            </button>
          )}
        </div>

        <p className="text-center text-sm text-gray-600 mt-4">
          Página {page} de {totalPaginas}
        </p>
      </form>

      {/* Modal de éxito */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-sm text-center">
            <h3 className="text-xl font-bold text-brand-teal mb-2">
              ✅ Cuestionario guardado
            </h3>
            <p className="text-gray-600 mb-4">
              Tus respuestas han sido registradas con éxito.
            </p>
            <button
              onClick={() => setShowModal(false)}
              className="bg-brand-peach hover:bg-brand-orange text-white px-4 py-2 rounded-lg shadow"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================
   Subcomponentes
================================ */
function PreguntaTexto({ label, name, value, onChange }) {
  return (
    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-brand-teal">
      <label className="block font-medium text-brand-cocoa">{label}</label>
      <textarea
        name={name}
        value={value || ""}
        onChange={onChange}
        className="w-full border border-gray-300 rounded-lg p-2 mt-1 focus:ring-2 focus:ring-brand-teal"
      />
    </div>
  );
}

function PreguntaSelect({ label, name, value, onChange, opciones }) {
  return (
    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-brand-orange">
      <label className="block font-medium text-brand-cocoa">{label}</label>
      <select
        name={name}
        value={value || ""}
        onChange={onChange}
        className="w-full border border-gray-300 rounded-lg p-2 mt-1 focus:ring-2 focus:ring-brand-teal"
      >
        <option value="">Seleccione...</option>
        {opciones.map((op) => (
          <option key={op} value={op}>
            {op}
          </option>
        ))}
      </select>
    </div>
  );
}

function formatearCampo(campo) {
  return campo.replace(/_/g, " ");
}
