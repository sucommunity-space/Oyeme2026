import { useEffect, useState } from "react";
import {
  getUsuarios,
  createUsuario,
  updateUsuario,
  deleteUsuario,
  getRoles,
} from "../../services/sistemas/userService";

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [meta, setMeta] = useState({ page: 1, per_page: 10, total: 0 });
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [filtroNombre, setFiltroNombre] = useState("");
  const [filtroApellido, setFiltroApellido] = useState("");

  // modal state
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);

  const [form, setForm] = useState({
    id: null,
    rol_id: "",
    nombre: "",
    ape_paterno: "",
    ape_materno: "",
    telefono: "",
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
    estado: 1,
  });

  const fetchData = async (page = 1) => {
    setLoading(true);
    try {
      const [rolesData, usersData] = await Promise.all([
        roles.length ? Promise.resolve(roles) : getRoles(),
        getUsuarios({
          page,
          per_page: meta.per_page,
          nombre: filtroNombre || undefined,
          ape_paterno: filtroApellido || undefined,
          ape_materno: filtroApellido || undefined,
        }),
      ]);
      if (!roles.length) setRoles(rolesData);
      setUsuarios(usersData.data || []);
      setMeta({
        page: usersData.current_page,
        per_page: usersData.per_page,
        total: usersData.total,
      });
    } catch (err) {
      console.error("Error cargando datos:", err);
      setErrorMsg(err?.response?.data?.message || "No se pudieron cargar los datos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () =>
    setForm({
      id: null,
      rol_id: "",
      nombre: "",
      ape_paterno: "",
      ape_materno: "",
      telefono: "",
      name: "",
      email: "",
      password: "",
      password_confirmation: "",
      estado: 1,
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    const payload = {
      rol_id: form.rol_id || null,
      nombre: form.nombre,
      ape_paterno: form.ape_paterno || null,
      ape_materno: form.ape_materno || null,
      telefono: form.telefono || null,
      name: form.name,
      email: form.email,
      estado: Number(form.estado),
    };

    try {
      if (form.id) {
        if (form.password) {
          payload.password = form.password;
          payload.password_confirmation = form.password_confirmation;
        }
        await updateUsuario(form.id, payload);
      } else {
        payload.password = form.password;
        payload.password_confirmation = form.password_confirmation;
        await createUsuario(payload);
      }
      await fetchData(meta.page);
      resetForm();
      setShowModal(false);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Error al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (u) => {
    setForm({
      id: u.id,
      rol_id: u.rol_id ?? "",
      nombre: u.nombre ?? "",
      ape_paterno: u.ape_paterno ?? "",
      ape_materno: u.ape_materno ?? "",
      telefono: u.telefono ?? "",
      name: u.name ?? "",
      email: u.email ?? "",
      password: "",
      password_confirmation: "",
      estado: u.estado ?? 1,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    try {
      await deleteUsuario(id);
      await fetchData(meta.page);
      setShowDeleteModal(false);
      setUsuarioSeleccionado(null);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Error al eliminar.");
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto font-sans">
      <h2 className="text-2xl md:text-3xl font-bold text-center mb-6 text-brand-cocoa">
        Gestión de Usuarios
      </h2>

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <input
          className="border rounded px-3 py-2 shadow-soft w-full"
          placeholder="Filtrar por Nombre"
          value={filtroNombre}
          onChange={(e) => setFiltroNombre(e.target.value)}
        />
        <input
          className="border rounded px-3 py-2 shadow-soft w-full"
          placeholder="Filtrar por Apellido"
          value={filtroApellido}
          onChange={(e) => setFiltroApellido(e.target.value)}
        />
        <button
          className="bg-brand-teal hover:bg-brand-orange text-white px-4 py-2 rounded-2xl shadow-soft w-full md:w-auto"
          onClick={() => fetchData(1)}
        >
          Aplicar filtros
        </button>
      </div>

      {errorMsg && <div className="text-red-600 text-center mb-4">{errorMsg}</div>}

      {/* Botón nuevo usuario */}
      <div className="text-right mb-4">
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="bg-brand-orange hover:bg-brand-teal text-white font-semibold px-6 py-2 rounded-2xl shadow-soft w-full md:w-auto"
        >
          + Nuevo Usuario
        </button>
      </div>

      {/* Tabla */}
      {loading ? (
        <p className="text-center text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border rounded-lg shadow-soft text-sm md:text-base">
            <thead>
              <tr className="bg-brand-aqua/50 text-brand-cocoa">
                <th className="p-2 md:p-3 border">ID</th>
                <th className="p-2 md:p-3 border">Nombre</th>
                <th className="p-2 md:p-3 border">Email</th>
                <th className="p-2 md:p-3 border">Rol</th>
                <th className="p-2 md:p-3 border">Estado</th>
                <th className="p-2 md:p-3 border">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} className="hover:bg-brand-aqua/20 transition">
                  <td className="border p-2 text-center">{u.id}</td>
                  <td className="border p-2">
                    {u.nombre} {u.ape_paterno} {u.ape_materno}
                  </td>
                  <td className="border p-2">{u.email}</td>
                  <td className="border p-2">
                    {roles.find((r) => r.id === u.rol_id)?.nombre || u.rol_id}
                  </td>
                  <td className="border p-2 text-center">
                    <span
                      className={`px-2 py-1 rounded text-white text-xs ${
                        u.estado ? "bg-brand-teal" : "bg-brand-orange"
                      }`}
                    >
                      {u.estado ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="border p-2 text-center">
                    <button
                      className="mr-2 text-brand-teal font-semibold hover:underline"
                      onClick={() => handleEdit(u)}
                    >
                      Editar
                    </button>
                    <button
                      className="text-brand-orange font-semibold hover:underline"
                      onClick={() => {
                        setUsuarioSeleccionado(u);
                        setShowDeleteModal(true);
                      }}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
              {usuarios.length === 0 && (
                <tr>
                  <td className="p-3 text-center" colSpan={6}>
                    Sin registros
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Crear/Editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-2">
          <div className="bg-white rounded-2xl p-6 shadow-soft max-w-2xl w-full">
            <h3 className="text-xl font-bold mb-4 text-brand-cocoa">
              {form.id ? "Editar Usuario" : "Nuevo Usuario"}
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                className="border p-2 rounded shadow-soft"
                value={form.rol_id}
                onChange={(e) => setForm({ ...form, rol_id: e.target.value })}
                required
              >
                <option value="">-- Selecciona Rol --</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre}
                  </option>
                ))}
              </select>
              <input className="border p-2 rounded shadow-soft" placeholder="Nombre" value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
              <input className="border p-2 rounded shadow-soft" placeholder="Apellido Paterno" value={form.ape_paterno}
                onChange={(e) => setForm({ ...form, ape_paterno: e.target.value })} />
              <input className="border p-2 rounded shadow-soft" placeholder="Apellido Materno" value={form.ape_materno}
                onChange={(e) => setForm({ ...form, ape_materno: e.target.value })} />
              <input className="border p-2 rounded shadow-soft" placeholder="Teléfono" value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
              <input className="border p-2 rounded shadow-soft" placeholder="Username" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="border p-2 rounded shadow-soft" placeholder="Email" type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              <input className="border p-2 rounded shadow-soft" placeholder="Password" type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={!form.id} />
              <input className="border p-2 rounded shadow-soft" placeholder="Confirmar Password" type="password"
                value={form.password_confirmation}
                onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                required={!form.id} />
              <select
                className="border p-2 rounded shadow-soft"
                value={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.value })}
              >
                <option value={1}>Activo</option>
                <option value={0}>Inactivo</option>
              </select>
              <div className="md:col-span-2 text-right mt-4">
                <button
                  type="button"
                  className="bg-gray-300 hover:bg-gray-400 text-black px-4 py-2 rounded-2xl mr-2 w-full md:w-auto"
                  onClick={() => {
                    resetForm();
                    setShowModal(false);
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-brand-teal hover:bg-brand-orange text-white px-6 py-2 rounded-2xl shadow-soft disabled:opacity-50 w-full md:w-auto"
                >
                  {saving ? "Guardando..." : form.id ? "Actualizar" : "Crear"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Eliminar */}
      {showDeleteModal && usuarioSeleccionado && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-2">
          <div className="bg-white rounded-2xl p-6 shadow-soft max-w-sm w-full text-center">
            <h3 className="text-lg font-bold text-brand-cocoa mb-4">¿Eliminar usuario?</h3>
            <p className="text-gray-600 mb-6">
              Estás a punto de eliminar a{" "}
              <span className="font-semibold">
                {usuarioSeleccionado.nombre} {usuarioSeleccionado.ape_paterno}
              </span>.
            </p>
            <div className="flex flex-col md:flex-row justify-center gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="bg-gray-300 hover:bg-gray-400 px-4 py-2 rounded-2xl w-full md:w-auto"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(usuarioSeleccionado.id)}
                className="bg-brand-orange hover:bg-brand-teal text-white px-5 py-2 rounded-2xl shadow-soft w-full md:w-auto"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
