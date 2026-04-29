import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getOpcionesStaff,
  getAsignacionStaff,
  saveAsignacionStaff,
} from "../../services/citas/staffService";

export default function SeleccionStaff() {
  const navigate = useNavigate();

  const [opciones, setOpciones] = useState({});
  const [asignacion, setAsignacion] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [yaAsignado, setYaAsignado] = useState(false);
  const [requiereTest, setRequiereTest] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([getOpcionesStaff(), getAsignacionStaff()])
      .then(([opc, asign]) => {
        setOpciones(opc || {});
        setAsignacion(asign || {});
        setYaAsignado(Object.values(asign || {}).some((v) => v));
      })
      .catch((err) => {
        console.error("Error cargando datos de staff:", err);
        const status = err?.response?.status;
        const msg = err?.response?.data?.message;

        // si da 403 en la carga, mostramos modal
        if (status === 403) {
          setRequiereTest(true);
        }
        setErrorMsg(msg || "No se pudieron cargar las opciones de staff.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = (categoria, usuarioId) => {
    if (yaAsignado) return;
    setAsignacion((prev) => ({
      ...prev,
      [categoria]: usuarioId || null,
    }));
  };

  const handleSave = () => {
    const tieneSeleccion = Object.values(asignacion).some((v) => v);
    if (!tieneSeleccion) {
      setErrorMsg("Debe seleccionar al menos un miembro de staff.");
      return;
    }

    setErrorMsg("");
    setSaving(true);

    saveAsignacionStaff(asignacion)
      .then(() => {
        setYaAsignado(true);
      })
      .catch((err) => {
        console.error("Error guardando staff:", err);

        const status = err?.response?.status;
        if (status === 403) {
          setRequiereTest(true);
          return;
        }

        setErrorMsg(err.response?.data?.message || "Error al guardar.");
      })
      .finally(() => setSaving(false));
  };

  if (loading) return <p className="text-center text-gray-500">Cargando...</p>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h2 className="text-3xl font-bold text-brand-cocoa text-center mb-6">
        Selecciona tu Staff
      </h2>

      {yaAsignado && (
        <p className="text-brand-teal font-semibold text-center mb-4">
          ✅ Este es tu staff asignado. No puedes cambiarlo.
        </p>
      )}

      {errorMsg && (
        <div className="text-red-600 text-center mb-4">{errorMsg}</div>
      )}

      {/*Modal cuando falta test */}
      {requiereTest && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md text-center">
            <span className="material-icons text-brand-orange text-5xl mb-3">
              warning
            </span>
            <h3 className="text-xl font-bold text-brand-orange mb-3">
              Acción requerida
            </h3>
            <p className="text-gray-700 mb-4">
              Debes completar el test psicológico antes de seleccionar tu staff.
            </p>
            <button
              onClick={() => navigate("/citas/test")}
              className="bg-brand-teal hover:bg-brand-orange text-white px-5 py-2 rounded-lg shadow"
            >
              Ir al Test
            </button>
          </div>
        </div>
      )}

      {Object.keys(opciones).map((categoria) => {
        const usuariosMostrar = yaAsignado
          ? opciones[categoria]?.filter(
              (u) => u.id === parseInt(asignacion[categoria])
            )
          : opciones[categoria];

        return (
          <div key={categoria} className="mb-10">
            <h3 className="text-lg font-semibold text-brand-orange mb-3">
              {categoria}
            </h3>
            <div className="flex flex-wrap gap-4">
              {usuariosMostrar?.map((usuario) => {
                const seleccionado = asignacion[categoria] == usuario.id;
                return (
                  <div
                    key={usuario.id}
                    onClick={() => handleSelect(categoria, usuario.id)}
                    className={`relative cursor-pointer w-44 p-3 rounded-xl shadow-sm transition-all ${
                      seleccionado
                        ? "border-2 border-brand-teal bg-brand-aqua/20"
                        : "border border-gray-300 bg-white hover:shadow-md"
                    } ${yaAsignado ? "cursor-not-allowed opacity-70" : ""}`}
                  >
                    {usuario.foto_perfil ? (
                      <img
                        src={usuario.foto_perfil}
                        alt="Foto perfil"
                        className="w-16 h-16 rounded-full object-cover mx-auto mb-2"
                      />
                    ) : (
                      <div className="w-16 h-16 mx-auto mb-2 flex items-center justify-center rounded-full bg-brand-peach text-white">
                        <span className="material-icons text-3xl">person</span>
                      </div>
                    )}
                    <p className="text-center font-semibold text-brand-cocoa text-sm truncate">
                      {usuario.nombre} {usuario.ape_paterno}
                    </p>
                    {usuario.email && (
                      <p className="text-center text-xs text-gray-600 mt-1 truncate">
                        {usuario.email}
                      </p>
                    )}
                    {seleccionado && (
                      <span className="absolute top-2 right-2 material-icons text-brand-teal">
                        done
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {!yaAsignado && (
        <div className="text-center mt-6">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-brand-teal hover:bg-brand-orange text-white font-semibold px-6 py-2 rounded-lg shadow disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Guardar Selección"}
          </button>
        </div>
      )}
    </div>
  );
}
