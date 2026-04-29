import { useEffect, useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import apiClient from "../../apiClient";
import PerfilCard from "./PerfilCard"; // Importamos el componente PerfilCard

// Colores definidos según especificación
const colors = {
  aqua: "#9DDDD5",
  peach: "#FEA486",
  white: "#FFFFFF",
  black: "#000000",
  cocoa: "#423532",
  teal: "#4ABEA6",
  orange: "#D15E37"
};

export default function Perfil() {
  const { user, loading, updateUser } = useAuth();
  const [mensaje, setMensaje] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmMessage, setConfirmMessage] = useState("");
  const [nextAllowedEdit, setNextAllowedEdit] = useState(null);
  const [showBlockedMessage, setShowBlockedMessage] = useState(false);
  const fileInputRef = useRef(null);

  const [profileData, setProfileData] = useState({
    nombre: "",
    ape_paterno: "",
    ape_materno: "",
    telefono: "",
    email: ""
  });

  const [passwordData, setPasswordData] = useState({
    actual: "",
    nueva: "",
    confirmar: "",
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        nombre: user.nombre || "",
        ape_paterno: user.ape_paterno || "",
        ape_materno: user.ape_materno || "",
        telefono: user.telefono || "",
        email: user.email || ""
      });
    }
  }, [user]);

  // Obtener información de cuando se puede editar
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const res = await apiClient.get("/api/user/me");
        setNextAllowedEdit(res.data.next_allowed_edit);
        
        // Mostrar mensaje si la edición está bloqueada
        if (res.data.next_allowed_edit && new Date(res.data.next_allowed_edit) > new Date()) {
          setShowBlockedMessage(true);
          const timer = setTimeout(() => {
            setShowBlockedMessage(false);
          }, 5000);
          return () => clearTimeout(timer);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    if (user) {
      fetchUserData();
    }
  }, [user]);

  // Verificar si la edición está bloqueada
  const isBlocked = nextAllowedEdit && new Date(nextAllowedEdit) > new Date();

  // Función para mostrar mensajes temporales
  const mostrarMensajeTemporal = (msg) => {
    setMensaje(msg);
    setTimeout(() => {
      setMensaje("");
    }, 2000);
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  // Función para mostrar confirmación personalizada
  const showConfirmation = (message, action) => {
    setConfirmMessage(message);
    setConfirmAction(() => action);
    setShowConfirmModal(true);
  };

  // Guardar cambios del perfil
  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();
      Object.keys(profileData).forEach(key => {
        if (profileData[key] !== user[key]) {
          formData.append(key, profileData[key]);
        }
      });
      formData.append("_method", "PUT");

      const res = await apiClient.post("/api/user/update", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      mostrarMensajeTemporal("✅ Perfil actualizado correctamente");
      setIsEditing(false);

      if (updateUser) {
        updateUser({
          ...res.data.user,
          foto_perfil_url: res.data.user.foto_perfil
            ? `${import.meta.env.VITE_API_URL}/storage/${res.data.user.foto_perfil}?t=${Date.now()}`
            : null
        });
      }

      // Actualizar la fecha de próxima edición permitida
      if (res.data.next_allowed_edit) {
        setNextAllowedEdit(res.data.next_allowed_edit);
      }
    } catch (error) {
      console.error(error);
      mostrarMensajeTemporal(error.response?.data?.message || "❌ Error al actualizar el perfil");
    }
  };

  // Cambiar contraseña
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (passwordData.nueva !== passwordData.confirmar) {
      mostrarMensajeTemporal("❌ La nueva contraseña y la confirmación no coinciden");
      return;
    }

    try {
      const payload = {
        actual: passwordData.actual,
        nueva: passwordData.nueva,
        nueva_confirmation: passwordData.confirmar,
      };

      await apiClient.put("/api/user/password", payload);

      mostrarMensajeTemporal("✅ Contraseña actualizada correctamente");
      setPasswordData({ actual: "", nueva: "", confirmar: "" });
    } catch (error) {
      console.error(error);
      mostrarMensajeTemporal(error.response?.data?.message || "❌ Error al actualizar la contraseña");
    }
  };

  // Subir nueva foto con vista previa
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validar tipo de archivo
    if (!file.type.match('image/jpeg') && !file.type.match('image/png')) {
      mostrarMensajeTemporal("❌ Solo se permiten archivos JPG o PNG");
      return;
    }

    // Validar tamaño (máximo 6MB)
    if (file.size > 5 * 1024 * 1024) {
      mostrarMensajeTemporal("❌ La imagen no debe superar los 5MB");
      return;
    }


    // mostrar preview
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const formData = new FormData();
      formData.append("foto_perfil", file);
      formData.append("_method", "PUT");

      const res = await apiClient.post("/api/user/update", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      mostrarMensajeTemporal("✅ Foto de perfil actualizada correctamente");
      if (updateUser) {
        updateUser({
          ...res.data.user,
          foto_perfil_url: res.data.user.foto_perfil
            ? `${import.meta.env.VITE_API_URL}/storage/${res.data.user.foto_perfil}?t=${Date.now()}`
            : null
        });
      }
    } catch (error) {
      console.error(error);
      mostrarMensajeTemporal(error.response?.data?.message || "❌ Error al subir la foto");
    }
  };

  // Eliminar foto
  const handleDeletePhoto = async () => {
    try {
      const formData = new FormData();
      formData.append("eliminar_foto", "1");
      formData.append("_method", "PUT");

      const res = await apiClient.post("/api/user/update", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      mostrarMensajeTemporal("✅ Foto de perfil eliminada correctamente");
      setPreviewUrl(null);
      if (updateUser) {
        updateUser({
          ...res.data.user,
          foto_perfil_url: null
        });
      }
    } catch (error) {
      console.error(error);
      mostrarMensajeTemporal(error.response?.data?.message || "❌ Error al eliminar la foto");
    }
  };

  const triggerFileInput = () => fileInputRef.current?.click();

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2" style={{ borderColor: colors.teal }}></div>
    </div>
  );
  
  if (!user) return <p className="text-center p-8 rounded-lg" style={{ backgroundColor: `${colors.peach}20`, color: colors.orange }}>No hay sesión activa. Por favor inicia sesión.</p>;

  return (
    <div className="min-h-screen py-8 px-4" style={{ backgroundColor: colors.white }}>
      <div className="max-w-6xl mx-auto">
        {/* Mensaje temporal */}
        {mensaje && (
          <div className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 px-6 py-3 rounded-lg shadow-lg font-medium transition-all duration-300 animate-fade-in-down ${mensaje.includes('✅') ? 'border' : 'border'}`}
            style={{ 
              backgroundColor: mensaje.includes('✅') ? `${colors.teal}20` : `${colors.peach}20`, 
              color: mensaje.includes('✅') ? colors.teal : colors.orange,
              borderColor: mensaje.includes('✅') ? colors.teal : colors.orange
            }}>
            <div className="flex items-center gap-2">
              {mensaje.includes('✅') ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
              {mensaje}
            </div>
          </div>
        )}
        
        <h1 className="text-3xl font-bold mb-2" style={{ color: colors.cocoa }}>Mi Perfil</h1>
        <p className="mb-8" style={{ color: colors.cocoa }}>Gestiona tu información personal y preferencias de cuenta, además puedes cambiar tu foto de perfil</p>
        
        {/* Mensaje de edición bloqueada (temporal) */}
        {showBlockedMessage && (
          <div className="mb-6 p-4 rounded-lg animate-fade-in" style={{ backgroundColor: `${colors.peach}20`, border: `1px solid ${colors.orange}` }}>
            <p className="text-red-600 text-sm">
              ❌ Solo puedes editar tus datos personales cada 5 meses.  
              Próxima edición permitida:{" "}
              <b>{new Date(nextAllowedEdit).toLocaleDateString('es-ES')}</b>
            </p>
          </div>
        )}
        
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Usamos el componente PerfilCard en lugar del código original */}
          <PerfilCard 
            user={user}
            previewUrl={previewUrl}
            colors={colors}
            triggerFileInput={triggerFileInput}
            handleFileUpload={handleFileUpload}
            handleDeletePhoto={handleDeletePhoto}
            showConfirmation={showConfirmation}
          />

          {/* Información de perfil + cambio contraseña */}
          <div className="w-full lg:w-2/3 rounded-2xl shadow-lg p-6 overflow-hidden" style={{ backgroundColor: colors.white }}>
            {/* Info personal */}
            <div className="flex justify-between items-center mb-6 pb-4" style={{ borderBottom: `1px solid ${colors.aqua}40` }}>
              <h3 className="text-xl font-semibold" style={{ color: colors.cocoa }}>Información Personal</h3>
              {!isEditing ? (
                <button
                  onClick={() => {
                    if (isBlocked) {
                      setShowBlockedMessage(true);
                      setTimeout(() => setShowBlockedMessage(false), 5000);
                      return;
                    }
                    setIsEditing(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 shadow-md"
                  style={{ backgroundColor: colors.teal, color: colors.white }}
                  onMouseOver={(e) => e.target.style.backgroundColor = colors.orange}
                  onMouseOut={(e) => e.target.style.backgroundColor = colors.teal}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Editar Información
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleProfileSubmit}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 shadow-md"
                    style={{ backgroundColor: colors.teal, color: colors.white }}
                    onMouseOver={(e) => e.target.style.backgroundColor = colors.orange}
                    onMouseOut={(e) => e.target.style.backgroundColor = colors.teal}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Guardar
                  </button>
                  <button
                    onClick={() => showConfirmation("¿Descartar los cambios realizados?", () => {
                      setIsEditing(false);
                      setProfileData({
                        nombre: user.nombre || "",
                        ape_paterno: user.ape_paterno || "",
                        ape_materno: user.ape_materno || "",
                        telefono: user.telefono || "",
                        email: user.email || ""
                      });
                    })}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300"
                    style={{ backgroundColor: `${colors.cocoa}20`, color: colors.cocoa }}
                    onMouseOver={(e) => e.target.style.backgroundColor = `${colors.cocoa}40`}
                    onMouseOut={(e) => e.target.style.backgroundColor = `${colors.cocoa}20`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleProfileSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Nombre</label>
                  <input
                    type="text"
                    name="nombre"
                    value={profileData.nombre}
                    onChange={handleProfileChange}
                    disabled={!isEditing || isBlocked}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors disabled:bg-gray-100"
                    style={{ 
                      borderColor: colors.aqua, 
                      focusRingColor: colors.teal,
                      backgroundColor: isEditing ? colors.white : `${colors.aqua}10`
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Apellido Paterno</label>
                  <input
                    type="text"
                    name="ape_paterno"
                    value={profileData.ape_paterno}
                    onChange={handleProfileChange}
                    disabled={!isEditing || isBlocked}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors disabled:bg-gray-100"
                    style={{ 
                      borderColor: colors.aqua, 
                      focusRingColor: colors.teal,
                      backgroundColor: isEditing ? colors.white : `${colors.aqua}10`
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Apellido Materno</label>
                  <input
                    type="text"
                    name="ape_materno"
                    value={profileData.ape_materno}
                    onChange={handleProfileChange}
                    disabled={!isEditing || isBlocked}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors disabled:bg-gray-100"
                    style={{ 
                      borderColor: colors.aqua, 
                      focusRingColor: colors.teal,
                      backgroundColor: isEditing ? colors.white : `${colors.aqua}10`
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Teléfono</label>
                  <input
                    type="text"
                    name="telefono"
                    value={profileData.telefono}
                    onChange={handleProfileChange}
                    disabled={!isEditing || isBlocked}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors disabled:bg-gray-100"
                    style={{ 
                      borderColor: colors.aqua, 
                      focusRingColor: colors.teal,
                      backgroundColor: isEditing ? colors.white : `${colors.aqua}10`
                    }}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Correo Electrónico</label>
                  <input
                    type="email"
                    name="email"
                    value={profileData.email}
                    onChange={handleProfileChange}
                    disabled={!isEditing}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors disabled:bg-gray-100"
                    style={{ 
                      borderColor: colors.aqua, 
                      focusRingColor: colors.teal,
                      backgroundColor: isEditing ? colors.white : `${colors.aqua}10`
                    }}
                  />
                </div>
              </div>
            </form>

            {/* Cambiar contraseña */}
            <div className="mt-10 pt-6" style={{ borderTop: `1px solid ${colors.aqua}40` }}>
              <h3 className="text-xl font-semibold mb-6" style={{ color: colors.cocoa }}>Cambiar Contraseña</h3>
              <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Contraseña Actual</label>
                  <input
                    type="password"
                    name="actual"
                    value={passwordData.actual}
                    onChange={handlePasswordChange}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors"
                    style={{ borderColor: colors.aqua, focusRingColor: colors.teal }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Nueva Contraseña</label>
                  <input
                    type="password"
                    name="nueva"
                    value={passwordData.nueva}
                    onChange={handlePasswordChange}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors"
                    style={{ borderColor: colors.aqua, focusRingColor: colors.teal }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: colors.cocoa }}>Confirmar Contraseña</label>
                  <input
                    type="password"
                    name="confirmar"
                    value={passwordData.confirmar}
                    onChange={handlePasswordChange}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent transition-colors"
                    style={{ borderColor: colors.aqua, focusRingColor: colors.teal }}
                    required
                  />
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="mt-2 px-6 py-3 rounded-lg shadow-md transition-all duration-300 font-medium flex items-center gap-2 hover:shadow-lg"
                    style={{ backgroundColor: colors.teal, color: colors.white }}
                    onMouseOver={(e) => e.target.style.backgroundColor = colors.orange}
                    onMouseOut={(e) => e.target.style.backgroundColor = colors.teal}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                    Actualizar Contraseña
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de confirmación */}
      {showConfirmModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: `${colors.black}CC` }}>
          <div className="rounded-xl max-w-md w-full overflow-hidden transform transition-all duration-300 scale-95 animate-scale-in" style={{ backgroundColor: colors.white }}>
            <div className="p-5" style={{ borderBottom: `1px solid ${colors.aqua}40` }}>
              <h3 className="text-lg font-semibold" style={{ color: colors.cocoa }}>Confirmar acción</h3>
            </div>
            <div className="p-5">
              <p style={{ color: colors.cocoa }}>{confirmMessage}</p>
            </div>
            <div className="p-5 flex justify-end gap-3" style={{ borderTop: `1px solid ${colors.aqua}40` }}>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-lg transition-all duration-300"
                style={{ backgroundColor: `${colors.cocoa}20`, color: colors.cocoa }}
                onMouseOver={(e) => e.target.style.backgroundColor = `${colors.cocoa}40`}
                onMouseOut={(e) => e.target.style.backgroundColor = `${colors.cocoa}20`}
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (confirmAction) confirmAction();
                  setShowConfirmModal(false);
                }}
                className="px-4 py-2 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
                style={{ backgroundColor: colors.teal, color: colors.white }}
                onMouseOver={(e) => e.target.style.backgroundColor = colors.orange}
                onMouseOut={(e) => e.target.style.backgroundColor = colors.teal}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fade-in-down {
          0% {
            opacity: 0;
            transform: translate(-50%, -10px);
          }
          100% {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }
        @keyframes fade-in {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
        @keyframes scale-in {
          0% {
            opacity: 0;
            transform: scale(0.9);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-fade-in-down {
          animation: fade-in-down 0.3s ease-out forwards;
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
        .animate-scale-in {
          animation: scale-in 0.2s ease-out forwards;
        }
        input:focus, button:focus {
          outline: none;
          ring-width: 2px;
        }
      `}</style>
    </div>
  );
}