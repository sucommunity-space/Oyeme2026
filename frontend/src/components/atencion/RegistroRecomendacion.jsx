import { useEffect, useState } from "react";
import {
  getBeneficiariosRecomendacion,
  getRecomendaciones,
  saveRecomendacion,
  uploadArchivosRecomendacion,
} from "../../services/atencion/recomendacionService";

export default function RegistroRecomendacion() {
  const [beneficiarios, setBeneficiarios] = useState({
    apoderados: [],
    pacientes: [],
  });
  const [recomendaciones, setRecomendaciones] = useState([]);
  const [form, setForm] = useState({
    paciente_id: "",
    apoderado_id: "",
    titulo: "",
    descripcion: "",
  });
  const [archivos, setArchivos] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([getBeneficiariosRecomendacion(), getRecomendaciones()])
      .then(([b, r]) => {
        setBeneficiarios(b);
        setRecomendaciones(r);
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg("Error al cargar datos.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // regla: si selecciona paciente, limpiar apoderado y viceversa
    if (name === "paciente_id") {
      setForm((f) => ({ ...f, paciente_id: value, apoderado_id: "" }));
    } else if (name === "apoderado_id") {
      setForm((f) => ({ ...f, apoderado_id: value, paciente_id: "" }));
    } else {
      setForm((f) => ({ ...f, [name]: value }));
    }
  };

  const handleFileChange = (e) => {
    setArchivos(Array.from(e.target.files));
  };

  const handleSave = () => {
    setSaving(true);
    saveRecomendacion(form)
      .then(async (nueva) => {
        // si hay archivos, subirlos
        if (archivos.length > 0) {
          await uploadArchivosRecomendacion(nueva.id, archivos);
        }
        setRecomendaciones((prev) => [nueva, ...prev]);
        alert("Recomendación registrada correctamente");
        setForm({ paciente_id: "", apoderado_id: "", titulo: "", descripcion: "" });
        setArchivos([]);
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg(err.response?.data?.message || "Error al guardar");
      })
      .finally(() => setSaving(false));
  };

  if (loading) return <p className="text-center">Cargando...</p>;

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-xl font-bold">Registrar Recomendación</h2>

      {errorMsg && <div className="text-red-500">{errorMsg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Select de apoderados */}
        <div>
          <label className="block font-medium mb-1">Apoderado</label>
          <select
            name="apoderado_id"
            value={form.apoderado_id}
            onChange={handleChange}
            className="w-full border rounded-lg p-2"
          >
            <option value="">-- Seleccionar --</option>
            {beneficiarios.apoderados.map((a) => (
              <option key={a.id} value={a.id}>
                {a.usuario?.nombre} {a.usuario?.ape_paterno} {a.usuario?.ape_materno}
              </option>
            ))}
          </select>
        </div>

        {/* Select de pacientes */}
        <div>
          <label className="block font-medium mb-1">Paciente</label>
          <select
            name="paciente_id"
            value={form.paciente_id}
            onChange={handleChange}
            className="w-full border rounded-lg p-2"
          >
            <option value="">-- Seleccionar --</option>
            {beneficiarios.pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} {p.apellido_paterno} {p.apellido_materno}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2">
          <label className="block font-medium mb-1">Título</label>
          <input
            type="text"
            name="titulo"
            value={form.titulo}
            onChange={handleChange}
            className="w-full border rounded-lg p-2"
          />
        </div>

        <div className="col-span-2">
          <label className="block font-medium mb-1">Descripción</label>
          <textarea
            name="descripcion"
            value={form.descripcion}
            onChange={handleChange}
            className="w-full border rounded-lg p-2"
          />
        </div>

        <div className="col-span-2">
          <label className="block font-medium mb-1">Archivos (opcional)</label>
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            className="w-full"
          />
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
      >
        {saving ? "Guardando..." : "Guardar"}
      </button>

      {/* Listado de recomendaciones */}
      <div>
        <h3 className="text-lg font-semibold mt-6 mb-2">Mis Recomendaciones</h3>
        <ul className="space-y-2">
          {recomendaciones.map((r) => (
            <li key={r.id} className="border rounded-lg p-3 bg-white shadow-sm">
              <p className="font-bold">{r.titulo}</p>
              <p className="text-sm">{r.descripcion}</p>
              <p className="text-xs text-gray-600">
                Paciente: {r.paciente?.nombre || "-"} / Apoderado:{" "}
                {r.apoderado?.usuario?.nombre || "-"}
              </p>
              {r.archivos?.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm font-semibold">Archivos:</p>
                  <ul className="list-disc list-inside text-sm">
                    {r.archivos.map((a) => (
                      <li key={a.id}>
                        <a
                          href={`/storage/${a.path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {a.nombre_original}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
