import { useEffect, useState } from "react";
import {
  getApoderados,
  getApoderadoDetalle,
  getPacientes,
  getPacienteDetalle,
  getFacilitadores,
  getFacilitadorDetalle,
  getMentores,
  getMentorDetalle,
  getOperarios,
  getOperarioDetalle,
} from "../../services/plataforma/miembrosService";

export default function Miembros() {
  const tabs = [
    { key: "apoderados_pacientes", label: "Apoderados y Pacientes" },
    { key: "facilitadores", label: "Facilitadores" },
    { key: "mentores", label: "Mentores" },
    { key: "operarios", label: "Operarios" },
  ];

  const [activeTab, setActiveTab] = useState("apoderados_pacientes");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detalle, setDetalle] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const fetchData = async (tab, page = 1) => {
    setLoading(true);
    try {
      let result = [];
      if (tab === "apoderados_pacientes") {
        const [apo, pac] = await Promise.all([
          getApoderados({ page, per_page: 10 }),
          getPacientes({ page, per_page: 10 }),
        ]);
        result = [
          ...(apo.data || []).map((a) => ({ ...a, tipo: "Apoderado" })),
          ...(pac.data || []).map((p) => ({ ...p, tipo: "Paciente" })),
        ];
      } else if (tab === "facilitadores") {
        const res = await getFacilitadores({ page, per_page: 10 });
        result = (res.data || []).map((f) => ({ ...f, tipo: "Facilitador" }));
      } else if (tab === "mentores") {
        const res = await getMentores({ page, per_page: 10 });
        result = (res.data || []).map((m) => ({ ...m, tipo: "Mentor" }));
      } else if (tab === "operarios") {
        const res = await getOperarios({ page, per_page: 10 });
        result = (res.data || []).map((o) => ({ ...o, tipo: "Operario" }));
      }
      setData(result);
    } catch (err) {
      console.error("Error cargando miembros:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(activeTab, 1);
  }, [activeTab]);

  const handleVerMas = async (item) => {
    try {
      let detalleData = null;
      if (item.tipo === "Apoderado")
        detalleData = await getApoderadoDetalle(item.id);
      else if (item.tipo === "Paciente")
        detalleData = await getPacienteDetalle(item.id);
      else if (item.tipo === "Facilitador")
        detalleData = await getFacilitadorDetalle(item.id);
      else if (item.tipo === "Mentor")
        detalleData = await getMentorDetalle(item.id);
      else if (item.tipo === "Operario")
        detalleData = await getOperarioDetalle(item.id);

      setDetalle({ ...detalleData, tipo: item.tipo });
      setShowModal(true);
    } catch (err) {
      console.error("Error cargando detalle:", err);
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto font-sans">
      <h2 className="text-2xl md:text-3xl font-bold text-center mb-6 text-brand-cocoa">
        Miembros de la Plataforma
      </h2>

      {/* Tabs */}
      <div className="flex flex-wrap justify-center gap-2 mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2 rounded-2xl font-semibold shadow-soft transition ${
              activeTab === t.key
                ? "bg-brand-teal text-white"
                : "bg-gray-200 text-brand-cocoa hover:bg-brand-aqua/50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tabla */}
      {loading ? (
        <p className="text-center text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border rounded-lg shadow-soft text-sm md:text-base">
            <thead>
              <tr className="bg-brand-aqua/50 text-brand-cocoa">
                <th className="p-2 md:p-3 border">Nombre</th>
                <th className="p-2 md:p-3 border">Apellido Paterno</th>
                <th className="p-2 md:p-3 border">Apellido Materno</th>
                <th className="p-2 md:p-3 border">Email</th>
                <th className="p-2 md:p-3 border">Teléfono</th>
                <th className="p-2 md:p-3 border">Tipo</th>
                <th className="p-2 md:p-3 border">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m) => (
                <tr
                  key={`${m.tipo}-${m.id}`}
                  className="hover:bg-brand-aqua/20 transition"
                >
                  <td className="border p-2">{m.nombre}</td>
                  <td className="border p-2">{m.ape_paterno}</td>
                  <td className="border p-2">{m.ape_materno}</td>
                  <td className="border p-2">{m.email}</td>
                  <td className="border p-2">{m.telefono}</td>
                  <td className="border p-2 text-center">{m.tipo}</td>
                  <td className="border p-2 text-center">
                    <button
                      className="text-brand-teal font-semibold hover:underline"
                      onClick={() => handleVerMas(m)}
                    >
                      Ver más
                    </button>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td className="p-3 text-center" colSpan={7}>
                    Sin registros
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de detalle */}
      {showModal && detalle && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-2">
          <div className="bg-white rounded-2xl p-6 shadow-soft max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-6 text-brand-cocoa">
              Detalle {detalle.tipo}
            </h3>

            {/* Datos principales */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-brand-orange mb-3">
                Datos principales
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(detalle)
                  .filter(([k]) => k !== "extra")
                  .map(([k, v]) => (
                    <div
                      key={k}
                      className="bg-gray-50 p-3 rounded shadow-inner"
                    >
                      <p className="text-xs text-gray-600 uppercase">{k}</p>
                      <p className="text-sm font-semibold text-brand-cocoa">
                        {String(v ?? "-")}
                      </p>
                    </div>
                  ))}
              </div>
            </div>

            {/* Datos extra */}
            {detalle.extra && (
              <div>
                <h4 className="text-lg font-semibold text-brand-orange mb-3">
                  Datos adicionales
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(detalle.extra).map(([k, v]) => (
                    <div
                      key={k}
                      className="bg-gray-50 p-3 rounded shadow-inner"
                    >
                      <p className="text-xs text-gray-600 uppercase">{k}</p>
                      <p className="text-sm font-semibold text-brand-cocoa">
                        {String(v ?? "-")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-right mt-6">
              <button
                className="bg-brand-teal hover:bg-brand-orange text-white px-6 py-2 rounded-2xl shadow-soft"
                onClick={() => setShowModal(false)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
